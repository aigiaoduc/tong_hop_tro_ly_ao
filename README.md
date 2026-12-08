# HƯỚNG DẪN VẬN HÀNH WEBSITE AI GIÁO DỤC (PHIÊN BẢN JSON + GITHUB/VERCEL)
**Tác giả & Bản quyền:** Thầy Trần Hồng Quân  
**Website:** [aigiaoduc.io.vn](https://aigiaoduc.io.vn/) | **Email:** tranhongquan6995@gmail.com | **Hotline/Zalo:** 0355.213.107 | **YouTube:** [@quanh95](https://www.youtube.com/@quanh95)

---

## 📂 CẤU TRÚC DỮ LIỆU JSON (QUẢN LÝ TRỰC TIẾP TRÊN GITHUB)

Website không còn dùng Google Sheet / Apps Script, toàn bộ dữ liệu được tách thành 4 file JSON gọn nhẹ trong thư mục `data/`:

1. `data/apps-teacher.json`: Danh sách **Ứng dụng dành cho Giáo viên**.
2. `data/apps-classroom.json`: Danh sách **Ứng dụng & Trò chơi dành cho Học sinh**.
3. `data/videos.json`: Danh sách **Video bài giảng YouTube** (chỉ cần dán `youtubeUrl`, hệ thống tự bóc tách `youtubeId` và ảnh bìa).
4. `data/teacher.json`: Thông tin **Về Thầy Quân** (`profile`), thông tin tài khoản/VietQR (`bank`) và popup thông báo/tặng quà (`ads`).

### Cách thêm hoặc sửa dữ liệu trên GitHub
- Vào repository trên GitHub -> mở thư mục `data/` -> bấm biểu tượng bút chì (Edit) trên file JSON tương ứng -> chỉnh sửa rồi bấm **Commit changes**.
- Vercel sẽ tự động deploy lại sau vài giây. Nhờ cơ chế `Cache-Control: no-cache, must-revalidate` trong `vercel.json` kết hợp `Network-First` trong `sw.js`, người dùng mở web sẽ thấy ngay dữ liệu mới nhất.

---

## ✉️ KÍCH HOẠT GÓP Ý QUA EMAIL (`tranhongquan6995@gmail.com`)

- Chức năng **Góp Ý & Báo Lỗi** gửi trực tiếp qua FormSubmit về `tranhongquan6995@gmail.com`.
- **Lưu ý lần đầu tiên:** Sau khi deploy lên Vercel, anh hãy tự gửi thử 1 góp ý mẫu trên web. FormSubmit sẽ gửi một email xác nhận (**Activate Form**) vào hộp thư `tranhongquan6995@gmail.com` — anh bấm xác nhận 1 lần duy nhất, từ đó mọi góp ý của thầy cô sẽ tự động gửi thẳng về email.
