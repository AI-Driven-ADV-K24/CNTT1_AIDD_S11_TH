# Đặc tả nghiệp vụ (SPEC) — Hệ thống Đặt Phòng (`demo-dat-phong`)

Tài liệu đặc tả này làm chuẩn duy nhất cho quy trình **TDD với Agent** (Spec → Test → Red → Green theo lô → Refactor). Mọi test đều được dẫn xuất trực tiếp từ đặc tả hành vi HTTP bên dưới, không phụ thuộc chi tiết cài đặt bên trong.

## Quy ước chung

- Đồng hồ hệ thống được tiêm vào qua `createApp({ now })`, trong đó `now()` trả về chuỗi thời điểm hiện tại theo định dạng `YYYY-MM-DDTHH:MM` (ví dụ `'2030-01-15T10:00'`).
- Định dạng trường thời gian của lịch đặt:
  - `room`: chuỗi không rỗng (sau khi bỏ khoảng trắng đầu/cuối).
  - `date`: `YYYY-MM-DD` và phải là ngày hợp lệ trong dương lịch (ví dụ không chấp nhận `2030-02-30`).
  - `start`, `end`: `HH:MM` trong khoảng `00:00` đến `23:59`.
- Mọi phản hồi đều ở dạng JSON (`content-type: application/json`). Khi có lỗi, phản hồi có dạng `{ "error": "..." }` và **không làm thay đổi dữ liệu lịch hiện có**.

---

## Lô 1 — Validation dữ liệu & khung giờ đặt phòng (`POST /bookings`)

| Mã Spec | Quy tắc | Điều kiện / Biên | Kết quả kỳ vọng |
|---|---|---|---|
| **S1.1** | Dữ liệu đầu vào bắt buộc | Body JSON không hợp lệ, thiếu `room`/`date`/`start`/`end`, `room` rỗng/chỉ có khoảng trắng, hoặc sai định dạng/ngày giờ không tồn tại (`2030-02-30`, `25:00`) | HTTP `400`, trả về `{ error }`, không thêm lịch |
| **S1.2** | Thứ tự giờ hợp lệ (`start < end`) | `start === end` (vd. `10:00–10:00`) hoặc `start > end` (vd. `11:00–10:00`) | HTTP `400`, trả về `{ error }`, không thêm lịch |
| **S1.3** | Không đặt lịch trong quá khứ | Thời điểm bắt đầu `${date}T${start} < now()` (vd. `now = 2030-01-15T10:00`, đặt `2030-01-15 09:59` hoặc ngày `2030-01-14`) | HTTP `400`, trả về `{ error }`, không thêm lịch |
| **S1.4** | Biên đặt ngay thời điểm hiện tại | `${date}T${start} === now()` (vd. `now = 2030-01-15T10:00`, đặt `2030-01-15 10:00–11:00`) | HTTP `201`, tạo lịch thành công với `status: 'Đã đặt'` |

---

## Lô 2 — Xung đột lịch, đa phòng & đặt lại khung giờ đã hủy (`POST /bookings`)

| Mã Spec | Quy tắc | Điều kiện / Biên | Kết quả kỳ vọng |
|---|---|---|---|
| **S2.1** | Chặn chồng giờ cùng phòng *(đã có)* | Cùng `room`, cùng `date`, lịch cũ có `status === 'Đã đặt'` và `start < b.end && b.start < end` | HTTP `409`, lịch cũ giữ nguyên |
| **S2.2** | Hai lịch liền kề được nhận *(đã có)* | `09:00–10:00` và `10:00–11:00` cùng phòng, cùng ngày | Cả hai HTTP `201` |
| **S2.3** | Khác phòng cùng khung giờ | Phòng `A` và phòng `B` đặt cùng ngày, cùng khung giờ `09:00–10:00` | Cả hai HTTP `201` |
| **S2.4** | Cùng phòng khác ngày | Phòng `A` đặt `09:00–10:00` ở hai ngày khác nhau | Cả hai HTTP `201` |
| **S2.5** | Đặt lại khung giờ đã hủy | Lịch phòng `A` `09:00–10:00` đã chuyển sang `'Đã hủy'`; đặt mới lại đúng `A`, cùng ngày, `09:00–10:00` | HTTP `201`, lịch mới có `status: 'Đã đặt'` và `id` mới; `GET /bookings` vẫn lưu cả lịch cũ (`Đã hủy`) lẫn lịch mới (`Đã đặt`) |

---

## Lô 3 — Quy tắc hủy lịch theo đồng hồ `now` (`POST /bookings/:id/cancel`)

| Mã Spec | Quy tắc | Điều kiện / Biên | Kết quả kỳ vọng |
|---|---|---|---|
| **S3.1** | Không tìm thấy lịch | `id` không tồn tại | HTTP `404`, trả về `{ error }` |
| **S3.2** | Không hủy lịch đã hủy trước đó | Lịch có `status === 'Đã hủy'` gọi cancel lần 2 | HTTP `409`, trả về `{ error }`, trạng thái giữ nguyên `'Đã hủy'` |
| **S3.3** | Không hủy lịch đã bắt đầu hoặc đã qua | `now() >= startDateTime` (tại đúng phút bắt đầu hoặc sau đó) | HTTP `409`, trả về `{ error }`, trạng thái giữ nguyên `'Đã đặt'` |
| **S3.4** | Quy tắc tối thiểu 2 giờ (120 phút) trước giờ bắt đầu | Thời gian còn lại `0 < diffMinutes < 120` (vd. còn 119 phút: `now = 12:01`, bắt đầu `14:00`) | HTTP `409`, trả về `{ error }`, trạng thái giữ nguyên `'Đã đặt'` |
| **S3.5** | Biên đúng 2 giờ (120 phút) | Thời gian còn lại `diffMinutes === 120` (vd. `now = 12:00`, bắt đầu `14:00`) | HTTP `200`, cập nhật `status: 'Đã hủy'` |
| **S3.6** | Mốc 2 giờ vắt qua nửa đêm / qua ngày | `now = 2030-01-15T23:00`, bắt đầu `2030-01-16T01:00` (đúng 120 phút) → được hủy (`200`); `now = 2030-01-15T23:01` (119 phút) → bị từ chối (`409`) | Phản ánh chính xác số phút thực tế qua ngày |
