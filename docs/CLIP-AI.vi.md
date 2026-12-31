# Nhịp Clip AI

Mở `start.cmd` trong thư mục của bản Clip AI. Bản này dùng cổng mặc định `7817`. Dữ liệu bản Windows nằm trong `%LOCALAPPDATA%\LuuDinhHungClipAI\data` và thư viện video nằm trong thư mục `LuuDinhHungClipAI` ở Videos của Windows.

1. Ở **Ngành hàng**, đăng nhập ChatGPT hoặc Claude. App gọi Codex CLI và Claude Code theo phiên đăng nhập trên Windows. Mô hình mặc định là `gpt-6.3-astra` (Extra High) và `opus`. Sửa mã mô hình khi tài khoản yêu cầu phiên bản khác.
2. Ở **Tổng hợp kênh**, thêm hoặc chọn ô kênh rồi đăng nhập. Với YouTube hay Facebook, chọn thêm kênh hoặc Fanpage sẽ đăng khi app yêu cầu. Một kênh đã đăng nhập có thể dùng trong nhiều ngành hàng. Xóa ngành hàng vẫn giữ kênh trong danh sách.
3. Ở **Ngành hàng**, nhập nội dung bằng chữ, ví dụ `Xe đạp và chạy bộ`. Chọn AI, skill và giờ bắt đầu mỗi ngày, ví dụ `10:00, 12:00, 14:00, 19:00`. Gợi ý thêm góc khai thác hoặc đối tượng xem nếu muốn. Chọn các kênh rồi bật **Tự đăng sau khi render** và **Bật lịch ngành hàng**.
4. **Làm thử** tạo một clip lưu trên máy. **Kịch bản AI** hiển thị lời thoại và nguồn ngay khi AI viết xong. **Clip và bài đăng** hiển thị caption, ảnh bìa, phụ đề, video và trạng thái từng kênh. Có thể gửi lại lượt đăng bị lỗi từ chi tiết clip.

Mỗi khung giờ nhận đúng một lượt cho mỗi ngành đã bật. Nếu nhiều lượt trùng giờ, app dựng theo thứ tự hàng đợi. Lúc hẹn là lúc bắt đầu nghiên cứu. Clip tự đăng sau khi có đủ video, caption và ảnh bìa. App bỏ qua các khung đã qua khi app tắt hoặc máy ngủ. Nút X đưa app xuống khay để lịch tiếp tục chạy. Có thể bật khởi động cùng Windows trong menu khay.

## Greybox và duyệt cảnh 3D

Greybox có cùng giọng VieNeu, thời lượng và nhịp cắt với bản xuất. Bật **Duyệt greybox trước khi xuất clip 3D** trong ngành hàng để dừng ở bước xem trước. Trong **Clip và bài đăng → Chi tiết**, bấm mốc thời gian cạnh lời thoại để nhảy tới từng cảnh. **Duyệt greybox và xuất clip** tiếp tục dựng, còn **Duyệt và gửi đăng** là thao tác trên bản đã xuất.

Sau khi [thiết lập bộ dựng](INSTALL.md#vieneu-và-bộ-dựng-clip-trên-máy-windows-khác), có thể thử ví dụ nắp cống từ dòng lệnh. Lệnh đầu xuất greybox, lệnh có `--final` xuất thêm clip 4K. Kết quả nằm trong `outputs/nap-cong-greybox`. Ví dụ này chỉ lưu tệp trên máy.

```powershell
.\node\node.exe .\examples\nap-cong-greybox.mjs
.\node\node.exe .\examples\nap-cong-greybox.mjs --final
```

## Học phong cách từ video mẫu

Chọn ngành rồi kéo 1–3 video vào **Học phong cách**. Mỗi video dài tối đa 10 phút, tổng dung lượng mỗi lượt tối đa 1 GB. Có thể thêm lời nhắc riêng, ví dụ “Chỉ học mô hình 3D và cách chữ lật vào, giữ nội dung về xe đạp”.

App đo màu, độ sáng và chuyển động ở từng khung hình. AI nhận dải ảnh liên tiếp, ảnh chi tiết và lời thoại do Whisper nhận diện được. Sổ tay phân tích phong cách nghệ thuật và công cụ, nhân vật, bối cảnh, màu, ánh sáng, nhịp dựng, bố cục chữ và camera. Phần đánh giá giữ chân là nhận định từ hình ảnh. Mỗi ngành có một file `phong-cach.md` trong `data/clip-ai/phong-cach/<mã ngành>`. Lần học tiếp theo cập nhật sổ tay này.

Bạn có thể sửa nội dung, chọn hiệu ứng Studio và bật **Dùng sổ tay khi tạo clip**. Clip mới đọc bản đã lưu lúc bắt đầu nghiên cứu. Trong **Clip và bài đăng**, chọn **Sổ tay đã dùng** để tải bản của lượt đó. Mô hình 3D có sẵn dùng Three.js, gồm xe đạp, lốp, điện thoại, đồng hồ và các biểu tượng nổi. Với cảnh phức tạp, sổ tay ghi rõ công cụ hoặc tư liệu cần thêm.

## Ra lệnh theo đợt

Vào **Ra lệnh**, chọn ngành đã bật lịch và viết yêu cầu, ví dụ “Hôm nay làm một bài hướng dẫn chọn lốp đường phố, chỉ nhắc sản phẩm ở cuối. Những bài còn lại chia sẻ mẹo đạp xe”. Dán link, thêm mô tả hoặc ảnh nếu cần. Lệnh áp dụng cho các khung chưa bắt đầu, tối đa 31 ngày. Bạn có thể chỉ định giờ, số bài và hủy lệnh cho các lượt còn lại.

Mỗi lượt bắt đầu bằng nghiên cứu web, đối chiếu ít nhất ba tài liệu từ hai website. Sau đó AI viết kịch bản và kiểm tra trùng ý, lời thoại với lịch sử. Nếu trùng, app nghiên cứu lại tối đa hai lần. Lượt có sản phẩm dùng một câu nhắc ngắn ở phần cuối và gắn đúng link vào tùy chọn đăng của lượt đó.

TikTok Shop cần kênh đăng nhập qua trình duyệt. Shopee cần mã sản phẩm khi đăng qua API. Với Facebook và YouTube, link gốc được đưa vào mô tả. Khi đăng đồng thời lên TikTok và Shopee, dán link của từng sàn. Lượt làm thử trong giao diện chỉ lưu trên máy.

## Thiết lập chung

- Thời lượng mặc định 45–60 giây. Độ phân giải mặc định 4K dọc `2160 × 3840`, xuất H.264 30 FPS, giọng Việt và phụ đề.
- App đọc bộ Animation Skills ở đường dẫn đã điền trong **Thiết lập clip AI**. Không cần mở cuộc trò chuyện hoặc chạy lệnh skill từ Codex. Stick Figure dựng hình và phụ đề theo lời thoại. Minimalistic Graphics, Dan Koe và Graph có thể bổ sung một đoạn minh họa. Graph dùng số liệu có nguồn.
- Giọng Việt dùng VieNeu ở `F:\VieNeu-TTS` với bộ mô hình ở `F:\VieNeu-Runtime\huggingface`. Chữ trong cảnh, đồ họa, phụ đề và ảnh bìa đều dùng bộ FZ Poppins ở `F:\FZ POPPIN`. Nếu chuyển thư mục, cập nhật các đường dẫn trong thiết lập.
- Caption và bản ảnh bìa gốc được lưu cùng clip. Việc chọn hoặc tải ảnh bìa trên từng mạng xã hội dùng bộ đăng hiện có và phụ thuộc tùy chọn nền tảng cung cấp.

Cài Codex CLI hoặc Claude Code bằng lệnh `npm ci --prefix app/tools/clip-cli` hoặc dùng CLI chính thức có sẵn trên PATH. CLI quản lý phiên đăng nhập qua trình duyệt. [Hướng dẫn Codex CLI](https://developers.openai.com/codex/cli/). [Hướng dẫn Claude Code](https://code.claude.com/docs/en/setup).
