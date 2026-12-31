param(
    [ValidateSet('Auto', 'Cuda', 'Cpu')][string]$Device = 'Auto',
    [string]$Fonts = '',
    [string]$RuntimeDir = '',
    [switch]$VoiceOnly
)
$ErrorActionPreference = 'Stop'
Set-StrictMode -Version Latest
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
$root = Split-Path $PSScriptRoot -Parent
if (!$RuntimeDir) {
    $RuntimeDir = if ($env:LDH_CLIP_RUNTIME_DIR) { $env:LDH_CLIP_RUNTIME_DIR }
    elseif ($env:LDH_DATA_DIR) { Join-Path (Split-Path $env:LDH_DATA_DIR -Parent) 'clip-runtime' }
    else { Join-Path $env:LOCALAPPDATA 'LuuDinhHungClipAI\clip-runtime' }
}
$RuntimeDir = [IO.Path]::GetFullPath($RuntimeDir)
New-Item -ItemType Directory -Path $RuntimeDir -Force | Out-Null

function Run($exe, [string[]]$arguments) {
    & $exe @arguments
    if ($LASTEXITCODE) { throw "Failed ($LASTEXITCODE): $exe $($arguments -join ' ')" }
}

function Download($url, $name) {
    $file = Join-Path $RuntimeDir $name
    if (!(Test-Path -LiteralPath $file)) {
        Run curl.exe @('--fail', '--location', '--retry', '3', '--output', "$file.part", $url)
        Move-Item -LiteralPath "$file.part" -Destination $file -Force
    }
    return $file
}

$uv = Join-Path $RuntimeDir 'uv\uv.exe'
if (!(Test-Path -LiteralPath $uv)) {
    $zip = Download 'https://github.com/astral-sh/uv/releases/download/0.14.0/uv-x86_64-pc-windows-msvc.zip' 'uv-0.14.0.zip'
    if ((Get-FileHash -LiteralPath $zip -Algorithm SHA256).Hash -ne '4599E5FCAB7F4EB1C1524C2EAD0A95F825971B5D32015CDC22477193B4B7E27F') {
        throw "Invalid uv archive checksum: $zip"
    }
    Expand-Archive -LiteralPath $zip -DestinationPath (Split-Path $uv) -Force
}

$env:UV_CACHE_DIR = Join-Path $RuntimeDir 'uv-cache'
$env:UV_PYTHON_INSTALL_DIR = Join-Path $RuntimeDir 'python'
$env:HF_HOME = Join-Path $RuntimeDir 'huggingface'
$env:HF_HUB_OFFLINE = '0'
$env:HF_HUB_DISABLE_TELEMETRY = '1'
$env:HF_HUB_DISABLE_SYMLINKS_WARNING = '1'
$env:HF_HUB_DISABLE_XET = '1'
$env:PYTHONUTF8 = '1'
$env:PIP_DISABLE_PIP_VERSION_CHECK = '1'
Run $uv @('python', 'install', '3.12')
$tts = Join-Path $root 'app\tools\tts-vieneu.py'

function Install-Voice($backend) {
    $venv = Join-Path $RuntimeDir "vieneu-$backend"
    $python = Join-Path $venv 'Scripts\python.exe'
    $ready = Join-Path $venv 'nhip-clip-ready.json'
    if (Test-Path -LiteralPath $ready) {
        $env:HF_HUB_OFFLINE = '1'
        try {
            Run $python @($tts, '--check', '--device', $backend)
            return
        } catch {
            Remove-Item -LiteralPath $ready
        } finally {
            $env:HF_HUB_OFFLINE = '0'
        }
    }
    Run $uv @('venv', '--allow-existing', '--managed-python', '--python', '3.12', $venv)
    if ($backend -eq 'cuda') {
        Run $uv @('pip', 'install', '--python', $python, 'torch==2.8.0+cu128', 'torchaudio==2.8.0+cu128', '--index', 'https://download.pytorch.org/whl/cu128')
        Run $uv @('pip', 'install', '--python', $python, 'vieneu==3.8.7', 'transformers==4.57.6', 'huggingface-hub==0.36.2', 'tokenizers==0.22.2')
        $models = @'
from huggingface_hub import snapshot_download
snapshot_download('pnnbao-ump/VieNeu-TTS-v3-Turbo', allow_patterns=['update/*','config.json','speaker_encoder.onnx','denoiser.onnx'], max_workers=3)
snapshot_download('OpenMOSS-Team/MOSS-Audio-Tokenizer-Nano', allow_patterns=['*.py','*.json','*.safetensors'], max_workers=3)
'@
        Run $python @('-c', $models)
    } else {
        Run $uv @('pip', 'install', '--python', $python, 'vieneu==3.8.7', 'tokenizers==0.22.2', 'onnxruntime==1.24.4')
        Run $python @($tts, '--check', '--device', 'cpu')
    }
    $env:HF_HUB_OFFLINE = '1'
    try {
        Run $python @($tts, '--check', '--device', $backend)
        (@{ device = $backend; sdk = '3.8.7' } | ConvertTo-Json -Compress) | Set-Content -LiteralPath $ready -Encoding ascii
    } finally {
        $env:HF_HUB_OFFLINE = '0'
    }
}

$smi = Get-Command nvidia-smi.exe -ErrorAction SilentlyContinue
$found = $false
if ($Device -eq 'Auto' -and $smi) {
    & $smi.Source --query-gpu=name --format=csv,noheader | Out-Null
    $found = $LASTEXITCODE -eq 0
}
if ($Device -eq 'Cuda' -or $found) {
    try {
        Install-Voice 'cuda'
    } catch {
        if ($Device -eq 'Cuda') { throw }
        Write-Warning "CUDA unavailable. Installing CPU speech runtime. $($_.Exception.Message)"
        Install-Voice 'cpu'
    }
} else {
    Install-Voice 'cpu'
}

if (!$VoiceOnly) {
    $skills = Join-Path $RuntimeDir 'animation-skills'
    $commit = 'e225238a715e5533c0c8f1579eb159a2b849760a'
    if (!(Test-Path -LiteralPath (Join-Path $skills 'kit\package-lock.json'))) {
        $zip = Download "https://codeload.github.com/artemnovitckii/claude-animation-skills/zip/$commit" "animation-$commit.zip"
        Expand-Archive -LiteralPath $zip -DestinationPath $RuntimeDir -Force
        Move-Item -LiteralPath (Join-Path $RuntimeDir "claude-animation-skills-$commit") -Destination $skills
    }
    $kit = Join-Path $skills 'kit'
    $node = Join-Path $root 'node\node.exe'
    $npm = Join-Path $root 'node\npm.cmd'
    if (!(Test-Path -LiteralPath $npm)) {
        $systemNpm = Get-Command npm.cmd -ErrorAction SilentlyContinue
        if (!$systemNpm) { throw 'npm is missing. Run setup.cmd first.' }
        $npm = $systemNpm.Source
    }
    $env:PATH = (Split-Path $node) + ';' + $env:PATH
    $env:PLAYWRIGHT_BROWSERS_PATH = Join-Path $kit 'browsers'
    $env:PLAYWRIGHT_DOWNLOAD_CONNECTION_TIMEOUT = '120000'
    $env:PUPPETEER_SKIP_DOWNLOAD = '1'
    Run $npm @('ci', '--prefix', $kit, '--no-audit', '--no-fund')
    Run $npm @('install', '--prefix', $kit, '--no-save', '--package-lock=false', '--no-audit', '--no-fund', 'gsap@3.12.5')
    $browserFound = $false
    foreach ($base in @($env:ProgramFiles, ${env:ProgramFiles(x86)}, $env:LOCALAPPDATA)) {
        if (!$base) { continue }
        foreach ($exe in @('Google\Chrome\Application\chrome.exe', 'Microsoft\Edge\Application\msedge.exe')) {
            if (Test-Path -LiteralPath (Join-Path $base $exe)) { $browserFound = $true }
        }
    }
    if (!$browserFound) {
        Run $node @((Join-Path $kit 'node_modules\playwright\cli.js'), 'install', 'chromium')
    }
    $vendor = Join-Path $kit 'vendor'
    New-Item -ItemType Directory -Path $vendor -Force | Out-Null
    Copy-Item -LiteralPath (Join-Path $kit 'node_modules\gsap\dist\gsap.min.js') -Destination $vendor -Force
    if (!$Fonts -and (Test-Path -LiteralPath 'F:\FZ POPPIN')) { $Fonts = 'F:\FZ POPPIN' }
    if ($Fonts) {
        $target = Join-Path $RuntimeDir 'fonts'
        New-Item -ItemType Directory -Path $target -Force | Out-Null
        foreach ($weight in 'Regular', 'Medium', 'SemiBold', 'Bold', 'ExtraBold') {
            Copy-Item -LiteralPath (Join-Path $Fonts "FZ Poppins-$weight.ttf") -Destination $target -Force
        }
    } elseif (!(Test-Path -LiteralPath (Join-Path $RuntimeDir 'fonts\FZ Poppins-Regular.ttf'))) {
        Write-Warning 'Supply the FZ Poppins folder with -Fonts or set the path in Clip AI settings.'
    }
}
Write-Host "Clip runtime ready: $RuntimeDir"
