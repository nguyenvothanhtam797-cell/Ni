# DEV TOOLS 38 — PRO

Bộ công cụ lập trình trực tuyến gồm 38 tiện ích, giao diện tiếng Việt, responsive, tài khoản thành viên, phân quyền Admin, thống kê và API.

## Yêu cầu
- Node.js 20+
- npm
- Git

## Chạy local
1. Sao chép `.env.example` thành `.env`.
2. Đặt `JWT_SECRET` thành chuỗi ngẫu nhiên dài; đổi `ADMIN_EMAIL` và `ADMIN_PASSWORD`.
3. Cài đặt và chạy:
   ```bash
   npm install
   npm start
   ```
4. Mở `http://localhost:3000`.

Admin đầu tiên được tạo tự động khi ứng dụng khởi động nếu có `ADMIN_EMAIL` và `ADMIN_PASSWORD`. Đăng nhập bằng email/mật khẩu này.

## Triển khai GitHub + Railway
1. Tạo repository GitHub mới, tải toàn bộ mã nguồn lên.
2. Railway → New Project → Deploy from GitHub Repo → chọn repository.
3. Trong Variables, thêm:
   - `NODE_ENV=production`
   - `JWT_SECRET` = chuỗi ngẫu nhiên mạnh (không chia sẻ)
   - `ADMIN_EMAIL` = email quản trị
   - `ADMIN_PASSWORD` = mật khẩu mạnh tối thiểu 10 ký tự
   - `APP_ORIGIN` = domain Railway của bạn (nếu đã có domain)
4. Railway → Settings → Networking → Generate Domain.
5. Railway dùng lệnh `npm start`; health check: `/api/health`.

## Lưu ý triển khai quan trọng
- Bản hiện tại dùng kho dữ liệu JSON dạng file tại `data/db.json` (chưa phải SQLite/PostgreSQL). Trên Railway, hãy gắn Volume và mount tại `/app/data` để dữ liệu tồn tại qua lần deploy/restart. Với hệ thống lớn/nhiều replica, nên thay JSON store bằng PostgreSQL.
- Không commit `.env`, token hoặc mật khẩu lên GitHub.
- Đổi mật khẩu Admin ngay sau khi triển khai. Tạo `JWT_SECRET` riêng, không dùng giá trị mẫu.
- CORS nên giới hạn `APP_ORIGIN` thành domain thật.
- JWT hiện có thời hạn 12 giờ. Đăng xuất bằng cách xóa token phía trình duyệt.
- JWT Decoder chỉ giải mã nội dung, không xác minh chữ ký.
- MD5 chưa được triển khai trong bản client; ưu tiên SHA-256 trở lên.
- Một số định dạng code hiện dùng formatter cơ bản, không phải formatter chuẩn ngôn ngữ đầy đủ.
- UUID v1 trong giao diện hiện dùng UUID ngẫu nhiên v4; cần nâng cấp nếu yêu cầu UUID v1 chuẩn.
- Chức năng xem trước URL có thể bị website đích chặn bởi X-Frame-Options/CSP.
- Các thao tác Base64, URL, JSON, HTML, hash/HMAC chạy trên trình duyệt. DNS và nén JS chạy qua backend.

## API
- `GET /api/health`
- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/me` (Bearer token)
- `POST /api/events` (Bearer token)
- `GET /api/admin/overview` (Admin)
- `GET /api/admin/users` (Admin)
- `PATCH /api/admin/users/:id/role` (Admin)
- `PATCH /api/admin/settings` (Admin)
- `POST /api/convert/json-xml`
- `POST /api/convert/js-minify`
- `GET /api/dns?domain=example.com`

## Bảo mật & dữ liệu
Đây là bộ mã nguồn khởi đầu có thể chạy và mở rộng. Trước khi mở công khai quy mô lớn, nên chuyển database sang PostgreSQL, bổ sung xác minh email, reset mật khẩu, audit log đầy đủ, CSRF strategy nếu dùng cookie, backup định kỳ và kiểm thử bảo mật.
