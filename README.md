# Nhịp Ví

Nhịp Ví giúp bạn ghi thu chi, theo dõi nhiều ví và quản lý ngân sách theo kỳ nhận lương. Ứng dụng dùng React Native, TypeScript và SQLite. Kỳ mặc định bắt đầu vào ngày 25.

[Chính sách quyền riêng tư](https://baopham101.github.io/nhipVi/privacy.html) · [Hướng dẫn xóa dữ liệu](https://baopham101.github.io/nhipVi/privacy.html#delete) · [Hỗ trợ](mailto:baopg.dev@gmail.com)

### Đăng nhập và quyền Premium

Xem [cấu hình Google OAuth, Spring Boot và PostgreSQL](https://github.com/baopham101/nhipVi_BE#readme). Đăng nhập tùy chọn. Sổ tài chính nằm trên thiết bị.

Mở **Tiện ích → Nhịp Ví Premium** để so sánh hai gói. Người chưa đăng nhập và tài khoản miễn phí có 2 ví đang dùng, 2 ngân sách mỗi kỳ (kể cả ngân sách tổng), 3 lịch định kỳ (kể cả lịch tạm dừng) và 2 mục tiêu đã lưu. Khi hết Premium, sổ vẫn giữ các mục hiện có và cho phép chỉnh sửa. Các giới hạn áp dụng khi tạo thêm hoặc kích hoạt lại ví. Khôi phục bản sao không cắt bớt dữ liệu.

Đọc ảnh miễn phí 5 lượt thành công mỗi tháng dương lịch theo giờ Việt Nam trên mỗi thiết bị. Một lượt có thể đọc tối đa 3 ảnh. Bộ đếm nằm ngoài bản sao lưu, không đồng bộ giữa thiết bị và sẽ mất nếu xóa dữ liệu ứng dụng. Nhập tay, đính kèm ảnh và phân tích văn bản dán thủ công không trừ lượt.

Premium bỏ các hạn mức trên, tắt quảng cáo mẫu, mở so sánh chi tiết hai kỳ và xuất CSV. Báo cáo cơ bản, chuyển nội bộ, tùy chỉnh kỳ lương và sao lưu JSON vẫn miễn phí. Android hỗ trợ chọn gói và khôi phục giao dịch Google Play khi máy chủ mở bán. Xem [cấu hình thử nghiệm](docs/GOOGLE_PLAY.md#premium).

### Chuẩn bị Google Play

[Hồ sơ Android](docs/GOOGLE_PLAY.md) ghi lại mã gói, thông tin cửa hàng và các bước kiểm tra trước phát hành. Dùng `npm run privacy` để tạo lại [trang chính sách](docs/privacy.html). Sau khi thay đổi danh sách quyền trên dự án Android máy ảo đã tạo, chạy `node plugins/withOfflineRelease.js` trước khi build release, rồi kiểm tra bằng `npm run check:apk -- android/app/build/outputs/apk/release/app-release.apk emulator` với ANDROID_HOME đã đặt.

### Quảng cáo mẫu

Cài bản native mới rồi mở Tiện ích → Cài đặt → Quảng cáo thử nghiệm. Công tắc mặc định tắt. Bật để thử thẻ sau Ngân sách ở Tổng quan và cuối các trang Báo cáo, Tiện ích. Khi không tải được quảng cáo, thẻ được ẩn. Web và Expo Go không hiển thị quảng cáo. Dùng `npm run android` để cập nhật cấu hình Android trên máy ảo.

Bản này chỉ dùng mã mẫu Google và không tạo doanh thu. Trước khi dùng quảng cáo thật cần đăng ký ứng dụng và đơn vị quảng cáo, hoàn thiện quy trình đồng ý theo khu vực với Google UMP, kiểm tra dữ liệu SDK và cập nhật chính sách công khai cùng khai báo Play Console.

### Hai ví miễn phí

Từ 0.2.1, sổ mới có Tiền mặt và ví được chọn khi thiết lập. Nếu chọn Tiền mặt hoặc dùng thiết lập mặc định, ví còn lại là Tài khoản A. Bạn có thể đổi tên từng ví và chuyển tiền giữa hai ví. Chuyển nội bộ giữ nguyên tổng thu chi.

Hạn mức áp dụng khi thêm hoặc bật lại ví. Ví đã ngừng vẫn giữ số dư và lịch sử. Sổ cũ và bản khôi phục có hơn hai ví đang dùng giữ nguyên các ví đó. Nếu ngừng sử dụng một ví, bạn cần còn dưới hai ví đang dùng mới có thể bật lại.

### Lần đầu mở ứng dụng

Từ [màn hình chào](docs/welcome.png), chọn **Bắt đầu** để đặt [ngày nhận lương](docs/payday.png) từ 1 đến 31, mặc định là 25. Tháng ngắn dùng ngày cuối tháng rồi trở về ngày đã chọn ở tháng tiếp theo.

Chọn [ví mặc định và số dư ban đầu](docs/opening-wallet.png), đặt [ngân sách tổng](docs/opening-budget.png) nếu muốn, rồi [kiểm tra lại](docs/setup-review.png) trước khi lưu. Số dư ban đầu không tính vào thu nhập. Có thể chọn **Dùng thiết lập mặc định** ngay từ đầu.

Trên điện thoại, ứng dụng ghi nhớ lựa chọn và bỏ qua hướng dẫn nếu sổ đã có dữ liệu hoặc đã tùy chỉnh. Bản web chỉ lưu trong phiên hiện tại.

### Chạy Nhịp Ví trên máy ảo Android

Bản cài thử độc lập dùng gói `com.oceanfinance.smoketest`, khóa ký thử và sổ cá nhân riêng. Không cần chạy Metro. Để cập nhật, giữ nguyên khóa ký và dùng `adb install -r`. Không gỡ ứng dụng nếu cần giữ dữ liệu trên máy ảo.

Mở máy ảo trong Android Studio → Device Manager. Sau khi máy khởi động, chạy `npm run android` từ thư mục dự án. Lệnh tự tạo dự án Android nếu chưa có, build APK từ mã hiện tại, kiểm tra quyền và mã gói, cài cập nhật và mở Nhịp Ví. Khi thay đổi mã, chạy lại lệnh này. APK nằm ở `android/app/build/outputs/apk/release/app-release.apk`. Không dùng bản thử này để phát hành.

Trên Windows, lệnh tự tìm SDK và JDK ở vị trí mặc định của Android Studio. Nếu cài ở nơi khác, đặt `ANDROID_HOME` và `JAVA_HOME`. Khi có nhiều máy ảo, chọn máy qua `$env:ANDROID_SERIAL='emulator-5554'` trong PowerShell. Lệnh này chỉ cài trên máy ảo.

Để phát triển với Expo Go và tự tải lại khi sửa mã, dùng `npm run android:expo`. Sổ trong Expo Go và sổ của bản độc lập được lưu riêng.

[Xem video thao tác trên bản web với dữ liệu mẫu](docs/ocean-motion.mp4)

Trong [Lịch theo tuần](docs/motion-week.png), [vuốt sang trái](docs/swipe.png) trên một giao dịch để hiện Sửa và Xóa. Chạm vào tên để thu lại. Kéo phần đầu [bảng chọn](docs/motion-sheet.png) xuống để đóng. Bật Giảm chuyển động trên thiết bị để hạn chế hiệu ứng.

[Tiện ích](docs/utilities.png) cho phép đổi ngày bắt đầu kỳ lương, bật hoặc tắt nhắc hạn trong ứng dụng và [phân loại lại giao dịch](docs/classify.png). Biến động thu chi và Báo cáo thống kê cùng mở [báo cáo sáu kỳ](docs/reports.png). Chọn một cột để xem kỳ tương ứng, mở [So sánh](docs/compare.png) hoặc chọn danh mục để xem giao dịch. Mở [Cài đặt ứng dụng](docs/settings.png) từ góc phải của Tổng quan hoặc Tiện ích.

Trong [Giao diện](docs/theme-dark.png), chọn Sáng, Tối hoặc Theo hệ thống (mặc định). Thiết bị ghi nhớ lựa chọn ngay cả khi khôi phục sổ. Xem nền tối trên [Tổng quan](docs/dark-dashboard.png), [Lịch](docs/dark-calendar.png), [Nhập giao dịch](docs/dark-add.png), [Báo cáo](docs/dark-reports.png) và [Tiện ích](docs/dark-utils.png).

Trong **Ví mặc định**, [chọn một ví đang hoạt động](docs/settings-wallet.png) để điền sẵn khi tạo giao dịch và lịch định kỳ. Khi nhập trực tiếp từ màn hình một ví, ứng dụng ưu tiên ví đó. **Tự động** chọn ví đang hoạt động đầu tiên và ưu tiên tài khoản ngân hàng khi mở lối tắt chuyển tiền. Ngừng sử dụng ví mặc định sẽ chuyển về Tự động. Các giao dịch và lịch đã lưu giữ nguyên ví cũ.

Xem [Tổng quan](docs/dashboard.png) và [Lịch](docs/calendar.png) với dữ liệu mẫu.

## Chạy cục bộ

Mở [Cài đặt chu kỳ](docs/cycle.png) từ Tổng quan hoặc Tiện ích. Chọn ngày nhận lương, nhấn **4 kỳ** để [xem 8 kỳ](docs/cycle-expanded.png), sau đó nhấn **Lưu chu kỳ**. Quay lại để bỏ thay đổi chưa lưu.

Dùng Node.js 24 và npm. Từ thư mục dự án, chạy `npm ci` rồi `npm run web`. Dùng `npm run android` với máy ảo Android đã mở hoặc `npm run ios` với Xcode trên macOS. Dùng `npm start` nếu kết nối thiết bị có Expo Go tương thích SDK 58.

Bản phát triển minh họa ngày 22/12/2026. Để dùng ngày thực và sổ cá nhân, đặt `EXPO_PUBLIC_DEMO=0` trong `.env.local` rồi khởi động lại Expo. Bản phát hành mặc định tắt minh họa. Bản web và chế độ minh họa chỉ giữ thay đổi trong phiên.

## Lưu trên thiết bị

Trên Android và iOS, khi tắt minh họa, cuối trang Tổng quan hiển thị **Lưu trên thiết bị**. SQLite lưu dữ liệu trong thư mục ứng dụng. Lần đầu mở có sẵn ví và danh mục mặc định, chưa có giao dịch. Mở lại sẽ đọc sổ đã lưu. Dữ liệu mẫu không được ghi vào sổ này. Gỡ ứng dụng hoặc xóa dữ liệu ứng dụng có thể làm mất sổ. Cơ sở dữ liệu chưa có lớp mã hóa riêng.

Đã thử trên máy ảo Android API 37 với Expo Go SDK 58. Ghi thu nhập 123.456đ và đổi ngày bắt đầu sang 31. Mở lại vẫn còn giao dịch và đúng kỳ. Xóa có xác nhận rồi mở lại, tổng thu trở về 0đ. Cần thử thêm trên iOS và với ảnh thật.

## Sao lưu và xuất dữ liệu

Trong **Tiện ích → Dữ liệu của bạn → [Sao lưu và khôi phục](docs/backup.png)**, chọn **Tạo bản sao lưu**. Trên điện thoại, chọn một thư mục riêng có quyền ghi. Trên web, kiểm tra thư mục tải xuống. Tệp JSON tối đa 32 MB gồm giao dịch, ảnh đính kèm, ví, danh mục, quy tắc ngân sách, lịch định kỳ, ngày bắt đầu kỳ lương, ví mặc định và cài đặt ẩn tiền, nhắc hạn.

Để khôi phục, chọn tệp JSON và [kiểm tra thông tin](docs/restore.png). **Xác nhận thay thế** sẽ thay toàn bộ sổ, kể cả ảnh. Hãy lưu bản sao hiện tại trước khi xác nhận. Chọn **Giữ sổ hiện tại** để hủy. Sổ mẫu và sổ cá nhân dùng tệp riêng.

**[Xuất CSV](docs/csv.png)** cho phép chọn toàn bộ giao dịch, kỳ lương hiện tại hoặc kỳ trước. Mở bằng Excel với UTF-8 và dấu phẩy. Số tiền là số nguyên dương, phân biệt thu, chi và chuyển tiền qua cột loại. CSV chỉ ghi số lượng ảnh và không dùng để khôi phục.

Cả hai định dạng đều chứa số tiền thật ngay cả khi đang ẩn. Tệp chưa mã hóa. Ứng dụng không tự tải tệp lên mạng.

## Tìm giao dịch

Chạm kính lúp ở **Lịch** để [tìm trên toàn bộ sổ](docs/search.png). Ví dụ, gõ **ca phe sang** để tìm **Cà phê sáng**. Mở [Bộ lọc](docs/filters.png) để chọn kỳ lương, khoảng ngày, ví, danh mục, số tiền hoặc giao dịch có ảnh. Bấm **Áp dụng** để cập nhật danh sách và tổng tiền. **Xóa lọc** xóa cả từ khóa và điều kiện. Lọc ví nhận cũng tìm được khoản chuyển đến.

## Nhập giao dịch

Chọn **Thêm** để [nhập thu chi](docs/add.png) hoặc [chuyển giữa hai ví](docs/transfer.png). Nhấn **Tất cả** để chọn danh mục theo loại giao dịch. 

### Nhập bằng ảnh

Chọn **Thêm → Nhập bằng ảnh** rồi chọn tối đa 3 ảnh của cùng một giao dịch. Trong bản cài đặt có mô-đun OCR, nhấn **Đọc ảnh trên thiết bị**. Trên web hoặc Expo Go, bạn có thể dán chữ đã sao chép từ hóa đơn rồi chọn **Tìm giao dịch**.

Chọn [gợi ý](docs/ocr.png), đối chiếu số tiền, loại, ngày, ví và danh mục với ảnh. Chọn **Kiểm tra giao dịch** rồi [xác nhận lưu](docs/ocr-confirm.png). Nếu thấy cảnh báo trùng, kiểm tra sổ trước khi quyết định lưu. Ảnh đã chọn được đính kèm vào giao dịch. Bỏ ảnh không liên quan trước khi xác nhận.

Mỗi lần chỉ lưu một khoản. Nếu ứng dụng đọc sai hoặc không tìm được số tiền, nhập trực tiếp vào biểu mẫu. Hình minh họa trên web dùng văn bản dán.

Để thử OCR trực tiếp, dùng `npm run android` trên máy ảo hoặc `npx expo run:ios` trên macOS.

Trong Tổng quan hoặc Lịch, [vuốt sang trái](docs/swipe.png) để sửa hoặc xóa. Chọn **Giữ lại** để hủy trong [bảng xác nhận](docs/swipe-confirm.png). Ví mẫu thể hiện biến động trong phiên. Chuyển nội bộ không làm thay đổi ngân sách.

## Quản lý ví

Vào **Tiện ích → Quản lý ví** để xem [tài sản và dư nợ](docs/wallets.png). Chọn [Thêm ví](docs/wallet-edit.png) để nhập số dư ban đầu, tên, loại ví, biểu tượng và màu. Với thẻ tín dụng, nhập dư nợ bằng số dương. Ứng dụng trừ dư nợ khi tính số dư ròng. Chọn một ví để xem [lịch sử](docs/wallet-detail.png), sửa hoặc ngừng sử dụng. Ví đã ngừng vẫn được tính vào số dư ròng.

Chọn **Chuyển giữa ví** để thử chuyển 2.000.000đ vào Tiền mặt. Với dữ liệu mẫu, Tài khoản A [thiếu 1.300.000đ](docs/wallet-low.png). Đổi sang Tài khoản B và [xác nhận lưu](docs/wallet-review.png). Tiền mặt tăng lên 3.065.000đ. Số dư ròng vẫn là 18.860.000đ. Đây là thao tác ghi sổ cục bộ, ứng dụng không kết nối ngân hàng.

## Quản lý danh mục

Vào **Tiện ích → Quản lý danh mục** để xem [danh sách](docs/categories.png). Ứng dụng có 14 danh mục chi và 6 danh mục thu mặc định. Bản minh họa thêm nhóm Cá nhân và mục con Quà tặng.

Chọn **Thêm danh mục**, nhập tên, [chọn biểu tượng và màu](docs/category-edit.png). Chọn danh mục cha nếu muốn tạo mục con. Dùng [Sắp xếp](docs/category-sort.png) để đổi thứ tự trong cùng nhóm. Khi ẩn nhóm cha, các mục con cũng tạm ẩn khỏi danh sách chọn. Vào **Đã ẩn** để hiện lại. Lịch sử, hạn mức và lịch định kỳ vẫn được giữ.

Trong **Lịch**, nhấn nhãn danh mục dưới tên giao dịch để đổi phân loại. Nhấn tên giao dịch để mở chi tiết.

## Giao dịch định kỳ

Vào **Tiện ích → Giao dịch định kỳ** hoặc **Tổng quan → Định kỳ** để xem [danh sách](docs/recurring.png). Nhấn **Thêm lịch định kỳ** để tạo khoản dự kiến. Nếu đã thanh toán lần đầu, dùng **Thêm → Lặp lại** để ghi nhận khoản đó và tạo lịch từ lần tiếp theo.

Mở một khoản để [sửa lịch](docs/schedule.png), chọn nhắc hạn, tạm dừng, tiếp tục, xóa hoặc [xác nhận giao dịch](docs/payment.png). Khi xác nhận, ứng dụng ghi nhận theo ngày hôm nay và tính hạn tiếp theo từ hạn gốc. Xóa lịch vẫn giữ các khoản đã ghi nhận. Bật thông báo thiết bị trong Tiện ích để nhận lời nhắc ngoài ứng dụng.

## Quản lý ngân sách

Mở **Tổng quan → Ngân sách → Xem tất cả** hoặc **Tiện ích → Ngân sách** để xem [hạn mức và chi tiêu](docs/budget.png). Nhấn vào số dư để xem giao dịch chi, hoặc **Thiết lập** để [chỉnh ngân sách tổng](docs/budget-edit.png). Trong **Theo danh mục**, nhấn **Thêm** để đặt hạn mức riêng hoặc mở [một danh mục](docs/budget-category.png) để sửa hay tắt ngân sách.

Mỗi hạn mức áp dụng từ kỳ đang chọn đến khi có thiết lập mới. Kỳ đã kết thúc chỉ cho xem. Chuyển dư chỉ cộng phần còn lại dương vào kỳ tiếp theo. Dự tính thay đổi khi phát sinh thêm chi tiêu. Với dữ liệu mẫu, 15.000.000đ trừ 8.640.000đ còn 6.360.000đ, nên kỳ sau có 21.360.000đ nếu giữ nguyên hạn mức và bật chuyển dư.

## Kiểm tra

Chạy `npm run typecheck`, `npm run lint` và `npm test`. Dùng `npx expo export --platform android --platform ios` để kiểm tra đóng gói JavaScript và tài nguyên.

Thử đổi ngày bắt đầu từ 25 sang 31. Kỳ hiện tại sẽ chuyển sang 30/11–30/12/2026 và tổng chi còn 5.090.000đ. Thêm 85.000đ tiền ăn để kiểm tra tổng chi tăng lên 5.175.000đ. Trong Lịch, chọn 22/12 để xem các khoản của ngày này.

Xem [kiến trúc](ARCHITECTURE.md) và [hồ sơ phát hành](docs/GOOGLE_PLAY.md).

## Mục tiêu tiết kiệm

Mở **Tiện ích → Mục tiêu tiết kiệm → Tạo mục tiêu**. Nhập số tiền và ngày đến hạn. Chạm vào thẻ để góp thêm, sửa mục tiêu hoặc xem lịch sử. Có thể xóa khoản góp ghi nhầm sau khi xác nhận.

Mức góp được tính lại theo số tiền còn thiếu và số kỳ lương còn lại, kể cả kỳ này. Khoản góp không chuyển tiền giữa các ví. Hãy sao lưu trước khi khôi phục tệp cũ vì tệp phiên bản 1 không có mục tiêu.

[Tạo mục tiêu](docs/goals-new.png) · [Tiến độ](docs/goals.png) · [Lịch sử](docs/goals-history.png)

## Thông báo cục bộ

[Xem giao diện trên Android](docs/notifications.png)

Ưu tiên bản dựng Android riêng khi kiểm tra điều hướng. Trên máy ảo Android API 37, Expo Go 58.0.7 gặp lỗi LauncherActivity khi chạm thông báo. APK kiểm thử riêng đã mở đúng màn hình.

Trên điện thoại, dùng sổ cá nhân (EXPO_PUBLIC_DEMO=0). Mở **Tiện ích → Thông báo thiết bị**, bật công tắc và cho phép thông báo. Chọn **Gửi thử sau 10 giây**, sau đó về màn hình chính để kiểm tra. Nếu bị chặn, chọn **Mở cài đặt** rồi quay lại ứng dụng. Nhắc hạn trong ứng dụng có công tắc riêng.

- Với giao dịch định kỳ, chọn ngày nhắc khi tạo hoặc sửa lịch. Ứng dụng gộp các lời nhắc cùng ngày, đặt lúc 9 giờ sáng theo giờ Việt Nam. Nếu đã qua giờ nhắc và khoản vẫn chưa quá hạn, ứng dụng có thể nhắc ngay. Thời điểm thực tế phụ thuộc vào hệ điều hành.
- Ứng dụng đặt trước tối đa 48 ngày có lời nhắc và bổ sung lịch khi mở lại. Khi tạm dừng, xóa hoặc xác nhận thanh toán, các lịch chờ được cập nhật. Thông báo không tự ghi nhận thanh toán.
- Khi ứng dụng cập nhật sổ hoặc tính lại ngân sách, mỗi ngân sách chỉ báo mốc cao nhất mới đạt trong kỳ lương (80%, 90% hoặc 100%). Ứng dụng không đọc biến động ngân hàng khi đang đóng.
- Thông báo không chứa số tiền, tên ví hay ghi chú. Quyền trên thiết bị và lịch sử đã báo không đi theo bản sao lưu. Web và chế độ minh họa chỉ có lời nhắc trong ứng dụng.

## Khóa sổ cá nhân

Trên Android hoặc iOS, mở sổ cá nhân với EXPO_PUBLIC_DEMO=0. Trong **Tiện ích → Bảo mật**, chọn **Tạo mã PIN** rồi nhập cùng một mã 6 chữ số hai lần. Mỗi lần mở lại hoặc chuyển ứng dụng sang nền, sổ sẽ khóa. Bạn cũng có thể chọn **Khóa ngay**.

- Đổi mã hoặc tắt khóa cần PIN hiện tại. Sau 5 lần sai, thời gian chờ bắt đầu từ 30 giây, tăng gấp đôi sau mỗi lần sai và tối đa 5 phút.
- Để mở bằng sinh trắc học, chọn **Bật sinh trắc học**, nhập PIN và xác thực với thiết bị. Nếu thiết bị không hỗ trợ hoặc bạn hủy, hãy dùng PIN. Kiểm thử Face ID trên bản dựng iOS riêng.
- Hãy nhớ mã PIN và lưu bản sao ở nơi riêng tư. Chưa có chức năng đặt lại PIN khi quên. Tệp sao lưu không chứa mã và không thay đổi khóa khi khôi phục.
- Mã PIN giới hạn truy cập giao diện. Sổ SQLite, ảnh đính kèm và tệp xuất chưa được mã hóa riêng bằng PIN. Bản web và sổ minh họa không có mục khóa.
