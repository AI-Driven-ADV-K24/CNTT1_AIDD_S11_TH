# Thực hành Session 11 — TDD với Agent (`demo-dat-phong`)

Bài thực hành áp dụng trọn vẹn 5 chủ đề của buổi học Session 11 dựa trên `Session11_Demo_Starter_Kit`:

1. **Nhóm 1 — TDD là gì? Test là cảm biến, Spec-2-Test**: Chốt đặc tả nghiệp vụ tường minh tại `SPEC.md`, sau đó chuyển trực tiếp từng mã đặc tả (`S1.1` → `S3.6`) thành test hộp đen qua HTTP API.
2. **Nhóm 2 — Red, Green, Refactor**:
   - **Red**: Chạy `npm test` trên starter-kit trước khi viết code mới → **8 pass / 9 fail** (mỗi test fail phản ánh đúng quy tắc còn thiếu, đồng thời phát hiện lỗi `JSON.parse` làm treo kết nối HTTP).
   - **Green**: Triển khai mã nguồn đủ để pass toàn bộ **17/17 test** mà không chỉnh sửa kỳ vọng trong test.
   - **Refactor**: Tách logic thời gian (`src/time.js`), nghiệp vụ đặt/hủy phòng (`src/booking-service.js`) và lớp HTTP adapter (`src/app.js`), chạy lại `npm test` xác nhận giữ nguyên **17/17 pass**.
3. **Nhóm 3 — Lỗi test của Agent (Checklist kiểm soát)**:
   - Không phụ thuộc đồng hồ thật (`new Date()`) → dùng đồng hồ tiêm `now` và `app.setNow(...)` để dịch chuyển thời gian xác định.
   - Không assertion rỗng → mỗi test kiểm tra cả HTTP status, nội dung phản hồi (`error` hoặc `status`/`id`) và trạng thái lưu trữ qua `GET /bookings`.
   - Không bỏ sót biên → kiểm thử đủ mốc `start === end`, `start === now` vs `now - 1 phút`, ngày không nhuận `2030-02-29`, mốc hủy đúng `120 phút` vs `119 phút`, và vắt qua nửa đêm (`23:00`/`23:01` → `01:00` hôm sau).
   - Không sửa test để ép xanh (khóa `tests/booking.test.js` trước pha Green).
   - Dọn kết nối sạch trong `tests/helper.js` (`closeAllConnections()` + timeout) để lỗi máy chủ ở pha Red không làm treo trình chạy test.
4. **Nhóm 4 — Thực thi theo lô (Batch Execution)**: Chia đặc tả và triển khai theo 3 lô độc lập:
   - **Lô 1**: Validation dữ liệu, `start < end`, không đặt lịch quá khứ theo `now` → chạy test xác nhận tăng từ 8/17 lên **13/17 pass**.
   - **Lô 2**: Xung đột lịch, đa phòng, khác ngày và đặt lại khung giờ sau khi hủy.
   - **Lô 3**: Quy tắc hủy phòng trước tối thiểu 2 giờ (120 phút) theo `now`, chặn hủy trùng và lịch đã bắt đầu → đạt **17/17 pass**.
5. **Nhóm 5 — Demo TDD với Agent**: Thực thi khép kín từ đặc tả → bộ test cảm biến → triển khai theo lô → tái cấu trúc an toàn với bộ test hồi quy tự động.

## Cấu trúc dự án

```text
├── SPEC.md                          # Đặc tả nghiệp vụ chuẩn (S1.1 – S3.6)
├── EVIDENCE.md                      # Báo cáo bằng chứng TDD đầy đủ cho 5 nhóm (ma trận truy vết, coverage, chống lỗi Agent)
├── evidence/
│   ├── 01-baseline.log              # Log gốc starter-kit (2/2 pass)
│   ├── 02-red.log                   # Log pha Red (8/17 pass, 9 fail)
│   ├── 03-green-batch1.log          # Log sau Lô 1 (13/17 pass, 4 fail)
│   ├── 04-green-full.log            # Log đủ 3 lô Green (17/17 pass)
│   └── 05-refactor-coverage.log     # Log sau Refactor + báo cáo coverage (99.58% line)
├── src/
│   ├── app.js                       # Lớp HTTP adapter (createApp)
│   ├── booking-service.js           # Quy tắc nghiệp vụ đặt & hủy phòng
│   └── time.js                      # Kiểm tra ngày/giờ dương lịch và tính chênh lệch phút (UTC)
└── tests/
    ├── helper.js                    # Khởi tạo server cô lập + đồng hồ giả lập setNow()
    └── booking.test.js              # 17 test (2 test gốc + 15 test từ SPEC.md)
```

## Chạy kiểm thử & xem bằng chứng

```bash
npm test
node --test --experimental-test-coverage
```

Xem chi tiết bằng chứng từng giai đoạn tại [`EVIDENCE.md`](EVIDENCE.md).

