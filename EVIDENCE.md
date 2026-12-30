# Bằng chứng thực hành (Evidence) — Session 11: TDD với Agent

Tài liệu này lưu trữ toàn bộ bằng chứng kiểm chứng định lượng (log TAP nguyên bản, ma trận truy vết Spec ↔ Test ↔ Code, lỗi thực tế phát hiện bởi cảm biến test, độ phủ mã nguồn và tiến trình thực thi theo lô) cho dự án `demo-dat-phong`.

## Môi trường thực thi

- **Runtime**: Node.js `v22.20.0`, npm `10.9.3` (không phụ thuộc thư viện ngoài — 0 dependencies)
- **Starter-kit gốc (`upstream`)**: `Session11_Demo_Starter_Kit` (commit `ceecc50` — *"Dự án mẫu"*)
- **Kho lưu trữ nộp bài (`origin`)**: `https://github.com/AI-Driven-ADV-K24/CNTT1_AIDD_S11_TH.git`
- **Lệnh chạy kiểm thử**: `npm test` (`node --test`) và `node --test --experimental-test-coverage`

---

## 1. Bảng tổng hợp tiến trình kiểm chứng (Baseline → Red → Batch Green → Refactor)

| Giai đoạn | Chủ đề áp dụng | Lệnh chạy | Exit code | Kết quả | Thời lượng | Log nguyên bản |
|---|---|---|---|---|---|---|
| **0. Baseline** | Khởi tạo starter-kit | `npm test` | `0` | **2 pass / 0 fail** | `160.2ms` | [`evidence/01-baseline.log`](evidence/01-baseline.log) |
| **1. Red (Spec-2-Test)** | Nhóm 1, 2, 3 | `npm test` | `1` | **8 pass / 9 fail** | `234.0ms` | [`evidence/02-red.log`](evidence/02-red.log) |
| **2. Green — Sau Lô 1** | Nhóm 2, 4 | `npm test` | `1` | **13 pass / 4 fail** *(Lô 1: 6/6 pass)* | `262.2ms` | [`evidence/03-green-batch1.log`](evidence/03-green-batch1.log) |
| **3. Green — Đủ 3 Lô** | Nhóm 2, 4 | `npm test` | `0` | **17 pass / 0 fail** | `260.5ms` | [`evidence/04-green-full.log`](evidence/04-green-full.log) |
| **4. Refactor + Coverage** | Nhóm 2, 5 | `node --test --experimental-test-coverage` | `0` | **17 pass / 0 fail** (`99.58%` line) | `505.4ms` | [`evidence/05-refactor-coverage.log`](evidence/05-refactor-coverage.log) |

---

## 2. Bằng chứng Nhóm 1 — TDD là gì? Test là cảm biến & Spec-2-Test

Mọi test trong `tests/booking.test.js` được dẫn xuất trực tiếp từ đặc tả hành vi trong `SPEC.md` (kiểm thử hộp đen qua HTTP API). Bảng dưới đây chứng minh tính truy vết 1-1 từ đặc tả → cảm biến test → kết quả từng pha → mã nguồn sau Refactor:

| Mã Spec | Quy tắc trong `SPEC.md` | Test case trong `tests/booking.test.js` | Pha Red | Sau Lô 1 | Sau Lô 3 & Refactor | Nơi cài đặt sau Refactor |
|---|---|---|---|---|---|---|
| **S1.1a** | JSON lỗi cú pháp → `400`, server không sập | `S1.1: từ chối JSON lỗi cú pháp và không làm sập máy chủ` (`L23`) | **FAIL** (`SyntaxError` `unhandledRejection`) | **PASS** | **PASS** | `src/app.js` (`readJsonBody` + `try/catch`) |
| **S1.1b** | Thiếu trường bắt buộc / phòng rỗng → `400` | `S1.1: từ chối khi thiếu trường bắt buộc hoặc tên phòng rỗng` (`L36`) | **FAIL** (`201 !== 400`) | **PASS** | **PASS** | `src/booking-service.js` (`validateBookingPayload`) |
| **S1.1c** | Ngày/giờ không tồn tại (`2030-02-29`, `25:00`...) → `400` | `S1.1: từ chối ngày hoặc giờ sai định dạng / không tồn tại trong lịch` (`L55`) | **FAIL** (`201 !== 400`) | **PASS** | **PASS** | `src/time.js` (`isValidDate`, `isValidTime`) |
| **S1.2** | `start >= end` → `400` | `S1.2: từ chối khi giờ bắt đầu bằng hoặc sau giờ kết thúc` (`L75`) | **FAIL** (`201 !== 400`) | **PASS** | **PASS** | `src/booking-service.js` (`validateBookingPayload`) |
| **S1.3** | Đặt lịch quá khứ (`start < now`) → `400` | `S1.3: từ chối đặt lịch trong quá khứ so với đồng hồ now` (`L88`) | **FAIL** (`201 !== 400`) | **PASS** | **PASS** | `src/booking-service.js` + `src/time.js` (`diffMinutes`) |
| **S1.4** | Biên đặt đúng thời điểm `now` → `201` | `S1.4: cho phép đặt lịch bắt đầu đúng thời điểm hiện tại now` (`L102`) | PASS *(baseline)* | **PASS** | **PASS** | `src/booking-service.js` (`diffMinutes < 0`) |
| **S2.1** | Chặn chồng giờ cùng phòng → `409` *(starter-kit)* | `đặt chồng giờ cùng phòng bị từ chối, lịch cũ còn nguyên` (`L7`) | PASS *(baseline)* | **PASS** | **PASS** | `src/booking-service.js` (`hasOverlap`) |
| **S2.2** | Hai lịch liền kề → `201` *(starter-kit)* | `hai lịch liền kề được nhận` (`L14`) | PASS *(baseline)* | **PASS** | **PASS** | `src/booking-service.js` (`hasOverlap`) |
| **S2.3** | Khác phòng cùng khung giờ → `201` | `S2.3: cho phép đặt cùng khung giờ ở hai phòng khác nhau` (`L112`) | PASS *(baseline)* | **PASS** | **PASS** | `src/booking-service.js` (`hasOverlap`) |
| **S2.4** | Cùng phòng khác ngày → `201` | `S2.4: cho phép đặt cùng phòng, cùng khung giờ ở hai ngày khác nhau` (`L122`) | PASS *(baseline)* | **PASS** | **PASS** | `src/booking-service.js` (`hasOverlap`) |
| **S2.5** | Đặt lại khung giờ sau khi lịch cũ đã hủy → `201` | `S2.5: cho phép đặt lại khung giờ sau khi lịch cũ đã hủy` (`L132`) | PASS *(baseline)* | **PASS** | **PASS** | `src/booking-service.js` (`BOOKING_STATUS.BOOKED`) |
| **S3.1** | Hủy `id` không tồn tại → `404` | `S3.1: trả về 404 khi hủy lịch không tồn tại` (`L154`) | PASS *(baseline)* | **PASS** | **PASS** | `src/booking-service.js` (`cancel`) |
| **S3.2** | Hủy lại lịch đã hủy → `409` | `S3.2: từ chối hủy lại lịch đã ở trạng thái Đã hủy` (`L161`) | **FAIL** (`200 !== 409`) | FAIL | **PASS** | `src/booking-service.js` (`cancel`) |
| **S3.3** | Hủy lịch đã bắt đầu / đã kết thúc → `409` | `S3.3: từ chối hủy lịch đã bắt đầu hoặc đã kết thúc` (`L172`) | **FAIL** (`200 !== 409`) | FAIL | **PASS** | `src/booking-service.js` (`leadMinutes <= 0`) |
| **S3.4** | Hủy khi còn `119 phút` (< 2 giờ) → `409` | `S3.4: từ chối hủy khi còn dưới 2 giờ trước giờ bắt đầu` (`L192`) | **FAIL** (`200 !== 409`) | FAIL | **PASS** | `src/booking-service.js` (`leadMinutes < 120`) |
| **S3.5** | Biên hủy khi còn đúng `120 phút` → `200` | `S3.5: cho phép hủy khi còn đúng 2 giờ trước giờ bắt đầu` (`L204`) | PASS *(baseline)* | **PASS** | **PASS** | `src/booking-service.js` (`MIN_CANCEL_LEAD_MINUTES = 120`) |
| **S3.6** | Biên `120 phút` vs `119 phút` vắt qua nửa đêm (`23:00`/`23:01` → `01:00`) | `S3.6: tính đúng mốc 2 giờ khi vắt qua nửa đêm (qua ngày)` (`L216`) | **FAIL** (`200 !== 409`) | FAIL | **PASS** | `src/time.js` (`Date.UTC` tính chênh lệch phút) |

---

## 3. Bằng chứng Nhóm 2 — Chu trình Red → Green → Refactor

### 3.1 Pha Red phát hiện lỗi thật trong starter-kit
Trích từ [`evidence/02-red.log`](evidence/02-red.log):

```text
not ok 1 - S1.1: từ chối JSON lỗi cú pháp và không làm sập máy chủ
  failureType: 'unhandledRejection'
  error: "Expected property name or '}' in JSON at position 1 (line 1 column 2)"
  name: 'SyntaxError'
  stack: |-
    JSON.parse (<anonymous>)
    Server.<anonymous> (file:///D:/AIDriven/S11-TH/src/app.js:20:47)
```

Bộ test đóng vai trò cảm biến chỉ rõ dòng `src/app.js:20` thiếu xử lý lỗi parse JSON và 8 quy tắc nghiệp vụ còn thiếu (`actual: 201, expected: 400` ở Lô 1; `actual: 200, expected: 409` ở Lô 3).

### 3.2 Pha Green (khóa bộ test)
Triển khai đủ mã nguồn trong `src/app.js` theo 2 bước lô (Lô 1 rồi Lô 3) cho đến khi `npm test` đạt **17/17 pass** ([`evidence/04-green-full.log`](evidence/04-green-full.log)) mà **không sửa bất kỳ assertion nào** trong `tests/booking.test.js`.

### 3.3 Pha Refactor (tách module, giữ nguyên hành vi)
- **Trước Refactor**: Toàn bộ routing HTTP, parse JSON, kiểm tra ngày/giờ dương lịch và quy tắc nghiệp vụ nằm chung trong 1 file `src/app.js` (~115 dòng).
- **Sau Refactor**:
  - `src/time.js` (40 dòng): hàm thuần `isValidDate`, `isValidTime`, `toEpochMinutes`, `diffMinutes` dùng `Date.UTC` (không lệ thuộc múi giờ/DST).
  - `src/booking-service.js` (96 dòng): `createBookingService({ now })`, hằng số `BOOKING_STATUS` và `MIN_CANCEL_LEAD_MINUTES = 120`, toàn bộ quy tắc đặt và hủy phòng độc lập với HTTP.
  - `src/app.js` (45 dòng): lớp HTTP adapter mỏng giữ nguyên chữ ký `export function createApp({ now })`.
- **Kiểm chứng hồi quy**: chạy lại kiểm thử sau Refactor → **17/17 pass**, không thay đổi 1 dòng nào của `tests/booking.test.js`.

---

## 4. Bằng chứng Nhóm 3 — Nhận diện và phòng tránh lỗi test của Agent

### 4.1 Sự cố thực tế ghi nhận ở test harness khi chạy pha Red
Trong lần chạy pha Red đầu tiên (trước khi gia cố `tests/helper.js`), khi test `S1.1` gửi JSON lỗi `{khong-phai-json`, `src/app.js` ném `unhandledRejection` mà không gọi `res.end()`. Vì `tests/helper.js` ban đầu chỉ gọi `t.after(() => server.close())` mà không đóng các kết nối keep-alive và không đặt timeout cho `fetch()`, tiến trình `node --test` bị **treo quá 10 giây** không thể thoát.

- **Bằng chứng khắc phục** trong `tests/helper.js`:
  - Bổ sung `server.closeAllConnections?.()` trong hook `t.after(...)`.
  - Bổ sung `signal: AbortSignal.timeout(2000)` cho mọi lời gọi `fetch()`.
- **Kết quả sau khắc phục**: pha Red chạy xong sạch và kết thúc ngay sau **234ms** ([`evidence/02-red.log`](evidence/02-red.log)).

### 4.2 Bảng đối chiếu 6 lỗi test kinh điển của Agent

| # | Anti-pattern (Lỗi test của Agent) | Ví dụ lỗi nếu viết ẩu | Bằng chứng tránh lỗi trong repo này |
|---|---|---|---|
| 1 | **Phụ thuộc đồng hồ thật (`new Date()`)** | Gọi `new Date()` khiến test đặt lịch/hủy lịch hôm nay xanh, ngày mai đỏ (flaky) | `tests/helper.js` tiêm đồng hồ giả `now` cố định (`2030-01-15T10:00`) và dịch chuyển thời gian có kiểm soát qua `app.setNow(...)` (vd. `S3.3`–`S3.6`). |
| 2 | **Assertion rỗng / thiếu kiểm tra side-effect** | Chỉ check `res.status !== 200`, không kiểm tra dữ liệu lưu trữ có bị hỏng hay không | Mọi test lỗi đều kiểm tra chính xác mã HTTP (`400`/`404`/`409`), kiểm tra `body.error` không rỗng, và gọi `await app.list()` xác nhận trạng thái lưu trữ không bị biến đổi sai. |
| 3 | **Bỏ sót mốc biên (Boundary blindness)** | Chỉ test hủy trước 5 giờ và 30 phút, bỏ qua đúng mốc 2 giờ và vắt qua nửa đêm | Kiểm thử đủ cặp biên liền kề: `start === end` vs `start > end`, `now - 1 phút` (`09:59`) vs `đúng now` (`10:00`), `2030-02-29` (năm không nhuận), `119 phút` vs `120 phút`, và `23:00`/`23:01` → `01:00` hôm sau. |
| 4 | **Khớp chặt chi tiết cài đặt (Fragile tests)** | So khớp nguyên chuỗi thông báo lỗi tiếng Việt hoặc chọc trực tiếp vào mảng nội bộ `bookings` | Chỉ test hợp đồng HTTP công khai (`POST /bookings`, `POST /bookings/:id/cancel`, `GET /bookings`) và trạng thái miền (`Đã đặt`, `Đã hủy`), nên pha Refactor tách 3 file không làm gãy test nào. |
| 5 | **Reward hacking (sửa test cho khớp code sai)** | Thấy test đỏ bèn đổi `expected: 409` thành `200` cho xanh | Khóa nguyên `tests/booking.test.js` từ sau pha Red; mọi thay đổi để đạt Green đều nằm trong `src/`. |
| 6 | **Dùng chung state giữa các test** | Khởi tạo 1 server dùng chung cho toàn bộ file test gây nhiễm dữ liệu chéo | Mỗi `test(...)` gọi `await startApp(t, ...)` tạo máy chủ, cổng ngẫu nhiên (`listen(0)`), đồng hồ và danh sách `bookings` độc lập hoàn toàn. |

---

## 5. Bằng chứng Nhóm 4 — Thực thi theo lô (Batch Execution)

Diễn biến số test pass sau từng lô thực thi được ghi nhận bằng 3 file log tách biệt:

```text
Baseline (starter-kit) :  2 /  2 pass  (0 fail)   [01-baseline.log]
Pha RED  (Spec-2-Test) :  8 / 17 pass  (9 fail)   [02-red.log]
  ├─ Sau Lô 1 (đặt phòng & now) : 13 / 17 pass (4 fail — chỉ còn Lô 3) [03-green-batch1.log]
  ├─ Lô 2 (đa phòng / đặt lại)  :  3 /  3 pass (khóa hồi quy liên tục)
  └─ Sau Lô 3 (hủy theo now 2h) : 17 / 17 pass (0 fail — FULL GREEN)   [04-green-full.log]
Sau Refactor + Coverage: 17 / 17 pass  (0 fail)   [05-refactor-coverage.log]
```

Việc chia lô giúp mỗi bước chỉ tập trung đúng một cụm nghiệp vụ (Lô 1 xử lý toàn bộ `+5` test đặt phòng trước khi chạm sang Lô 3 xử lý `+4` test hủy phòng), cô lập nguyên nhân lỗi và xác nhận không phá vỡ các lô trước.

---

## 6. Bằng chứng Nhóm 5 — Độ phủ mã nguồn (Coverage) sau Refactor

Kết quả chạy thật lệnh `node --test --experimental-test-coverage` (chi tiết tại [`evidence/05-refactor-coverage.log`](evidence/05-refactor-coverage.log)):

| File | Line % | Branch % | Funcs % | Ghi chú |
|---|---:|---:|---:|---|
| `src/booking-service.js` | **100.00%** | **100.00%** | **100.00%** | Toàn bộ nhánh nghiệp vụ đặt/hủy được phủ kín |
| `src/time.js` | **100.00%** | **94.44%** | **100.00%** | Mọi hàm xử lý ngày/giờ và tính phút UTC đều được thực thi |
| `src/app.js` | **95.56%** | **93.33%** | **100.00%** | Chỉ 2 dòng `42–43` (route fallback 404 mặc định từ starter-kit) chưa gọi trực tiếp trong test mới |
| `tests/booking.test.js` | **100.00%** | **100.00%** | **100.00%** | Không có mã test chết |
| `tests/helper.js` | **100.00%** | **100.00%** | **100.00%** | Toàn bộ helper đều được sử dụng |
| **Tổng cộng (`all files`)** | **99.58%** | **98.25%** | **100.00%** | **17/17 pass, 0 fail** |

## 7. Cách tự kiểm chứng lại trên máy

```bash
# Chạy toàn bộ 17 test
npm test

# Chạy kèm báo cáo độ phủ dòng / nhánh / hàm
node --test --experimental-test-coverage
```
