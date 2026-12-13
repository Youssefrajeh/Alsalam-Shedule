import { cleanShift, getDb, getStores, isWeek, send, toId } from '../lib/db.js';
import { isManager } from '../lib/auth.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return send(res, 405, { error: 'Method not allowed' });
  if (!isManager(req)) return send(res, 401, { error: 'Manager sign-in needed' });

  const body = req.body || {};
  const now = new Date();
  try {
    const db = await getDb();
    const shifts = db.collection('shifts');
    const staff = db.collection('staff');
    const storeIds = (await getStores(db)).map((s) => s.id);
    const cleanAll = (items) => {
      if (!Array.isArray(items) || items.length > 500) return null;
      const out = items.map((x) => cleanShift(x, storeIds));
      return out.every(Boolean) ? out : null;
    };

    switch (body.op) {
      case 'add': {
        const items = cleanAll(body.items);
        if (!isWeek(body.week) || !items || !items.length) return send(res, 400, { error: 'Bad shift' });
        await shifts.insertMany(items.map((x) => ({ ...x, week: body.week, updatedAt: now })));
        break;
      }
      case 'update': {
        const id = toId(body.id);
        const item = cleanShift(body.item, storeIds);
        if (!id || !item || !isWeek(body.week)) return send(res, 400, { error: 'Bad shift' });
        await shifts.updateOne({ _id: id }, { $set: { ...item, week: body.week, updatedAt: now } });
        break;
      }
      case 'delete': {
        const id = toId(body.id);
        if (!id) return send(res, 400, { error: 'Bad id' });
        await shifts.deleteOne({ _id: id });
        break;
      }
      case 'replaceWeek': {
        const items = cleanAll(body.items);
        if (!isWeek(body.week) || !items) return send(res, 400, { error: 'Bad week' });
        await shifts.deleteMany({ week: body.week });
        if (items.length) await shifts.insertMany(items.map((x) => ({ ...x, week: body.week, updatedAt: now })));
        break;
      }
      case 'clearWeek': {
        if (!isWeek(body.week)) return send(res, 400, { error: 'Bad week' });
        await shifts.deleteMany({ week: body.week });
        break;
      }
      case 'staffAdd': {
        const names = Array.isArray(body.names) ? body.names.map((n) => String(n).trim().slice(0, 40)).filter(Boolean) : [];
        if (!names.length) return send(res, 400, { error: 'No names' });
        await staff.bulkWrite(names.map((name) => ({
          updateOne: { filter: { name }, update: { $setOnInsert: { name, createdAt: now } }, upsert: true },
        })));
        break;
      }
      case 'staffRename': {
        const from = String(body.from || '').trim(), to = String(body.to || '').trim().slice(0, 40);
        if (!from || !to) return send(res, 400, { error: 'Bad name' });
        if (await staff.findOne({ name: to })) return send(res, 409, { error: `${to} is already on staff` });
        await staff.updateOne({ name: from }, { $set: { name: to } });
        await shifts.updateMany({ n: from }, { $set: { n: to, updatedAt: now } });
        break;
      }
      case 'staffPhone': {
        const name = String(body.name || '');
        let phone = String(body.phone || '').replace(/[^\d]/g, '');
        if (phone.length === 10) phone = '1' + phone; // Canadian number without country code
        if (phone && (phone.length < 8 || phone.length > 15)) return send(res, 400, { error: 'Check the phone number' });
        await staff.updateOne({ name }, phone ? { $set: { phone } } : { $unset: { phone: '' } });
        break;
      }
      case 'staffRemove': {
        await staff.deleteOne({ name: String(body.name || '') });
        break;
      }
      case 'store': {
        if (!storeIds.includes(body.id)) return send(res, 400, { error: 'Bad store' });
        const set = {};
        if (typeof body.name === 'string' && body.name.trim()) set.name = body.name.trim().slice(0, 30);
        if (typeof body.tag === 'string') set.tag = body.tag.trim().slice(0, 20);
        if (Object.keys(set).length) await db.collection('stores').updateOne({ _id: body.id }, { $set: set });
        break;
      }
      default:
        return send(res, 400, { error: 'Unknown action' });
    }
    return send(res, 200, { ok: true });
  } catch (e) {
    console.error(e);
    return send(res, 500, { error: 'Database error' });
  }
}
