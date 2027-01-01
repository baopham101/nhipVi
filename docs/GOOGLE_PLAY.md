# Nhịp Ví trên Google Play

## 1.0.0 (20) · Trước khi gửi duyệt

1. Kiểm tra Dashboard → Production access. Với [tài khoản cá nhân tạo sau 13/11/2023](https://support.google.com/googleplay/android-developer/answer/14151465), cần tối thiểu 12 người tham gia thử nghiệm kín liên tục 14 ngày và đăng ký quyền phát hành. Internal testing không thay thế bước này.
2. Hoàn tất App content theo bảng bên dưới. Trong App access, chọn Yes và nhập mã Demo vào trường Password, để trống Username. Dán hướng dẫn tiếng Anh bên dưới vào phần hướng dẫn, cung cấp thông tin truy cập riêng qua Play Console.
3. Kiểm tra [website](https://baopham101.github.io/nhipVi/) và chính sách khi không đăng nhập. Đối chiếu [app-ads.txt](app-ads.txt) với đoạn mã từ AdMob. [Google yêu cầu](https://support.google.com/admob/answer/9363762) tệp tại https://baopham101.github.io/app-ads.txt nếu dùng website trên. Chỉ đặt trong /nhipVi/ chưa đủ.
4. Trước khi kiểm thử bản này, đăng ký thiết bị thử trong AdMob hoặc giữ quảng cáo tắt. Không bấm quảng cáo thật. Kiểm tra nâng cấp từ bản 17, sổ cũ, đăng nhập, quyền Premium, ngoại tuyến, nhập ảnh, sao lưu, thông báo và xóa tài khoản trên sổ thử. Đọc Pre-launch report và xử lý lỗi trước khi công khai.
5. Kiểm tra Việt Nam, giá gói, tên, ảnh và ghi chú. Chỉ chuyển bản đã kiểm tra sang Production sau khi được duyệt phát hành. Liên kết cửa hàng trong AdMob và xác minh app-ads.txt khi ứng dụng có trang công khai.

Mã Demo dùng cho cả điện thoại và ô Password là kết quả của -Action Play (32 ký tự). Giá trị -Action Render (64 ký tự) chỉ dùng để cấu hình máy chủ. Không cắt ngắn giá trị Render để thay cho mã Demo.

### Hướng dẫn xét duyệt bằng tiếng Anh

On first launch, choose “Dùng thiết lập mặc định”. Open “Tiện ích” → “Cài đặt” → “Dùng mã Demo”. Paste the 32-character password provided above into “Mã Demo” and tap “Mở phiên Demo”. No username, Google sign-in or purchase is needed. Allow up to 90 seconds for verification. Premium lasts four hours or until the app process exits. Reuse the same code to sign in again. Use sample data only.

### Ghi chú phát hành tiếng Việt

<vi>
Quản lý thu chi theo ngày nhận lương, kể cả khi kỳ lương trải qua hai tháng.
Theo dõi ngân sách, lịch giao dịch và các khoản sắp đến hạn.
Ghi sổ ngoại tuyến, sao lưu trên thiết bị và tùy chọn nâng cấp Premium qua Google Play.
</vi>

## Bộ hình tiếng Việt

[Xem trước](google-play/preview.png) · [Tải bộ PNG](google-play/nhip-vi-vi.zip) · [Banner](google-play/vi/feature.png) · [Biểu tượng](google-play/vi/icon.png)

Banner minh họa ngày nhận lương 25 trên nền sóng xanh. Dùng riêng biểu tượng 512 × 512 và banner 1024 × 500 vào các trường tương ứng. Tám ảnh điện thoại 1080 × 1920 được đánh số theo thứ tự đề xuất. Không tải tấm tổng hợp lên cửa hàng.

| Ảnh | Văn bản thay thế đề xuất |
| --- | --- |
| 01 | Tổng quan kỳ lương từ 25 tháng 11 đến 24 tháng 12 với tổng thu, chi và ngân sách còn lại. |
| 02 | Chọn ngày 25 làm ngày nhận lương và xem trước các kỳ tiếp theo. |
| 03 | Chọn danh mục cho khoản chi 85.000 đồng trong màn hình nhập giao dịch. |
| 04 | Lịch hiển thị thu chi từng ngày trong một kỳ lương trải qua hai tháng. |
| 05 | Theo dõi ngân sách tổng và các danh mục gần hết hoặc vượt hạn mức. |
| 06 | Báo cáo so sánh thu nhập và chi tiêu qua sáu kỳ lương. |
| 07 | Số dư của tiền mặt, tài khoản ngân hàng, ví điện tử và thẻ tín dụng. |
| 08 | Danh sách tiền điện, điện thoại và Internet sắp đến hạn. |

Ảnh lấy từ giao diện thật của bản React Native Web chạy dữ liệu mẫu, không dùng sổ cá nhân. Đối chiếu với AAB Android cuối cùng, đặc biệt là vùng an toàn, bàn phím, phông chữ và bố cục trước khi đăng. Xem [hướng dẫn hình ảnh Google Play](https://support.google.com/googleplay/android-developer/answer/9866151?hl=en).

Để dựng lại trên máy phát triển có Edge, Playwright Core và pngjs, chạy từ thư mục gốc bằng PowerShell trong một phiên riêng. Dữ liệu mẫu chỉ bật cho lệnh xuất bên dưới.

```powershell
$env:EXPO_PUBLIC_DEMO='1'
try {
  node_modules\.bin\expo.cmd export --platform web --output-dir .expo/qa/store-demo
  if ($LASTEXITCODE) { throw 'Export failed' }
} finally { $env:EXPO_PUBLIC_DEMO='0' }
node scripts/store/capture.cjs
if ($LASTEXITCODE) { throw 'Capture failed' }
node scripts/store/render.cjs
if ($LASTEXITCODE) { throw 'Rendering failed' }
Compress-Archive -Path docs/google-play/vi/*.png -DestinationPath docs/google-play/nhip-vi-vi.zip -Force
```

## Nội dung đề xuất

**Tên** Nhịp Ví: Quản lý chi tiêu

**Danh mục** Tài chính · Tiếng Việt

**Mô tả ngắn**

Ghi thu chi, đặt ngân sách và xem báo cáo theo ngày nhận lương của bạn.

**Mô tả đầy đủ**

Bạn nhận lương ngày 25? Nhịp Ví giúp bạn xem các khoản chi từ ngày 25 tháng trước đến hết ngày 24 tháng này. Bạn có thể chọn bất kỳ ngày nào từ 1 đến 31. Với tháng ngắn, kỳ lương bắt đầu vào ngày cuối tháng nếu ngày đã chọn không tồn tại.

- Ghi nhanh thu nhập và chi tiêu, phân loại từng giao dịch và xem lại trên lịch.
- Bản miễn phí cho phép dùng hai ví. Chuyển nội bộ không làm tăng tổng thu hoặc chi.
- Đặt ngân sách tổng hoặc theo danh mục và theo dõi số tiền còn lại.
- Xem các khoản định kỳ sắp đến hạn và đặt lời nhắc.
- So sánh thu chi giữa các kỳ và theo dõi mục tiêu tiết kiệm.
- Tạo bản sao miễn phí để tự khôi phục khi chuyển thiết bị. Tài khoản Premium có thể xuất CSV và so sánh chi tiết hai kỳ.

Bạn có thể ghi sổ miễn phí mà không cần tài khoản. Premium là lựa chọn trả phí qua Google Play, có gói tháng và năm tự gia hạn hoặc mua trọn đời một lần. Đăng nhập Google để sử dụng Premium. Bản miễn phí có tùy chọn bật quảng cáo không cá nhân hóa.

Bạn có thể sử dụng Nhịp Ví khi ngoại tuyến. Sổ được lưu trên thiết bị. Hãy sao lưu trước khi xóa dữ liệu hoặc đổi máy. Nhịp Ví chỉ ghi nhận giao dịch và không thực hiện thanh toán hay chuyển tiền thật.

**Hỗ trợ** baopg.dev@gmail.com

## Chuẩn bị bản Android

- Mã gói `com.nhipvi.app`, ứng viên phát hành 1.0.0, mã bản dựng 20, profile play-public. Tăng versionCode sau mỗi lần tải lên. Không dùng mã quảng cáo mẫu để kiếm tiền.
- Từ bản 9, Tổng quan kiểm tra bản cập nhật qua Google Play khi mở ứng dụng và khi quay lại sau ít nhất 15 phút. Chọn **Để sau** chỉ ẩn thông báo cho mã bản dựng đó. Trong **Cài đặt**, người dùng vẫn có thể kiểm tra thủ công. Để thử, cài bản 9 từ Play rồi phân phối một bản có mã lớn hơn cho cùng tài khoản thử nghiệm.
- Thư mục Android hiện tại phục vụ máy ảo x86_64 với gói `com.oceanfinance.smoketest` và khóa thử. Không dùng APK này để xuất bản. Hai gói có vùng dữ liệu riêng.
- Hồ sơ production trong eas.json yêu cầu AAB và sổ cá nhân. Dùng thư mục build sạch để Expo tạo lại Android từ cấu hình, bỏ thư mục Android máy ảo. Đảm bảo không đóng gói dữ liệu thật, ảnh kiểm thử riêng, khóa hoặc tệp môi trường. Chỉ dùng dịch vụ build bên ngoài sau khi duyệt việc tải mã nguồn lên. Có thể build cục bộ với khóa tải lên riêng.
- Trước phát hành, kiểm tra chữ ký và chứng thư, ABI arm64-v8a, target SDK và khả năng chạy trên máy thật. Kiểm tra APK sinh từ AAB bằng `npm run check:apk -- <đường-dẫn-apk> production` với ANDROID_HOME. Công cụ kiểm tra mã gói, cờ debug, quyền thông báo và các quyền bị chặn. Chữ ký và luồng dữ liệu cần kiểm tra riêng.
- Đã kiểm tra APK máy ảo qua aapt. Giữ quyền thông báo, rung, khởi động lại, đánh thức, trạng thái kết nối, huy hiệu, phát hiện thao tác chụp màn hình và xác thực thiết bị. Kiểm tra lại việc chọn ảnh, đọc hóa đơn, sao lưu và khôi phục qua trình chọn hệ thống, thông báo khi khóa máy, mã PIN và sinh trắc học trên bản phân phối.

## Hồ sơ cần hoàn tất

- [Chính sách dữ liệu](https://support.google.com/googleplay/android-developer/answer/10144311?hl=en). Chạy `npm run privacy` khi thay đổi nội dung trong src/features/settings/privacy.json. Dùng [URL chính sách](https://baopham101.github.io/nhipVi/privacy.html) trong Play Console. Trang được xuất bản từ thư mục docs trên main. Kiểm tra khi chưa đăng nhập sau mỗi lần thay đổi. Đối chiếu tên nhà phát triển và email với hồ sơ thực tế.
- [An toàn dữ liệu](https://support.google.com/googleplay/android-developer/answer/10787469?hl=en). Kiểm tra SDK và lưu lượng trên bản ký cuối, gồm [Google Mobile Ads](https://developers.google.com/admob/android/privacy/play-data-disclosure), [ML Kit](https://developers.google.com/ml-kit/android-data-disclosure), thư viện thông báo và dịch vụ hệ thống. Đối chiếu chẩn đoán, mã cài đặt, thông tin ứng dụng và thiết bị. Không suy ra kết luận cho toàn bộ biểu mẫu từ quyền Internet. Phân biệt dữ liệu sổ xử lý tại máy với việc người dùng chủ động chọn nơi lưu tệp.
- [Tính năng tài chính](https://support.google.com/googleplay/android-developer/answer/13849271?hl=en). Mô tả sổ cá nhân, ngân sách, báo cáo và ví ghi chép. Đối chiếu lựa chọn trong biểu mẫu với chức năng thực tế. Không có chức năng giữ tiền, chuyển tiền thật hoặc cho vay.
- [Ảnh và video](https://support.google.com/googleplay/android-developer/answer/14115180?hl=en). Ứng dụng dùng trình chọn ảnh hệ thống. Kiểm tra manifest của mọi bản được phân phối.
- Duyệt nhãn hiệu, quyền sử dụng tài sản, biểu tượng, ảnh giới thiệu và ảnh chụp bằng sổ mẫu. Hoàn tất khai báo quảng cáo, phân loại nội dung, đối tượng, quyền truy cập ứng dụng và các bước kiểm thử theo tài khoản Play Console. Chưa gửi biểu mẫu hoặc tải bản dựng lên cửa hàng.

## Bản nháp khai báo Play Console

| Nội dung | Thông tin cần đối chiếu với bản Android ký cuối |
| --- | --- |
| Quyền truy cập | Có phần hạn chế. Chọn Dùng thiết lập mặc định để ghi sổ miễn phí. Premium cần đăng nhập Google và quyền đã cấp. Cung cấp hướng dẫn và mã Demo cho Google qua Sign-in details. Kiểm tra truy cập trên máy mới, không yêu cầu mua, OTP hoặc PIN cá nhân. Không lưu thông tin đăng nhập trong Git. |
| Quảng cáo | Có quảng cáo. Mặc định tắt. Khi người dùng miễn phí bật, Tổng quan và Báo cáo có thể hiển thị quảng cáo gốc không cá nhân hóa. Premium không hiển thị quảng cáo. |
| Tài chính | Ghi chép tài chính cá nhân, ngân sách và báo cáo. Không truy cập tài khoản ngân hàng, không giữ tiền hay thực hiện giao dịch. |
| Tài khoản và xóa dữ liệu | Đăng nhập Google tùy chọn. Trong Tiện ích → Cài đặt chọn Xóa tài khoản Nhịp Ví. Dùng [trang yêu cầu xóa tài khoản và dữ liệu](https://baopham101.github.io/nhipVi/privacy.html#delete). Tệp xuất cần xóa riêng. |
| An toàn dữ liệu | Có truyền dữ liệu. Đối chiếu mã người dùng, lịch sử mua Premium, quyền truy cập tài khoản, vị trí gần đúng từ IP, tương tác ứng dụng, mã thiết bị, chẩn đoán và hiệu suất với từng SDK. Phân biệt thu thập và chia sẻ. Sổ và nội dung hóa đơn được xử lý tại máy. |
| Đối tượng và phân loại | Nhà phát hành chọn nhóm tuổi thực tế và trả lời bảng hỏi phân loại nội dung trên Play Console. |

Xem [hướng dẫn chuẩn bị xét duyệt](https://support.google.com/googleplay/android-developer/answer/9859455) và [điều kiện xóa tài khoản](https://support.google.com/googleplay/android-developer/answer/13327111). Đây là thông tin chuẩn bị, chưa gửi tới Google.

## Premium

Bản 0.2.7 (11) dùng Google Play Billing trên Android. Tải AAB lên Internal testing. Giữ nguyên bản thử nội bộ cho tới khi đã thử mua, khôi phục, hủy, gia hạn và hoàn tiền.

| Loại | Mã sản phẩm | Gói cơ sở | Giá tại Việt Nam |
| --- | --- | --- | --- |
| Đăng ký tự gia hạn mỗi tháng | nhipvi_premium | monthly | 19.000đ |
| Đăng ký tự gia hạn mỗi năm | nhipvi_premium | yearly | 149.000đ |
| Mua một lần, không tiêu thụ | nhipvi_lifetime | Mua vĩnh viễn | 499.000đ |

1. Trong Play Console của com.nhipvi.app, tạo **một** subscription có hai base plan trên, một one-time product có một tùy chọn Buy. Bật bán cho Việt Nam và kích hoạt từng gói. Chưa tạo ưu đãi hoặc thời gian dùng thử. Ứng dụng lấy giá từ Play, chỉ hiển thị giá dự kiến nếu chưa tải được giá.
2. Thực hiện mục Google Play Billing trong README của kho nhipVi_BE. Xác minh quyền API và cơ sở dữ liệu trước khi bật PLAY_BILLING_ENABLED. Đăng nhập lại hoặc kiểm tra gói để làm mới quyền.
3. Thêm email thử vào cả Internal testing và License testing. Cài qua Play bằng tài khoản này. Chỉ tiếp tục khi hộp thoại Google Play hiển thị phương thức thanh toán thử. Xem [hướng dẫn thử nghiệm](https://developer.android.com/google/play/billing/test).
4. Vào Tiện ích → Nhịp Ví Premium. Kiểm tra giá, thời hạn, hủy hộp thoại, thẻ thử từ chối và thanh toán chờ. Không mở Premium khi Google chưa xác nhận. Thử các gói trên tài khoản riêng để tránh mua chồng. Kiểm tra khôi phục bằng đúng tài khoản Google Play và tài khoản Nhịp Ví ban đầu. Xóa tài khoản Nhịp Ví không hủy gia hạn Google Play.
5. Kiểm tra thu hồi, hết hạn và mất mạng. Xác nhận sổ cũ còn nguyên. Trước khi phát hành, cập nhật chính sách công khai, Data safety và hướng dẫn người đánh giá truy cập các tính năng Premium.

6. Từ bản 11, sau khi máy chủ xác nhận giao dịch mới, kiểm tra dấu tích và thông báo “Mua gói thành công!”. Chọn Tiếp tục rồi mở lại ứng dụng để đảm bảo thông báo chỉ xuất hiện một lần. Khôi phục thủ công có thông báo riêng. Hủy, chờ thanh toán hoặc xác minh thất bại không hiển thị xác nhận mua thành công.
7. Bản 13 mở Tiện ích → Nhịp Ví Premium. Kiểm tra gói tháng, năm và trọn đời. Hủy gia hạn qua Google Play và quay lại ứng dụng. Xác nhận thời hạn được giữ nguyên, sau đó kiểm tra lại gói khi hết hạn.

### Kiểm tra Premium ngoại tuyến từ bản 14

1. Cập nhật từ bản 13 khi có mạng, mở lại Nhịp Ví và kiểm tra quyền Premium. Dữ liệu cũ chưa có mốc thời gian mới nên cần xác minh trực tuyến lần đầu.
2. Dùng tài khoản thử còn hạn. Bật chế độ máy bay, đóng hẳn và mở lại ứng dụng trên Android. Khi máy đọc được bộ đếm khởi động, Premium vẫn hoạt động trong thời hạn còn lại, tối đa 24 giờ từ lần xác minh.
3. Dùng thuê bao thử đã hủy gia hạn trên máy thử. Chỉnh lùi đồng hồ, đợi quá thời hạn thực, đưa ứng dụng về nền rồi mở lại. Quyền nâng cao phải ngừng và sổ vẫn dùng được. Bật lại ngày giờ tự động.
4. Với gói còn hạn đã xác minh, khởi động lại máy khi ngoại tuyến. Kiểm tra sổ, kết nối mạng rồi chọn “Kiểm tra lại gói”. Quyền phải khôi phục mà không cần mua lại.

### Quảng cáo Native trên Android

- Bản phát triển, máy ảo, Internal Testing và Closed Testing dùng cấu hình mặc định hoặc profile production với quảng cáo mẫu. Không nhấp quảng cáo thật để kiểm tra.
- Profile play-public và bản thử riêng admob-test dùng App ID Android và hai mã vị trí thật. Phải tạo lại cấu hình native từ app.config.js trước khi build, không dùng lại thư mục Android đã tạo từ profile thử nghiệm. Tăng versionCode trước khi tải AAB mới lên. Kiểm tra APPLICATION_ID của Google Mobile Ads trong manifest và hai vị trí trong extra.androidNativeAds của cùng một bản.
- Trong AdMob → Privacy & messaging, cấu hình và xuất bản các thông báo áp dụng cho thị trường phân phối. Kiểm tra UMP trên thiết bị thử, khai báo quảng cáo và Data safety, liên kết trang Google Play khi công khai và hoàn tất bước xác minh ứng dụng AdMob.
- Riêng bản 0.3.2 (17) dùng profile admob-test. Xác nhận AdMob → Settings → Test apps đã bật Test mode đúng phiên bản 0.3.2 trước khi phân phối nội bộ. Không đưa bản này lên Production. Tài khoản miễn phí vào Cài đặt → Thử nghiệm AdMob để bật. Xác nhận nhãn Test Ad, không nhấp khi chưa xác minh chế độ thử.
- Kiểm tra cả Tổng quan và Báo cáo. Nếu lỗi UMP, kiểm tra kết nối và thông báo của đúng ứng dụng trong Privacy & messaging. Nếu thiếu quảng cáo, bấm Thử mẫu Google để kiểm tra riêng việc hiển thị, sau đó đổi tab để quay về mã Nhịp Ví. Mở Ad Inspector trong Cài đặt để xem yêu cầu của SDK trên thiết bị thử.
- Tùy chọn quảng cáo thật mặc định tắt và tách khỏi cài đặt mẫu. Nếu bật, kiểm tra Tổng quan và Báo cáo, chuyển tab, tắt quảng cáo, nâng cấp Premium, mở lại ứng dụng và thử khi mất mạng. Không hiển thị ở Tiện ích. Nút Quyền riêng tư quảng cáo xuất hiện trong Cài đặt khi UMP yêu cầu.
