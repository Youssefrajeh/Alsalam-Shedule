import { getDb, getStores, send } from '../lib/db.js';
import { isManager } from '../lib/auth.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') return send(res, 405, { error: 'Method not allowed' });
  try {
    const db = await getDb();
    const [stores, staff] = await Promise.all([
      getStores(db),
      db.collection('staff').find().sort({ name: 1 }).toArray(),
    ]);
    const body = { stores, staff: staff.map((s) => s.name) };
    // Phone numbers are private: only signed-in managers get them.
    if (isManager(req)) body.phones = Object.fromEntries(staff.filter((s) => s.phone).map((s) => [s.name, s.phone]));
    return send(res, 200, body);
  } catch (e) {
    console.error(e);
    return send(res, 500, { error: 'Database error' });
  }
}
