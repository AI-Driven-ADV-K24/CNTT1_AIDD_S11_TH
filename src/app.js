import http from 'node:http';
import { createBookingService } from './booking-service.js';

const CANCEL_ROUTE_RE = /^\/bookings\/(\d+)\/cancel$/;

async function readJsonBody(req) {
  let raw = '';
  for await (const chunk of req) raw += chunk;
  return JSON.parse(raw);
}

// now: hàm trả về thời điểm hiện tại, dạng 'YYYY-MM-DDTHH:MM'
export function createApp({ now }) {
  const service = createBookingService({ now });

  return http.createServer(async (req, res) => {
    const send = (status, body) => {
      res.writeHead(status, { 'content-type': 'application/json' });
      res.end(JSON.stringify(body));
    };

    if (req.method === 'GET' && req.url === '/bookings') {
      return send(200, service.list());
    }

    if (req.method === 'POST' && req.url === '/bookings') {
      let payload;
      try {
        payload = await readJsonBody(req);
      } catch {
        return send(400, { error: 'Dữ liệu JSON không hợp lệ' });
      }
      const result = service.book(payload);
      return send(result.status, result.body);
    }

    const cancelMatch = req.url.match(CANCEL_ROUTE_RE);
    if (req.method === 'POST' && cancelMatch) {
      const result = service.cancel(Number(cancelMatch[1]));
      return send(result.status, result.body);
    }

    send(404, { error: 'Không có đường dẫn này' });
  });
}
