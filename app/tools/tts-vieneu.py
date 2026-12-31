"""Generate local VieNeu audio and preserve one subtitle cue per original line."""

import argparse
import json
from pathlib import Path
import re
import time

import numpy as np
import soundfile as sf
from vieneu import Vieneu


def load_tts(device):
    if device == 'cuda':
        import torch

        if not torch.cuda.is_available():
            raise RuntimeError('PyTorch CUDA không tìm thấy GPU NVIDIA tương thích.')
        tts = Vieneu(mode='v3turbo', device='cuda', backend='pytorch', max_batch_size=6)
        if tts.engine.device.type != 'cuda':
            raise RuntimeError('VieNeu khởi tạo xong nhưng phần tổng hợp giọng chưa chạy CUDA.')
        if next(tts.engine.audio_tokenizer.parameters()).device.type != 'cuda':
            raise RuntimeError('Bộ giải mã giọng VieNeu chưa chạy CUDA.')
        print(f'VieNeu v3 Turbo: CUDA / {torch.cuda.get_device_name(tts.engine.device)}', flush=True)
        return tts
    print('VieNeu v3 Turbo: CPU / ONNX Runtime', flush=True)
    return Vieneu(mode='v3turbo', device='cpu', backend='onnx')


def audible_samples(samples, rate, caption):
    samples = np.asarray(samples, dtype=np.float32).reshape(-1)
    if not np.isfinite(samples).all():
        raise ValueError(f'VieNeu tạo mẫu âm thanh không hợp lệ cho {caption!r}.')
    audible = np.flatnonzero(np.abs(samples) >= 0.006)
    if not audible.size:
        raise ValueError(f'VieNeu không phát ra tiếng cho {caption!r}.')
    start = max(0, audible[0] - round(rate * 0.035))
    end = min(len(samples), audible[-1] + 1 + round(rate * 0.065))
    return samples[start:end]


def synthesize(project, voice, device):
    lines = json.loads((project / 'script.json').read_text(encoding='utf-8-sig'))
    if not isinstance(lines, list) or not lines or any(not isinstance(line, str) or not line.strip() for line in lines):
        raise ValueError('script.json cần chứa danh sách lời thoại.')
    lines = [line.strip() for line in lines]
    pronunciation = project / 'pronunciation.vi.json'
    replacements = json.loads(pronunciation.read_text(encoding='utf-8-sig')) if pronunciation.is_file() else {}
    spoken = []
    for line in lines:
        for term, reading in replacements.items():
            line = re.sub(r'(?<!\w)' + re.escape(term) + r'(?!\w)', lambda _: reading, line)
        spoken.append(line)

    started = time.perf_counter()
    tts = load_tts(device)
    rate = tts.sample_rate
    ready = time.perf_counter()
    if device == 'cuda':
        waves = tts.infer_batch(spoken, voice=voice, batch_size=6)
    else:
        waves = [tts.infer(line, voice=voice) for line in spoken]
    if len(waves) != len(lines):
        raise RuntimeError('VieNeu chưa trả đủ câu thoại.')
    print(f'Nạp VieNeu {ready - started:.2f}s, tổng hợp {len(lines)} câu trong {time.perf_counter() - ready:.2f}s', flush=True)

    cursor = round(rate * 0.14)
    audio = [np.zeros(cursor, dtype=np.float32)]
    gap = np.zeros(round(rate * 0.22), dtype=np.float32)
    cues = []
    for caption, wave in zip(lines, waves, strict=True):
        samples = audible_samples(wave, rate, caption)
        end = cursor + len(samples)
        cues.append({'s': cursor / rate, 'e': end / rate, 'text': caption})
        cursor = end + len(gap)
        audio.extend((samples, gap))
        print(f'{cues[-1]["s"]:.2f}–{cues[-1]["e"]:.2f}  {caption}', flush=True)

    output = project / 'audio'
    output.mkdir(exist_ok=True)
    pending = output / 'vo.vi.part.wav'
    audio.append(np.zeros(round(rate * 0.36), dtype=np.float32))
    sf.write(pending, np.concatenate(audio), rate, subtype='PCM_16')
    cue_pending = output / 'vo.vi.part.json'
    cue_pending.write_text(json.dumps(cues, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    pending.replace(output / 'vo.wav')
    cue_pending.replace(output / 'vo.vi.json')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('project', type=Path, nargs='?')
    parser.add_argument('--voice', default='Hải Đăng')
    parser.add_argument('--device', choices=['cpu', 'cuda'], required=True)
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    if args.check:
        text = 'Xin chào. Nhịp Clip AI đang kiểm tra giọng đọc tiếng Việt.'
        tts = load_tts(args.device)
        samples = tts.infer(text, voice=args.voice)
        checked = audible_samples(samples, tts.sample_rate, text)
        print(f'Kiểm tra VieNeu đạt, {len(checked) / tts.sample_rate:.2f} giây có tiếng.')
    elif args.project is not None:
        synthesize(args.project.resolve(), args.voice, args.device)
    else:
        parser.error('Cần thư mục clip hoặc --check.')
