# Bảo vệ dữ liệu Nhịp Ví

Không gửi mã PIN, ảnh hóa đơn, khóa ký, tệp sao lưu hay dữ liệu người dùng trong issue, pull request, nhật ký hoặc video. Báo lỗi bảo mật riêng cho baopg.dev@gmail.com bằng mô tả đã loại bỏ dữ liệu nhạy cảm.

## Thiết lập trên mỗi máy

Cài Node.js và [Gitleaks 8.30.1](https://github.com/gitleaks/gitleaks/releases/tag/v8.30.1) từ bản phát hành chính thức, đối chiếu SHA-256. Đặt chương trình trong PATH hoặc tại `.git/security-tools/gitleaks.exe` trên Windows, `.git/security-tools/gitleaks` trên macOS và Linux.

Đọc các tệp trong `.githooks` và `scripts/guard-secrets.cjs` trước khi bật. Nếu máy đã có bộ hook riêng, tích hợp các bước kiểm tra vào bộ hiện có. Với kho mới, chạy từ thư mục gốc.

```sh
git config --local core.hooksPath .githooks
npm run security:scan
```

- Kiểm tra `git diff --cached` và xem trực tiếp ảnh, video trước khi commit. Chỉ dùng dữ liệu minh họa.
- Trước commit, bộ kiểm tra rà tên tệp, nội dung sổ và thay đổi đã chọn. Thông điệp commit được quét riêng. Trước push, kiểm tra lịch sử của từng nhánh gửi đi. Tệp ZIP quảng bá chỉ được chấp nhận khi trùng với bản đã duyệt.
- Nếu bộ kiểm tra dừng, kiểm tra trạng thái Git, quyền đọc, phiên bản Gitleaks và nội dung thay đổi. Không bỏ qua cảnh báo chỉ để đẩy mã.
- GitHub Actions chạy sau khi mã đã được gửi. Bản sao mới không tự bật hook. Không dựa vào CI để giữ bí mật khỏi kho công khai.
- Không đặt bí mật trong biến EXPO_PUBLIC_, tài nguyên ứng dụng hoặc cấu hình đóng gói. Bản phát hành ứng dụng có thể bị đọc. Giữ khóa ký và mật khẩu bên ngoài dự án.

## Nếu đã công khai bí mật

Thu hồi hoặc thay khóa tại dịch vụ phát hành ngay, kiểm tra nhật ký sử dụng và hạn chế quyền. Sau đó xác định các commit, bản dựng và tệp công khai liên quan. Xóa tệp trong commit mới vẫn để lại bản cũ trong lịch sử. Phối hợp với chủ kho trước khi viết lại lịch sử hoặc xử lý các bản sao khác.
