import { createApp } from '../src/app.js';

// Mỗi test có máy chủ và dữ liệu riêng, đồng hồ đứng yên ở thời điểm cho trước
// và có thể dịch chuyển chủ động qua setNow() mà không phụ thuộc đồng hồ thật
export async function startApp(t, initialNow = '2030-01-15T10:00') {
  let currentNow = initialNow;
  const server = createApp({ now: () => currentNow });
  await new Promise((resolve) => server.listen(0, resolve));
  t.after(() => {
    server.closeAllConnections?.();
    server.close();
  });
  const base = `http://localhost:${server.address().port}`;

  const parseResponse = async (res) => ({
    status: res.status,
    body: await res.json(),
  });

  const call = async (method, path, body) => {
    const res = await fetch(base + path, {
      method,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(2000),
    });
    return parseResponse(res);
  };

  const callRaw = async (method, path, rawBody) => {
    const res = await fetch(base + path, {
      method,
      body: rawBody,
      signal: AbortSignal.timeout(2000),
    });
    return parseResponse(res);
  };

  return {
    book: (date, start, end, room = 'A') =>
      call('POST', '/bookings', { room, date, start, end }),
    bookPayload: (payload) => call('POST', '/bookings', payload),
    bookRaw: (rawBody) => callRaw('POST', '/bookings', rawBody),
    cancel: (id) => call('POST', `/bookings/${id}/cancel`),
    list: async () => (await call('GET', '/bookings')).body,
    setNow: (nextNow) => {
      currentNow = nextNow;
    },
  };
}
