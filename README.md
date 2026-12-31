# Nhịp Clip AI

Ứng dụng Windows nghiên cứu chủ đề, viết và dựng một clip theo lịch hằng ngày, rồi chuyển video đã hoàn tất sang bộ đăng bài.

1. Trên Windows, cài theo [hướng dẫn thiết lập](docs/INSTALL.md), rồi chạy `start.cmd`.
2. Đăng nhập ChatGPT hoặc Claude và kết nối kênh trong **Tổng hợp kênh**.
3. Tạo ngành hàng, đặt các giờ bắt đầu và bật lịch. Kịch bản xuất hiện trong **Kịch bản AI** khi AI viết xong.
4. Thêm video mẫu ở **Học phong cách** và yêu cầu riêng cho các khung giờ sắp tới ở **Ra lệnh**.
5. Xem video, caption, ảnh bìa và trạng thái từng lượt trong **Clip và bài đăng**.

Mặc định dùng GPT‑6.3 Astra (Extra High) hoặc Claude Opus, clip dọc 4K dài 45–60 giây. Dấu X đưa app xuống khay hệ thống để lịch tiếp tục chạy.

Mặc định, **Quy trình biên tập → Nhịp Clip AI (có sẵn)** dùng AI đã chọn và sổ tay ngành hàng để nghiên cứu, viết kịch bản và thiết kế ảnh bìa. Nếu dùng tùy chọn **YouTube Machine**, kết nối tài khoản AI Cộng trong **Thiết lập clip AI** rồi chọn YouTube Machine trong ngành hàng.

Nếu cài trên máy khác, tải [repo chính thức của YouTube Machine](https://github.com/DuongBaoNgocAI/youtube-machine) vào thư mục `%LOCALAPPDATA%\LuuDinhHungClipAI\clip-runtime\youtube-machine` để ứng dụng tìm thấy Cổng YTM.

Trong **Ngành hàng**, dùng **Tự chọn theo chủ đề** để AI chọn mô hình, bối cảnh và cách dựng. Sổ tay chung áp dụng cùng sổ tay riêng của ngành và góp ý được lưu. Mục **Học phong cách** cho chỉnh nhịp mỗi cảnh, tốc độ VieNeu và chữ nhấn theo từ. Nút **Làm thử** lưu clip nháp trên máy.

Video 3D có bản greybox dung lượng thấp, dùng cùng lời đọc và mốc quay với bản xuất. Bật **Duyệt greybox trước khi xuất clip 3D** nếu muốn xem và duyệt bản thô trước. Trong chi tiết clip, bấm mốc cạnh lời thoại để nhảy tới từng cảnh.

[Xem hướng dẫn Clip AI](docs/CLIP-AI.vi.md)
