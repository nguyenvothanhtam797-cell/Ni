# Hướng dẫn GitHub + Railway cho SHARE-Hi88

## A. Đưa source lên GitHub

1. Giải nén ZIP và mở thư mục `SHARE-Hi88-main`.
2. Tạo repository GitHub `SHARE-Hi88` hoặc dùng repository hiện có.
3. Đảm bảo `.env`, `*.sqlite3`, backup và token không được đưa vào Git.
4. Tại terminal trong thư mục source:

```bash
git init
git branch -M main
git add .
git commit -m "Build full SHARE-Hi88 Telegram bot"
git remote add origin https://github.com/linhbui7997-afk/SHARE-Hi88.git
git push -u origin main
```

Nếu repository đã có lịch sử Git, hãy `git clone` repository trước, chép các file đã cập nhật vào bản clone, sau đó `git add`, `git commit`, `git push`. Không dùng `git push --force` để tránh ghi đè lịch sử.

Nếu GitHub báo `403 account suspended`, dừng thao tác và xử lý trạng thái tài khoản/quyền repository trước. Có thể dùng GitLab repo `https://gitlab.com/nibot-group1/share-hi88.git` làm nơi lưu source, nhưng Railway cần được kết nối đúng provider/repository đã chọn.

## B. Kết nối Railway

1. Mở Railway project `github/ShareHi88`.
2. Chọn service `SHARE-Hi88` (không tạo service bot thứ hai nếu service cũ đang chạy).
3. Trong Settings/Source, kết nối repo và branch `main`.
4. Trong Variables, cấu hình tối thiểu:
   - `BOT_TOKEN`: token từ BotFather.
   - `MAIN_ADMIN_ID`: Telegram numeric user ID của chủ bot.
   - `ADMIN_IDS`: tùy chọn, danh sách ID Admin phụ phân tách bằng dấu phẩy.
   - `DATABASE_PATH=/data/share_hi88.sqlite3`.
   - `ORDER_NOTIFY_CHAT_ID=-1004436179166`.
   - `SUPPORT_URL`: link CSKH thật.
   - `SEPAY_API_KEY`, `SEPAY_BANK_NAME`, `SEPAY_ACCOUNT_NUMBER`, `SEPAY_ACCOUNT_NAME`, `SEPAY_CODE_PREFIX` nếu dùng nạp tự động.
5. Tạo/giữ Volume và mount vào `/data`. Không bỏ Volume cũ nếu đang chứa database thật.
6. Đặt start command `python bot.py`, healthcheck `/health`.
7. Đặt replica = 1 khi dùng polling.
8. Deploy và chờ deployment trạng thái `SUCCESS`.
9. Mở `https://<domain>/health`; kết quả mong đợi là JSON có `status: ok`.
10. Nhắn `/start` cho bot và chạy từng lệnh, sau đó thử quyền Admin và thông báo group.

## C. Lưu ý khi cập nhật bot đang chạy

- Sao lưu SQLite trước deploy.
- Không đổi `DATABASE_PATH` khỏi Volume cũ.
- Không chạy đồng thời hai deployment polling bằng cùng `BOT_TOKEN`.
- Không bật SePay nếu chưa cấu hình API key và xác thực webhook.
- Nếu nhóm không nhận thông báo, thêm bot vào nhóm, cho phép gửi tin nhắn và kiểm tra log Railway.
- Nếu Bot Token từng lộ, thu hồi/cấp lại qua BotFather rồi cập nhật Railway Variables.
