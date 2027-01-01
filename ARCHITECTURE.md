# Nhịp Ví

## Phiên bản phụ thuộc gián tiếp

Hai giới hạn trong `package.json` chỉ áp dụng cho phiên bản thư viện cha hiện dùng. Nhánh `react-native-svg@15.16.0` dùng `css-select@7.0.0` để lấy các bản vá của `domutils` và `css-what`. Nhánh `@expo/fingerprint@0.22.0` dùng `minimatch@11.0.28`. Các giới hạn này vượt phạm vi phiên bản gốc do thư viện cha khai báo.

Khi nâng cấp Expo hoặc SVG, kiểm tra lại bằng `npm ci`, `npm audit` và `npm ls css-select css-what domutils minimatch`. Bỏ giới hạn nếu thư viện cha đã dùng bản vá. Kiểm tra thêm việc tạo fingerprint Android, hiển thị biểu tượng, biểu đồ và build bản phát hành. Chỉ dựa vào tệp khóa có thể bỏ sót phiên bản cũ còn trong `node_modules`.

## Khởi động và thiết lập lần đầu

`Launch` hiển thị khi tải phông chữ. Sau khi mở khóa, `Ledger` đọc SQLite và chọn `Onboarding` hoặc `Navigation`. Phiên bản SQLite 4 thêm bảng `onboarding` để ghi nhận hoàn tất trên thiết bị, độc lập với định dạng sao lưu. Khi nâng cấp, `untouched` so sánh sổ với cấu hình ban đầu để tránh yêu cầu thiết lập lại sổ đã sử dụng.

Bản nháp ở trong giao diện đến khi xác nhận. `planSetup` kiểm tra ví, ngày nhận lương và hạn mức, dùng `cycleFor` để xác định ngày bắt đầu ngân sách. `saveChanges` ghi ví, cài đặt, ngân sách và dấu hoàn tất trong cùng giao dịch SQLite. Redux chỉ cập nhật khi lưu thành công. Chọn mặc định chỉ ghi dấu hoàn tất.

## Phần đã triển khai

`src/services/reports.ts` nhóm sáu kỳ liên tiếp theo ngày nhận lương. Chọn cột cập nhật kỳ chung của ứng dụng. Báo cáo chỉ cộng các khoản thu và chi đã ghi, bỏ qua chuyển nội bộ. Kỳ hiện tại so sánh số ngày tính đến hôm nay, giới hạn theo kỳ ngắn hơn. Kỳ đã kết thúc so sánh toàn kỳ. Không so sánh kỳ tương lai.

`CycleSettingsScreen` giữ ngày đang chọn trong biểu mẫu và hủy bản nháp khi rời màn hình. `previewCycles` gọi `cycleFor` cho từng kỳ theo cùng ngày cấu hình. Khi lưu, `setDay` kiểm tra ngày 1–31 rồi đưa bộ lọc về kỳ hiện tại. Ngày giao dịch gốc được giữ nguyên.

`src/features/utilities` hiển thị kỳ hiện tại theo ngày hôm nay. Lịch và Tiện ích dùng chung `CategoryChoices` và `actions.reclassify`. Tiện ích loại chuyển nội bộ khỏi danh sách phân loại. Cờ `remindersEnabled` trong Redux điều khiển cảnh báo trên Tổng quan và màu nhắc hạn của lịch định kỳ, giữ nguyên ngày và thời gian nhắc của từng khoản.

Ứng dụng Expo sử dụng React Native và TypeScript. `App.tsx` nạp Be Vietnam Pro cục bộ, vùng an toàn và Redux Provider. `src/navigation` khai báo năm đích của Ocean Finance V2 bằng React Navigation. Màn nhập giao dịch ẩn thanh dưới.

- `src/theme` quản lý màu, kiểu chữ, khoảng cách và bo góc. `src/assets/dashboard.json` chứa SVG từ thiết kế. `src/components` chứa các thành phần dùng lại giữa các màn hình.
- `src/store` giữ dữ liệu của phiên. `src/demo` tách bộ dữ liệu minh họa khỏi trạng thái khởi tạo thông thường của bản phát hành. Khoản sắp đến hạn tách riêng khỏi giao dịch đã ghi nhận.
- `src/services/cycle.ts` tính mốc theo ngày dân sự Việt Nam. `ledger.ts` lọc kỳ, tổng hợp tiền nguyên VND và loại chuyển nội bộ khỏi thu chi. `calendar.ts` nhóm ngày theo tuần từ thứ Hai.
- `src/features/dashboard/useDashboard.ts` tính lại số tổng từ giao dịch, hạn mức và chu kỳ mỗi khi đầu vào thay đổi. Lịch tháng dùng cùng hàm tính kỳ với ngày bắt đầu bằng 1. Lọc danh sách theo ngày giữ nguyên số tổng của kỳ.
- `tests` dùng trình kiểm thử Node cho các dịch vụ thuần. Các ảnh trong `docs` là bản xem thử web 390 × 844.

### Nhập và chỉnh sửa giao dịch

`src/features/transactions` dùng chung một biểu mẫu cho thêm và sửa theo ID. Bản nháp ở trong màn hình cho đến lúc xác nhận. `src/services/transactions.ts` kiểm tra dữ liệu, tìm khoản tương tự theo ngày, số tiền, loại và ví, rồi chọn kỳ lương sau khi lưu.

Ảnh chọn bằng Expo Image Picker được sao chép vào thư mục riêng ocean-receipts khi ghi sổ trên thiết bị. Đường dẫn được cập nhật khi thư mục ứng dụng thay đổi. Chỉ dọn bản sao do ứng dụng quản lý khi không còn giao dịch hoặc lịch nào tham chiếu. Mỗi giao dịch có tối đa 3 ảnh.

### Ví

`src/services/wallets.ts` tính số dư từ giá trị ban đầu và các giao dịch đến hết ngày được chọn. Redux giữ danh sách ví theo ID trong phiên. Các trường `wallet` và `destination` tham chiếu ID, vì vậy đổi tên ví vẫn giữ lịch sử. Giao dịch cũ thiếu ví được quy về Tiền mặt. Dư nợ ban đầu của thẻ được lưu dưới dạng số nguyên âm.

Chuyển nội bộ là một bản ghi duy nhất. Khi sửa, phần kiểm tra số dư bỏ qua bản ghi cũ. Ví nguồn phải đủ tiền vào ngày chuyển. Lịch dự kiến chỉ kiểm tra số tiền khi xác nhận. Ngừng dùng ví sẽ loại ví khỏi danh sách chọn mới nhưng giữ số dư, giao dịch và lịch cũ. Tổng tài sản và tổng dư nợ tính từ số dư dương và âm của tất cả ví, độc lập với kỳ lương.

### Danh mục

`src/services/categories.ts` khởi tạo danh mục mặc định và xử lý thứ tự, tên, biểu tượng, màu và quan hệ cha con. Redux lưu danh sách có thứ tự trong phiên. ID ổn định giúp giao dịch, ngân sách và lịch định kỳ giữ liên kết khi người dùng đổi tên hoặc ẩn danh mục.

Cấu trúc có hai cấp, cha và con phải cùng loại thu hoặc chi. Trạng thái ẩn của từng mục được giữ riêng. Ẩn cha làm các con tạm biến mất khỏi danh sách chọn. Biểu đồ và báo cáo tổng hợp trực tiếp từ ID trong giao dịch, kể cả mục đã ẩn. Ngân sách theo danh mục chỉ tính khoản được gán trực tiếp cho ID đó.

### Ngân sách

`src/services/budgets.ts` lưu quy tắc theo phạm vi tổng hoặc danh mục, ngày hiệu lực, hạn mức VND và tùy chọn chuyển dư. Một lần sửa thay thế quy tắc cùng phạm vi trong kỳ được chọn. Mức 0 tắt ngân sách. Quy tắc được nhóm lại theo ngày bắt đầu kỳ do người dùng chọn.

Số dư chuyển tiếp tính từ giao dịch chi thực tế theo từng kỳ. Mỗi phạm vi có số dư riêng. Phần âm không chuyển kỳ. Khi tắt ngân sách, phần dư không cộng vào kỳ bị tắt. Sửa một khoản chi cũ sẽ cập nhật dự tính những kỳ sau. Tổng quan và màn hình ngân sách dùng chung kết quả này. Không lưu số dư tính sẵn trong Redux.

### Giao dịch định kỳ

`src/services/recurring.ts` quản lý ngày đến hạn, ngày gốc, trạng thái tạm dừng và số ngày nhắc trước. Lịch tháng và năm giữ ngày gốc qua tháng ngắn. Lịch tùy chỉnh lặp theo số ngày. `src/features/recurring` hiển thị các lịch đang hoạt động, lịch tạm dừng và lịch sử. Màn hình này mở từ Tổng quan hoặc Tiện ích và dùng lại biểu mẫu giao dịch.

Redux lưu riêng `schedules` và `entries`. Khi xác nhận, reducer kiểm tra ID lịch và hạn, thêm một giao dịch theo ngày thực tế và chuyển hạn trong cùng một lần cập nhật. Khoản đã ghi nhận giữ `recurringId` và `dueDate`. Sửa hoặc xóa lịch không thay đổi lịch sử. Lời nhắc trong phiên và thông báo cục bộ dùng chung ngày Việt Nam.

## Sao lưu và CSV

`src/services/backup.ts` tạo JSON có phiên bản với ảnh nhúng dạng data URI, kiểm tra cấu trúc, ngày, số tiền, ID và tham chiếu trước khi hiển thị bước xác nhận. Không nhập đường dẫn tệp hoặc URL ảnh từ bản sao lưu. Đây là kiểm tra định dạng và tính nhất quán, chưa xác thực nguồn gốc tệp.

Sau khi xác nhận, `actions.restore` thay dữ liệu và đặt lại độ lệch kỳ. Trên mobile, ảnh mới được ghi trước khi cập nhật các bảng trong một giao dịch SQLite. Khi ghi lỗi, giữ sổ trước đó và dọn bản sao chưa dùng. Chỉ sau khi ghi thành công mới cập nhật Redux. Chế độ minh họa và web thay dữ liệu trong bộ nhớ.

`src/database/files.native.ts` sử dụng trình chọn thư mục và tệp của Expo FileSystem. Web sử dụng bộ chọn tệp và tải xuống của trình duyệt. CSV dùng UTF-8 BOM, xuống dòng CRLF, xử lý dấu nháy và thêm dấu nháy đơn trước trường văn bản có thể bị bảng tính hiểu là công thức.

## Tìm kiếm

Màn hình Search mở từ Lịch, dùng FlatList và giữ các điều kiện riêng trong bộ nhớ. Dịch vụ trong `src/services/search.ts` chuẩn hóa dấu và chữ đ, tìm các từ theo bất kỳ thứ tự nào trên tên, loại, danh mục và ví. Danh mục cha bao gồm các con. Bộ lọc vẫn truy vấn được danh mục ẩn và ví ngừng hoạt động. Chuyển tiền khớp cả hai ví và được loại khỏi tổng thu chi.

Khoảng ngày dùng mốc đầu bao gồm và mốc cuối loại trừ. Ngày kết thúc do người dùng chọn được cộng một ngày trước khi lọc. Tuần bắt đầu thứ Hai. Khoảng lương dùng chung cycleFor. Giới hạn số tiền tính cả hai đầu, mức tối đa để trống tương ứng không giới hạn.

## Kho dữ liệu cục bộ

Trên Android và iOS, `src/database/local.native.ts` mở ocean-finance.db khi tắt minh họa. Bản web và dữ liệu mẫu chỉ dùng bộ nhớ. Giao diện chờ đọc sổ thành công trước khi cho nhập liệu. Lỗi khởi tạo cho phép thử lại, không tự đặt lại sổ.

`src/database/repository.ts` quản lý phiên bản lược đồ bằng PRAGMA user_version. SQLite tạo cột số nguyên cho tiền VND và lập chỉ mục ngày giao dịch. Ngày chu kỳ nằm trong settings. Ảnh được tham chiếu từ giao dịch hoặc lịch. Số dư, biểu đồ và kỳ tài chính được tính từ dữ liệu nguồn.

Giao dịch được đọc theo `rowid DESC`. Khi lưu, `updateEntries` bỏ qua phần cuối danh sách còn giữ nguyên tham chiếu và cập nhật tại chỗ nếu các mã còn cùng thứ tự. Nếu bản sao lưu thay đổi thứ tự, phần đầu bị thay đổi được ghi lại theo chiều ngược trong cùng giao dịch SQLite. Mã trùng khiến toàn bộ thao tác được hoàn tác.

`applyChange` tính thay đổi bằng reducer, ghi các hàng thay đổi trong cùng một giao dịch SQLite rồi mới công bố kết quả cho Redux. Không lưu ngày hiện tại hoặc bộ lọc. Khi ghi lỗi, giao diện giữ dữ liệu cũ và báo lỗi. Bản đầu đọc toàn bộ sổ khi khởi động và ghi đồng bộ. Cần đo hiệu năng với sổ lớn.

Các phần dưới đây mô tả kiến trúc đích và các tính năng còn lại.

## Thiết kế và tương tác

Nền tảng màu, khoảng cách, bo góc và kiểu chữ được dùng chung giữa các thành phần. Các màn hình dùng instance với Auto Layout. Khung cơ sở 390 × 844, vùng nội dung cuộn độc lập với thanh điều hướng. Khung rộng cần kiểm tra lại chiều dài dòng, kích thước vùng chạm và bố cục khi gập.

| Ảnh | Quan sát và quyết định thiết kế |
| --- | --- |
| 1 | Đầu trang chuyển sắc, bốn lối tắt, thu chi và biểu đồ. Ưu tiên kỳ lương cùng ngày đầu và cuối. Đưa nhãn ra khỏi các lát nhỏ. |
| 2 | Giữ dải ngân sách cuộn ngang, vòng tiến độ và trạng thái bằng chữ. Bỏ phần quảng bá dịch vụ ngoài phạm vi quản lý cá nhân. |
| 3 | Lịch thu gọn để dành chỗ cho giao dịch theo ngày. Nhãn danh mục có thể đổi ngay trong danh sách. |
| 4 | Lịch mở rộng có bảy cột, tiền rút gọn, ngày hiện tại và cảnh báo. Khi kỳ qua tháng cần ghi rõ mốc đổi tháng. |
| 5 | Nhập chi có số tiền lớn, nhãn nổi, danh mục gần đây và nút lưu cố định. |
| 6 | Nhập thu giữ vị trí các trường và đổi danh mục. Chuyển tiền nội bộ cần ví đích riêng. |
| 7 | Nêu giới hạn ba ảnh cùng ví dụ hợp lệ. Luôn để người dùng kiểm tra dữ liệu trích xuất trước khi lưu. |
| 8 | Trạng thái chưa có khoản định kỳ cần giải thích ngắn và nút tạo. Tách khoản dự kiến khỏi khoản đã ghi nhận. |
| 9 | Lưới tiện ích bốn cột dùng biểu tượng xanh ngọc và nhãn ngắn. Ưu tiên các chức năng cá nhân. |

## Ranh giới dữ liệu dự kiến

- React Native và TypeScript hiển thị giao diện tiếng Việt. React Navigation quản lý năm vị trí điều hướng, mở nhập giao dịch toàn màn hình. Các tính năng dùng chung thành phần và token giao diện.
- Redux Toolkit giữ trạng thái giao diện, bộ lọc và dữ liệu truy vấn có thể tính lại. Sau khi ghi thành công, tải lại các truy vấn liên quan từ SQLite.
- SQLite là nguồn dữ liệu chính. Lớp repository quản lý truy vấn, ghi nguyên tử và migrations cho wallets, categories, transactions, budgets, recurring_transactions, financial_cycles, saving_goals, attachments và settings.
- Lưu tiền bằng số nguyên VND. Tính số dư từ số dư ban đầu và các giao dịch. Chuyển nội bộ giảm ví nguồn, tăng ví đích và không ảnh hưởng tới thu chi hay ngân sách. Lưu trữ danh mục đã sử dụng để bảo toàn lịch sử.
- Các dịch vụ nghiệp vụ dùng chung xử lý kỳ lương, tổng hợp, ngân sách và lịch định kỳ. Chỉ khoản thực tế tham gia thống kê. Lớp truy cập dữ liệu cho phép bổ sung đồng bộ Spring Boot sau này. Không gửi dữ liệu tài chính hay ảnh đến dịch vụ bên ngoài khi chưa được phép.

## Chu kỳ tài chính

Ngày bắt đầu nhận giá trị từ 1 đến 31, mặc định 25. Tính mốc từng tháng theo lịch Asia/Ho_Chi_Minh bằng ngày nhỏ hơn giữa ngày cấu hình và ngày cuối tháng. Mỗi mốc được tính độc lập từ cấu hình. Truy vấn bao gồm mốc đầu và loại trừ mốc đầu kỳ tiếp theo. Ngày hiển thị cuối là ngày trước mốc kế tiếp. Kỳ bắt đầu ngày 1 trùng tháng dương lịch. Kỳ mặc định tháng 12/2026 chạy từ 25/11 đến hết 24/12, ngày 25/12 mở kỳ tháng 01/2027.

Tổng quan, Lịch, ngân sách, báo cáo, danh mục, lọc và so sánh dùng cùng khoảng ngày. Đổi cấu hình chỉ thay đổi cách nhóm, giữ nguyên ngày giao dịch. So sánh cùng số ngày đã qua, giới hạn theo độ dài kỳ trước. Các khoảng nhanh khác gồm hôm nay, tuần này, tháng dương lịch, năm nay và khoảng tùy chọn.

Ngân sách được tính lại theo kỳ, cộng dư khi bật chuyển tiếp. Hiển thị cảnh báo các mốc 80%, 90% và 100%. Tránh chia cho 0 khi hạn mức hoặc số ngày còn lại bằng 0. Kiểm thử giao dịch sát nửa đêm, tháng 2, các ngày 29–31, năm nhuận và giao năm.

## Mục tiêu tiết kiệm

SQLite phiên bản 2 thêm bảng saving_goals trong một giao dịch. Mỗi hàng chứa mục tiêu và lịch sử góp tiền. Khi sửa một khoản, ứng dụng ghi lại hàng của mục tiêu đó. Bản sao lưu JSON phiên bản 2 chứa cả lịch sử. Khi khôi phục phiên bản 1, danh sách mục tiêu được đặt rỗng trước bước xác nhận thay sổ.

Dịch vụ src/services/savings.ts tính số kỳ từ kỳ hiện tại đến kỳ chứa hạn mục tiêu, bao gồm cả hai đầu. Mức góp đề xuất bằng phần thiếu chia số kỳ, làm tròn lên đến đồng. Khi hoàn thành hoặc quá hạn, ứng dụng dừng đề xuất. Đổi ngày nhận lương chỉ tính lại đề xuất. Khoản góp ghi nhận số tiền đã dành riêng, không tạo giao dịch ví.

## Thông báo thiết bị

- src/services/notifications.ts lập kế hoạch từ lịch, các quy tắc ngân sách và giao dịch đã lưu. Hàm advance chiếu các lần lặp trong tương lai mà không sửa ngày đến hạn trong sổ. Hàm budgetFor dùng hạn mức đã tính chuyển dư. Các lần kiểm tra cùng kỳ giữ lại mốc cao nhất từng báo cho từng ngân sách.
- src/services/deviceAlerts.native.ts theo dõi Redux sau khi ghi sổ, khi đổi ngày và khi quay lại ứng dụng. Các lần đồng bộ chạy tuần tự. Chỉ các mã do ứng dụng đặt với tiền tố ocean-v1- mới được hủy. Bộ nhớ SQLite riêng trên máy lưu sự đồng ý, các ngày đã đặt và mốc đã báo. Quyền của hệ điều hành được kiểm tra lại khi người dùng mở lại ứng dụng.
- Bản Android độc lập tạo kênh riêng. Expo Go dùng kênh mặc định. Chỉ dùng thông báo cục bộ, không yêu cầu mã thông báo đẩy. Khi người dùng mở thông báo, điều hướng đến lịch định kỳ hoặc ngân sách của kỳ hiện tại. Web dùng bộ điều hợp không đặt lịch.

## Dựng Android trên Windows

Plugin cục bộ plugins/withWindowsCmake.js giới hạn độ dài đường dẫn tệp đối tượng C++ và đặt thư mục biên dịch trong .expo/cxx. Expo thêm cấu hình này khi tạo dự án Android trên Windows. Mục đích là tránh lỗi Ninja khi đường dẫn đến thư viện React Native vượt 260 ký tự. Các hệ điều hành khác không áp dụng thay đổi này.

## Khóa ứng dụng

SecurityProvider chỉ bật cho sổ cá nhân trên thiết bị. Khi mở ứng dụng, Guard đọc cấu hình khóa trước khi dựng Ledger và mở SQLite. Lỗi đọc hoặc cấu hình hỏng dẫn đến màn hình thử lại. Khi ứng dụng vào nền, Guard ẩn giao diện sổ khỏi hiển thị và trợ năng. Sheet và màn hình xem ảnh cùng đọc LockContext để ẩn cửa sổ riêng. Cây điều hướng đã mở vẫn được giữ để bảo toàn bản nháp trong phiên.

Mỗi lần khóa làm mất hiệu lực kết quả mở khóa đang chờ. Màn hình tạo hoặc đổi PIN cũng được đặt lại. Dịch vụ credentials.native.ts dùng Expo Crypto tạo salt ngẫu nhiên và giá trị kiểm tra SHA-256. SecureStore lưu cả hai cùng số lần sai, hạn chờ và cờ sinh trắc học trên thiết bị. Không thêm các trường này vào Redux, SQLite của sổ hoặc bản sao JSON. Lớp bảo vệ này phụ thuộc vào kho bí mật hệ điều hành. Hàm băm nhanh không bảo vệ PIN ngắn nếu bản ghi đã bị trích xuất dưới dạng rõ.

LocalAuthentication yêu cầu sinh trắc học mạnh và tắt phương thức thay thế bằng mật mã hệ thống. Android dùng cờ bảo vệ cửa sổ khi khóa PIN được bật. iOS làm mờ giao diện trong trình chuyển ứng dụng. Cấu hình Android tắt sao lưu tự động của hệ điều hành. Dữ liệu sổ vẫn có thể xuất thủ công.

## Cài đặt ứng dụng

SettingsScreen và UtilitiesScreen dùng chung ReminderControl, DataControls và SecurityControl. Các thay đổi dùng cùng bộ xử lý Redux và giao dịch SQLite. Màn hình cài đặt mở từ biểu tượng bánh răng trên Tổng quan hoặc nút Cài đặt trong Tiện ích. Bộ chọn kỳ trên Tổng quan vẫn dẫn thẳng đến ngày nhận lương.

SQLite phiên bản 3 thêm cột default_wallet vào bảng settings. Chuỗi rỗng là chế độ tự động. Hàm sourceWallet chọn ví người dùng chỉ định, sau đó đến ví mặc định và cuối cùng là ví tự động. Chỉ các ví hoạt động được xét. Khi ngừng ví mặc định, lựa chọn được xóa trong cùng lần ghi. Không thay đổi lịch sử hoặc mẫu định kỳ.

Tệp JSON phiên bản 3 chứa defaultWalletId. Các bản 1 và 2 dùng chế độ tự động sau khi khôi phục. Bản 3 có ID ví mặc định không tồn tại hoặc đã ngừng sử dụng bị từ chối trước bước xác nhận.

## Giao diện theo thiết bị

ThemeProvider đọc khóa ocean.theme từ expo-sqlite/kv-store trên Android và iOS hoặc localStorage trên web trước khi mở sổ. Lựa chọn này độc lập với bản sao lưu sổ. Nếu lưu thất bại, giao diện vẫn đổi trong phiên và màn hình Cài đặt hiển thị cảnh báo.

Theo hệ thống là mặc định. useColorScheme cập nhật giao diện khi thiết bị đổi chế độ. paletteFor ưu tiên lựa chọn Sáng hoặc Tối của người dùng. useColors cung cấp cùng một bảng màu cho điều hướng, thanh trạng thái, các màn hình và hộp thoại. Màu nhận diện danh mục và ví trong dữ liệu được giữ nguyên.

## Đọc hóa đơn trên thiết bị

Expo tự liên kết modules/ocean-ocr. Android dùng [ML Kit Latin đóng gói cùng ứng dụng](https://developers.google.com/ml-kit/vision/text-recognition/v2/android). iOS dùng Vision. PhotoSuggestions gọi OceanOcr.read lần lượt với URI từ bộ chọn ảnh. Không gửi tệp hoặc văn bản cho API bên ngoài. Nếu thiếu mô-đun, giao diện cho phép dán văn bản.

src/services/ocr.ts xử lý văn bản, ưu tiên tổng tiền và các dòng có dấu, kiểm tra ngày, đối chiếu từ khóa với danh mục đang hiển thị. Chỉ lấy tối đa 12 gợi ý mỗi ảnh. Không tự suy ra ví hoặc chuyển tiền nội bộ. Chọn một gợi ý chỉ cập nhật bản nháp. AddScreen giữ bước xác nhận kể cả khi đổi sang tab thủ công. Văn bản OCR không được ghi vào sổ. Ảnh đính kèm vẫn theo cơ chế lưu và sao lưu hiện có.

## Phản hồi khi thao tác

MotionProvider theo dõi tùy chọn giảm chuyển động của thiết bị. useTween điều khiển thời lượng và đường cong chuyển động của biểu đồ, thanh tiến độ, lịch và SegmentedControl. Animated dùng native driver cho độ mờ và phép biến đổi trên điện thoại. Thay đổi chiều cao hoặc chiều rộng dùng JavaScript. Không cài thêm thư viện.

Sheet nhận thao tác kéo ở phần đầu để giữ cuộn nội dung bên dưới. Đóng chi tiết có thể quay lại danh sách trong cùng bảng. SwipeTransaction phân biệt vuốt ngang và cuộn dọc. Vuốt chỉ mở hai nút thao tác, xóa vẫn phải xác nhận.

## Nhận diện ứng dụng

Biểu tượng Nhịp Ví dùng mẫu A2 chữ NV tại `src/assets/app-icon.png`. Giữ nguyên slug Expo, tên cơ sở dữ liệu, khóa lưu trữ và trường format của bản sao lưu để tương thích với sổ cũ. Tệp xuất mới có tiền tố NhipVi-.

## Premium trên Android

PurchaseSheet lấy giá từ Play qua modules/play-billing. services/billing.ts kiểm tra quyền hiện tại và giao dịch đã sở hữu trước khi mở hộp thoại thanh toán. services/playStore.android.ts xử lý giao dịch khi mua, khôi phục hoặc quay lại ứng dụng. Web và iOS dùng playStore.ts và chỉ hiển thị quyền lợi.

Ứng dụng gửi product và token tới POST /v1/me/play kèm Google ID token. Backend riêng nhipVi_BE liên kết Google subject với obfuscatedAccountId, xác minh sản phẩm qua Google Play Developer API và ghi nhận vào nv_play_purchase. Quyền hiệu lực lấy hạn xa nhất trong các giao dịch đã xác nhận và quyền thủ công nv_premium. Tài khoản lưu tạm trên thiết bị dùng được tối đa 24 giờ, giới hạn theo hạn gói. Android đo khoảng thời gian từ lần xác minh bằng elapsedRealtime và kiểm tra BOOT_COUNT khi đọc lại. Nếu thiếu bộ đếm, chỉ tin cậy trong cùng tiến trình. Môi trường thiếu mô-đun Android chỉ dùng thời gian đơn điệu trong phiên JavaScript. Sau khi đổi phiên tương ứng hoặc nâng cấp từ bộ nhớ đệm cũ, cần xác minh lại qua mạng. Dữ liệu sổ SQLite không đi qua luồng thanh toán.

Từ 0.3.1, Android dùng Play Integrity tiêu chuẩn khi backend cung cấp integrityProject. Mỗi lần gửi biên nhận tạo bằng chứng gắn với mã liên kết tài khoản, sản phẩm và giao dịch. Backend quyết định chế độ kiểm tra. RTDN dùng Pub/Sub có xác thực OIDC riêng để truy vấn lại giao dịch đã biết qua Google Play. Cấu hình ở README của nhipVi_BE.
