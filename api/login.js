import { send } from '../lib/db.js';
import { checkPassword, isManager, makeToken } from '../lib/auth.js';

export default async function handler(req, res) {
  if (req.method === 'GET') {
    const ok = isManager(req);
    return send(res, ok ? 200 : 401, ok ? { ok } : { error: 'Not signed in' });
  }
  if (req.method !== 'POST') return send(res, 405, { error: 'Method not allowed' });
  if (!process.env.MANAGER_PASSWORD || !process.env.AUTH_SECRET) {
    return send(res, 500, { error: 'Manager sign-in is not set up on the server' });
  }
  if (!checkPassword(req.body?.password)) {
    await new Promise((r) => setTimeout(r, 800));
    return send(res, 401, { error: 'Wrong password' });
  }
  return send(res, 200, { token: makeToken() });
}
