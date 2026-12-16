# SHARE-Hi88 Telegram Bot — FULL

Mã nguồn bot Telegram `@sharehi88bot`, dùng Python + aiogram 3 + SQLite/aiosqlite + aiohttp. Chạy long polling và mở HTTP healthcheck + SePay webhook trên cùng tiến trình.

## Chức năng chính

- Lệnh khách hàng: `/start`, `/menu`, `/kmshare`, `/codegame`, `/codetele`, `/donhang`, `/hotro`, `/help`.
- Menu chính có thể quản lý trong bot: bật/tắt, khóa mục cố định, đổi thứ tự, sửa nhãn/nội dung/ảnh/liên kết; mã định danh ổn định.
- KM SHARE, CODE GAME (RR88/MM88), CODE TELEGRAM (J88, MB66, NEW88, HI88, LLWIN).
- Giá CODE TELEGRAM mặc định: J88/MB66/NEW88/HI88 8.000đ; LLWIN 5.000đ. J88 yêu cầu tên tài khoản + 4 số cuối STK; các SITE khác yêu cầu tên tài khoản.
- Ví người dùng, nạp tiền qua SePay, lịch sử giao dịch, đơn hàng, hoàn tiền và trạng thái xử lý.
- Thông báo đơn mới tới Admin và `ORDER_NOTIFY_CHAT_ID` (mặc định `-1004436179166`).
- Bảng quản trị BENI SYSTEM: User Manager, Admin Manager, phân quyền, quản lý menu, quản lý nội dung/nút đặt đơn, thông báo, database backup, thống kê, cấu hình, bảo trì và audit log.
- SQLite schema có `CREATE TABLE IF NOT EXISTS` và migration bổ sung cột để giữ dữ liệu cũ.
- Quyền Admin chính lấy từ `MAIN_ADMIN_ID`; Admin phụ lấy từ `ADMIN_IDS` và bảng `admins`. Không có token hoặc API key trong mã nguồn.

## Cấu trúc

```text
SHARE-Hi88/
├── bot.py
├── handlers/
│   └── admin_system.py
├── tests/
│   └── test_source_safety.py
├── .env.example
├── .gitignore
├── Procfile
├── railway.toml
├── requirements.txt
├── README.md
├── ADMIN_PANEL.md
└── DEPLOY_GITHUB_RAILWAY.md
```

## Chạy local

Python 3.11+ (khuyến nghị 3.12).

```bash
python -m venv .venv
# Windows: .venv\\Scripts\\activate
# macOS/Linux:
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
# Điền BOT_TOKEN, MAIN_ADMIN_ID và các cấu hình cần thiết vào .env
python bot.py
```

## Cấu hình Railway

1. Tạo/giữ service `SHARE-Hi88` trong project `github/ShareHi88`, environment `production`.
2. Mount Persistent Volume tại `/data`.
3. Đặt `DATABASE_PATH=/data/share_hi88.sqlite3`.
4. Đặt `BOT_TOKEN`, `MAIN_ADMIN_ID`, `ADMIN_IDS`, `SUPPORT_URL`, `ORDER_NOTIFY_CHAT_ID` và SePay variables trong Railway Variables.
5. Start command: `python bot.py` (đã có trong `railway.toml` và `Procfile`).
6. Healthcheck: `/health`; port lấy từ Railway `PORT`.
7. Chỉ chạy một replica polling cho cùng một bot token để tránh xung đột getUpdates.

## SePay

- Webhook URL: `https://<railway-domain>/sepay-webhook`
- Header xác thực theo định dạng `Authorization: Apikey <SEPAY_API_KEY>`.
- Cấu hình đúng bank/account, tiền tố mã nạp và API key giống hệt Railway.
- Nếu chưa cấu hình `SEPAY_API_KEY`, webhook bị vô hiệu hóa; không được bật nạp tiền tự động trước khi kiểm tra webhook.

## Kiểm thử

```bash
python -m py_compile bot.py handlers/admin_system.py
python -m unittest discover -s tests -v
```

Kiểm thử tĩnh không thay thế kiểm thử Telegram thật. Trước khi mở bán cần kiểm tra /start, từng lệnh, J88 4 số cuối, từng giá, trừ ví đúng một lần, hoàn đơn, webhook SePay chống trùng, thông báo group, quyền Admin phụ và backup/restore.

## Bảo mật và dữ liệu

- Không commit `.env`, Bot Token, SePay API key, mật khẩu hay bản SQLite đang chạy.
- Không gửi Bot Token qua Telegram chat. Dùng Railway Variables.
- Giới hạn quyền bot trong nhóm ở mức cần thiết.
- Thông báo người dùng về dữ liệu được thu thập; chỉ thu thập thông tin cần thiết và giới hạn người được xem.
- Backup DB định kỳ ra nơi lưu trữ bền vững và kiểm tra khả năng restore.
