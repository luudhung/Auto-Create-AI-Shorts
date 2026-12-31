# What If Toon Kit trong Nhịp Clip AI

Bộ dựng WebGL và thư viện 197 mô hình được lấy từ commit `f85a9dc` của What If Toon Kit. Thư mục này giữ giấy phép MIT của bộ kit và của Three.js. Các bản hướng dẫn gốc dùng để đối chiếu trong phát triển. Quy trình đang chạy nằm trong sổ tay chung của ứng dụng. [Mã nguồn What If Toon Kit](https://github.com/tranviendai/what-if-toon-kit/tree/f85a9dc)

Khi ngành hàng dùng **Tự chọn theo chủ đề**, AI chọn bộ dựng theo câu chuyện và tài nguyên hỗ trợ. Bộ What If Toon Kit dùng nhân vật có tư thế và nét mặt, một bối cảnh cùng tối đa ba đạo cụ. Xe đạp được dựng riêng trong ứng dụng, với chuông, bánh trước quay, giá đỡ và thẻ giấy có thể gỡ.

Giọng đọc VieNeu là nguồn thời gian của lời thoại. Whisper căn theo tiếng nếu được cài. Máy thiếu Whisper ước lượng dựa trên bản âm thanh, và nhật ký thể hiện rõ khi dùng mốc ước lượng. Bộ dựng dùng dữ liệu kịch bản có sẵn để xác định vị trí, động tác, từ chuyển máy và hiệu ứng tiếng.
