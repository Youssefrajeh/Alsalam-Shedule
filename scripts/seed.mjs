// Loads the stores, staff and the week of Dec 14, 2026 into MongoDB.
// Usage: MONGODB_URI="mongodb+srv://..." npm run seed
import { readFile } from 'node:fs/promises';
import { MongoClient } from 'mongodb';

const uri = process.env.MONGODB_URI;
if (!uri) { console.error('Set MONGODB_URI first'); process.exit(1); }
const { week, items } = JSON.parse(await readFile(new URL('./seed-week.json', import.meta.url)));
const client = await new MongoClient(uri).connect();
const db = client.db(process.env.MONGODB_DB || 'alsalam');
const now = new Date();

await db.collection('stores').bulkWrite([
  { updateOne: { filter: { _id: 'S' }, update: { $setOnInsert: { name: 'South', tag: '', sort: 0 } }, upsert: true } },
  { updateOne: { filter: { _id: 'N' }, update: { $setOnInsert: { name: 'North', tag: 'NORTH', sort: 1 } }, upsert: true } },
]);
await db.collection('staff').createIndex({ name: 1 }, { unique: true });
await db.collection('shifts').createIndex({ week: 1 });
const names = [...new Set(items.map((x) => x.n))];
await db.collection('staff').bulkWrite(names.map((name) => ({
  updateOne: { filter: { name }, update: { $setOnInsert: { name, createdAt: now } }, upsert: true },
})));
await db.collection('shifts').deleteMany({ week });
await db.collection('shifts').insertMany(items.map((x) => ({ ...x, week, updatedAt: now })));
console.log(`Loaded ${items.length} shifts for ${week} and ${names.length} staff`);
await client.close();
