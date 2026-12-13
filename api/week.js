import { getDb, isWeek, send } from '../lib/db.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') return send(res, 405, { error: 'Method not allowed' });
  const week = req.query.w;
  if (!isWeek(week)) return send(res, 400, { error: 'Bad week' });
  try {
    const db = await getDb();
    const rows = await db.collection('shifts').find({ week }).toArray();
    const shifts = rows.map((r) => ({
      id: String(r._id), day: r.day, n: r.n, st: r.st, s: r.s, e: r.e, b: r.b || null, note: r.note || '',
    }));
    return send(res, 200, { week, shifts });
  } catch (e) {
    console.error(e);
    return send(res, 500, { error: 'Database error' });
  }
}
