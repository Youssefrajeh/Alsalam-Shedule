import { MongoClient, ObjectId } from 'mongodb';

let clientPromise = null;
let indexesReady = null;

export const DEFAULT_STORES = [
  { _id: 'S', name: 'South', tag: '', sort: 0 },
  { _id: 'N', name: 'North', tag: 'NORTH', sort: 1 },
];

export async function getDb() {
  if (!clientPromise) {
    const uri = process.env.MONGODB_URI;
    if (!uri) throw new Error('MONGODB_URI is not set');
    clientPromise = new MongoClient(uri, { maxPoolSize: 5 }).connect().catch((e) => {
      clientPromise = null;
      throw e;
    });
  }
  const db = (await clientPromise).db(process.env.MONGODB_DB || 'alsalam');
  if (!indexesReady) {
    indexesReady = db.collection('shifts').createIndex({ week: 1 }).catch(() => { indexesReady = null; });
  }
  return db;
}

export async function getStores(db) {
  let stores = await db.collection('stores').find().sort({ sort: 1 }).toArray();
  if (!stores.length) {
    await db.collection('stores').insertMany(DEFAULT_STORES).catch(() => {});
    stores = DEFAULT_STORES;
  }
  return stores.map((s) => ({ id: s._id, name: s.name, tag: s.tag || '', sort: s.sort || 0 }));
}

export function toId(id) {
  return ObjectId.isValid(id) ? new ObjectId(id) : null;
}

export function send(res, status, body) {
  res.setHeader('Cache-Control', 'no-store');
  res.status(status).json(body);
}

export const isWeek = (w) => typeof w === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(w);

// Check one shift sent by the browser and keep only known fields.
export function cleanShift(x, storeIds) {
  if (!x || typeof x !== 'object') return null;
  const n = String(x.n || '').trim().slice(0, 40);
  const day = Number(x.day), s = Number(x.s), e = Number(x.e);
  if (!n || !Number.isInteger(day) || day < 0 || day > 6) return null;
  if (!Number.isInteger(s) || !Number.isInteger(e) || s < 0 || e > 1440 || e <= s) return null;
  if (!storeIds.includes(x.st)) return null;
  let b = null;
  if (x.b) {
    const [bs, be] = Array.isArray(x.b) ? x.b.map(Number) : [];
    if (!(Number.isInteger(bs) && Number.isInteger(be) && bs >= s && be <= e && be > bs)) return null;
    b = [bs, be];
  }
  return { day, n, st: x.st, s, e, b, note: String(x.note || '').trim().slice(0, 100) };
}
