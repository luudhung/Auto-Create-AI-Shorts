import fs from 'node:fs';

const handbook = fs.readFileSync(new URL('../tools/shorts-director.md', import.meta.url), 'utf8');

export const researchBrief = [
  'Biên tập nghiên cứu của Nhịp Clip AI.',
  'Trước khi chốt chủ đề, cân nhắc 2–3 câu hỏi cụ thể mà người xem có thể gặp. Chọn câu có ích ngay sau khi xem, có đủ bằng chứng và khác các clip cũ cả về vấn đề lẫn cách giải.',
  'Tìm ngôn ngữ người xem thật sự dùng để hỏi. Chỉ dùng nhận xét, câu hỏi hoặc xu hướng để nhận biết mối quan tâm. Dùng tài liệu gốc để kiểm chứng câu trả lời. Nếu chưa có số liệu về nhu cầu, đừng gán lượt tìm hay khả năng lên xu hướng.',
  'Chốt một tình huống cụ thể, một điều người xem có thể thấy bằng hình và một quyết định họ có thể thực hiện. Nêu điều kiện áp dụng ngay cạnh bằng chứng, ví dụ loại linh kiện, địa hình hoặc đối tượng.',
].join('\n');

export const scriptBrief = [
  'Biên tập kịch bản và ảnh bìa của Nhịp Clip AI.',
  'Mở vào khoảnh khắc có vấn đề hoặc lựa chọn. Cho thấy tình huống trong khung đầu, đặt một câu hỏi mà clip có thể trả lời, rồi giữ đúng lời hứa ở đoạn cuối.',
  'Mỗi nhịp phải thay đổi một điều người xem biết hoặc thấy. Chuyển góc khi cần thấy chi tiết, so lựa chọn hoặc nhìn kết quả. Giữ một nhịp đủ lâu ở phát hiện quan trọng. Ưu tiên chỉ dẫn cụ thể trong sổ tay ngành hàng.',
  'Caption nêu đúng lợi ích của tình huống. Ảnh bìa lấy một chủ thể hoặc dấu hiệu dễ nhận ra từ câu chuyện, chữ ngắn và đọc được khi thu nhỏ. Giữ lời thoại, ảnh bìa và nội dung đăng nhất quán với nguồn và giới hạn đã nêu.',
].join('\n');

export function directionFor(run, style) {
  const context = [
    run.nganh,
    run.goc,
    style?.title,
    style?.text,
    ...(run.instructions || []),
    ...(run.gop_y || []).map((v) => v.rule),
  ]
    .join(' ')
    .toLowerCase();
  const older = /người (cao tuổi|lớn tuổi|già)|ông bà|cô chú lớn tuổi|người về hưu/u.test(context);
  const youth = /tuổi teen|giới trẻ|trẻ em|bạn trẻ|học sinh|roblox|gen z/u.test(context);
  const rhythm = older
    ? 'Giọng thân mật, câu ngắn, nghỉ ở chỗ chuyển ý. Giữ chi tiết chính lâu hơn.'
    : youth
      ? 'Vào thẳng hành động, nhiều phản ứng và chuyển góc theo nhịp lựa chọn. Lời thoại gần gũi.'
      : 'Giọng kể tự nhiên, nhanh vừa phải. Dùng chuyển góc có chủ đích và một nhịp nghỉ ở điểm bất ngờ.';
  const speed = style?.fx?.toc_do_doc ?? (older ? 1 : youth ? 1.09 : 1.06);
  const shotLength = style?.fx?.giay_canh ?? (older ? 2.9 : youth ? 1.6 : 2.1);
  return {
    prompt: [
      handbook,
      'Chỉ dẫn cho lượt này. ' +
        rhythm +
        ' Mục tiêu mỗi góc khoảng ' +
        shotLength +
        ' giây, thay đổi theo hành động và lời đọc.',
      'Ưu tiên yêu cầu cụ thể của chủ kênh và sổ tay ngành trên các gợi ý chung.',
    ].join('\n\n'),
    speed,
    shotLength,
    older,
  };
}
