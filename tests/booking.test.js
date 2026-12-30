import test, { describe } from 'node:test';
import assert from 'node:assert/strict';
import { startApp } from './helper.js';

// --- 2 test gốc từ starter-kit (giữ nguyên làm kiểm chứng hồi quy) ---

test('đặt chồng giờ cùng phòng bị từ chối, lịch cũ còn nguyên', async (t) => {
  const app = await startApp(t);
  assert.equal((await app.book('2030-01-16', '09:00', '10:00')).status, 201);
  assert.equal((await app.book('2030-01-16', '09:30', '10:30')).status, 409);
  assert.equal((await app.list()).length, 1);
});

test('hai lịch liền kề được nhận', async (t) => {
  const app = await startApp(t);
  assert.equal((await app.book('2030-01-16', '09:00', '10:00')).status, 201);
  assert.equal((await app.book('2030-01-16', '10:00', '11:00')).status, 201);
});

// --- Spec-2-Test theo SPEC.md ---

describe('Lô 1: Validation dữ liệu và khung giờ đặt phòng', () => {
  test('S1.1: từ chối JSON lỗi cú pháp và không làm sập máy chủ', async (t) => {
    const app = await startApp(t);
    const bad = await app.bookRaw('{khong-phai-json');
    assert.equal(bad.status, 400);
    assert.equal(typeof bad.body.error, 'string');
    assert.ok(bad.body.error.length > 0);
    assert.equal((await app.list()).length, 0);

    // Máy chủ vẫn tiếp nhận yêu cầu hợp lệ ngay sau đó
    const ok = await app.book('2030-01-16', '09:00', '10:00');
    assert.equal(ok.status, 201);
  });

  test('S1.1: từ chối khi thiếu trường bắt buộc hoặc tên phòng rỗng', async (t) => {
    const app = await startApp(t);
    const invalidPayloads = [
      { date: '2030-01-16', start: '09:00', end: '10:00' },
      { room: '   ', date: '2030-01-16', start: '09:00', end: '10:00' },
      { room: 'A', start: '09:00', end: '10:00' },
      { room: 'A', date: '2030-01-16', end: '10:00' },
      { room: 'A', date: '2030-01-16', start: '09:00' },
      null,
    ];

    for (const payload of invalidPayloads) {
      const res = await app.bookPayload(payload);
      assert.equal(res.status, 400, `Kỳ vọng 400 cho payload: ${JSON.stringify(payload)}`);
      assert.ok(res.body.error);
    }
    assert.equal((await app.list()).length, 0);
  });

  test('S1.1: từ chối ngày hoặc giờ sai định dạng / không tồn tại trong lịch', async (t) => {
    const app = await startApp(t);
    const badCases = [
      ['2030-02-29', '09:00', '10:00'],
      ['2030-02-30', '09:00', '10:00'],
      ['2030-13-01', '09:00', '10:00'],
      ['16-01-2030', '09:00', '10:00'],
      ['2030-01-16', '9:00', '10:00'],
      ['2030-01-16', '25:00', '26:00'],
      ['2030-01-16', '09:00', '09:60'],
    ];

    for (const [date, start, end] of badCases) {
      const res = await app.book(date, start, end);
      assert.equal(res.status, 400, `Kỳ vọng 400 cho ${date} ${start}-${end}`);
      assert.ok(res.body.error);
    }
    assert.equal((await app.list()).length, 0);
  });

  test('S1.2: từ chối khi giờ bắt đầu bằng hoặc sau giờ kết thúc (start >= end)', async (t) => {
    const app = await startApp(t);
    const same = await app.book('2030-01-16', '10:00', '10:00');
    assert.equal(same.status, 400);
    assert.ok(same.body.error);

    const reversed = await app.book('2030-01-16', '11:00', '10:00');
    assert.equal(reversed.status, 400);
    assert.ok(reversed.body.error);

    assert.equal((await app.list()).length, 0);
  });

  test('S1.3: từ chối đặt lịch trong quá khứ so với đồng hồ now', async (t) => {
    const app = await startApp(t, '2030-01-15T10:00');

    const oneMinutePast = await app.book('2030-01-15', '09:59', '10:30');
    assert.equal(oneMinutePast.status, 400);
    assert.ok(oneMinutePast.body.error);

    const yesterday = await app.book('2030-01-14', '14:00', '15:00');
    assert.equal(yesterday.status, 400);
    assert.ok(yesterday.body.error);

    assert.equal((await app.list()).length, 0);
  });

  test('S1.4: cho phép đặt lịch bắt đầu đúng thời điểm hiện tại now', async (t) => {
    const app = await startApp(t, '2030-01-15T10:00');
    const res = await app.book('2030-01-15', '10:00', '11:00');
    assert.equal(res.status, 201);
    assert.equal(res.body.status, 'Đã đặt');
    assert.equal((await app.list()).length, 1);
  });
});

describe('Lô 2: Xung đột lịch, đa phòng và đặt lại khung giờ đã hủy', () => {
  test('S2.3: cho phép đặt cùng khung giờ ở hai phòng khác nhau', async (t) => {
    const app = await startApp(t);
    const roomA = await app.book('2030-01-16', '09:00', '10:00', 'A');
    const roomB = await app.book('2030-01-16', '09:00', '10:00', 'B');

    assert.equal(roomA.status, 201);
    assert.equal(roomB.status, 201);
    assert.equal((await app.list()).length, 2);
  });

  test('S2.4: cho phép đặt cùng phòng, cùng khung giờ ở hai ngày khác nhau', async (t) => {
    const app = await startApp(t);
    const day1 = await app.book('2030-01-16', '09:00', '10:00', 'A');
    const day2 = await app.book('2030-01-17', '09:00', '10:00', 'A');

    assert.equal(day1.status, 201);
    assert.equal(day2.status, 201);
    assert.equal((await app.list()).length, 2);
  });

  test('S2.5: cho phép đặt lại khung giờ sau khi lịch cũ đã hủy', async (t) => {
    const app = await startApp(t, '2030-01-15T10:00');
    const first = await app.book('2030-01-16', '09:00', '10:00', 'A');
    assert.equal(first.status, 201);

    const cancelled = await app.cancel(first.body.id);
    assert.equal(cancelled.status, 200);
    assert.equal(cancelled.body.status, 'Đã hủy');

    const rebooked = await app.book('2030-01-16', '09:00', '10:00', 'A');
    assert.equal(rebooked.status, 201);
    assert.notEqual(rebooked.body.id, first.body.id);
    assert.equal(rebooked.body.status, 'Đã đặt');

    const all = await app.list();
    assert.equal(all.length, 2);
    assert.equal(all[0].status, 'Đã hủy');
    assert.equal(all[1].status, 'Đã đặt');
  });
});

describe('Lô 3: Quy tắc hủy lịch theo đồng hồ now', () => {
  test('S3.1: trả về 404 khi hủy lịch không tồn tại', async (t) => {
    const app = await startApp(t);
    const res = await app.cancel(999);
    assert.equal(res.status, 404);
    assert.ok(res.body.error);
  });

  test('S3.2: từ chối hủy lại lịch đã ở trạng thái Đã hủy', async (t) => {
    const app = await startApp(t, '2030-01-15T10:00');
    const booked = await app.book('2030-01-16', '09:00', '10:00');
    assert.equal((await app.cancel(booked.body.id)).status, 200);

    const secondCancel = await app.cancel(booked.body.id);
    assert.equal(secondCancel.status, 409);
    assert.ok(secondCancel.body.error);
    assert.equal((await app.list())[0].status, 'Đã hủy');
  });

  test('S3.3: từ chối hủy lịch đã bắt đầu hoặc đã kết thúc', async (t) => {
    const app = await startApp(t, '2030-01-15T10:00');
    const booked = await app.book('2030-01-15', '14:00', '15:00');
    assert.equal(booked.status, 201);

    // Đúng thời điểm bắt đầu
    app.setNow('2030-01-15T14:00');
    const atStart = await app.cancel(booked.body.id);
    assert.equal(atStart.status, 409);
    assert.ok(atStart.body.error);
    assert.equal((await app.list())[0].status, 'Đã đặt');

    // Sau khi lịch đã kết thúc
    app.setNow('2030-01-15T15:30');
    const afterEnd = await app.cancel(booked.body.id);
    assert.equal(afterEnd.status, 409);
    assert.ok(afterEnd.body.error);
    assert.equal((await app.list())[0].status, 'Đã đặt');
  });

  test('S3.4: từ chối hủy khi còn dưới 2 giờ trước giờ bắt đầu (biên 119 phút)', async (t) => {
    const app = await startApp(t, '2030-01-15T10:00');
    const booked = await app.book('2030-01-15', '14:00', '15:00');
    assert.equal(booked.status, 201);

    app.setNow('2030-01-15T12:01');
    const res = await app.cancel(booked.body.id);
    assert.equal(res.status, 409);
    assert.ok(res.body.error);
    assert.equal((await app.list())[0].status, 'Đã đặt');
  });

  test('S3.5: cho phép hủy khi còn đúng 2 giờ trước giờ bắt đầu (biên 120 phút)', async (t) => {
    const app = await startApp(t, '2030-01-15T10:00');
    const booked = await app.book('2030-01-15', '14:00', '15:00');
    assert.equal(booked.status, 201);

    app.setNow('2030-01-15T12:00');
    const res = await app.cancel(booked.body.id);
    assert.equal(res.status, 200);
    assert.equal(res.body.status, 'Đã hủy');
    assert.equal((await app.list())[0].status, 'Đã hủy');
  });

  test('S3.6: tính đúng mốc 2 giờ khi vắt qua nửa đêm (qua ngày)', async (t) => {
    const app = await startApp(t, '2030-01-15T10:00');
    const roomA = await app.book('2030-01-16', '01:00', '02:00', 'A');
    const roomB = await app.book('2030-01-16', '01:00', '02:00', 'B');
    assert.equal(roomA.status, 201);
    assert.equal(roomB.status, 201);

    // 23:00 -> 01:00 hôm sau = đúng 120 phút => được hủy
    app.setNow('2030-01-15T23:00');
    const cancelA = await app.cancel(roomA.body.id);
    assert.equal(cancelA.status, 200);
    assert.equal(cancelA.body.status, 'Đã hủy');

    // 23:01 -> 01:00 hôm sau = 119 phút => bị từ chối
    app.setNow('2030-01-15T23:01');
    const cancelB = await app.cancel(roomB.body.id);
    assert.equal(cancelB.status, 409);
    assert.ok(cancelB.body.error);

    const all = await app.list();
    assert.equal(all.find((b) => b.id === roomA.body.id).status, 'Đã hủy');
    assert.equal(all.find((b) => b.id === roomB.body.id).status, 'Đã đặt');
  });
});
