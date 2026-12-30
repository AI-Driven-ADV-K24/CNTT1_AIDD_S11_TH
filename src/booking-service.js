import { diffMinutes, isValidDate, isValidTime } from './time.js';

export const BOOKING_STATUS = Object.freeze({
  BOOKED: 'Đã đặt',
  CANCELLED: 'Đã hủy',
});

export const MIN_CANCEL_LEAD_MINUTES = 120;

function hasOverlap(existing, { room, date, start, end }) {
  return (
    existing.status === BOOKING_STATUS.BOOKED &&
    existing.room === room &&
    existing.date === date &&
    start < existing.end &&
    existing.start < end
  );
}

function validateBookingPayload(payload, currentNow) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return { error: 'Thiếu dữ liệu đặt phòng' };
  }

  const { room, date, start, end } = payload;
  if (typeof room !== 'string' || room.trim().length === 0) {
    return { error: 'Tên phòng không hợp lệ' };
  }
  if (!isValidDate(date) || !isValidTime(start) || !isValidTime(end)) {
    return { error: 'Định dạng ngày hoặc giờ không hợp lệ' };
  }
  if (start >= end) {
    return { error: 'Giờ kết thúc phải sau giờ bắt đầu' };
  }
  if (diffMinutes(currentNow, `${date}T${start}`) < 0) {
    return { error: 'Không thể đặt lịch trong quá khứ' };
  }

  return {
    data: {
      room: room.trim(),
      date,
      start,
      end,
    },
  };
}

export function createBookingService({ now }) {
  const bookings = [];

  return {
    list() {
      return bookings;
    },

    book(payload) {
      const validation = validateBookingPayload(payload, now());
      if (validation.error) {
        return { status: 400, body: { error: validation.error } };
      }

      const candidate = validation.data;
      if (bookings.some((b) => hasOverlap(b, candidate))) {
        return { status: 409, body: { error: 'Phòng đã có lịch trong giờ này' } };
      }

      const booking = {
        id: bookings.length + 1,
        ...candidate,
        status: BOOKING_STATUS.BOOKED,
      };
      bookings.push(booking);
      return { status: 201, body: booking };
    },

    cancel(id) {
      const booking = bookings.find((b) => b.id === id);
      if (!booking) {
        return { status: 404, body: { error: 'Không tìm thấy lịch' } };
      }
      if (booking.status === BOOKING_STATUS.CANCELLED) {
        return { status: 409, body: { error: 'Lịch này đã được hủy trước đó' } };
      }

      const leadMinutes = diffMinutes(now(), `${booking.date}T${booking.start}`);
      if (leadMinutes <= 0) {
        return {
          status: 409,
          body: { error: 'Không thể hủy lịch đã bắt đầu hoặc đã kết thúc' },
        };
      }
      if (leadMinutes < MIN_CANCEL_LEAD_MINUTES) {
        return {
          status: 409,
          body: { error: 'Chỉ được hủy lịch trước giờ bắt đầu ít nhất 2 giờ' },
        };
      }

      booking.status = BOOKING_STATUS.CANCELLED;
      return { status: 200, body: booking };
    },
  };
}
