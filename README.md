# Alsalam Supermarket shift schedule

A weekly shift schedule for the South and North stores, saved in MongoDB Atlas and served from Vercel.

- **Staff** open the link and see the schedule, read-only. No sign-in needed.
- **Managers** sign in with the manager password to add, edit, copy and clear shifts, import text, and manage staff and stores.
- Open screens refresh every 15 seconds, so changes from another manager show up on their own.
- "Copy as text" gives the week in the usual group-chat format, and "Send on WhatsApp" opens WhatsApp with it.
- Each person's card has a WhatsApp button that opens a chat with them and their own shifts only, ready to send. Numbers are saved in the Staff tab and only managers can see them.

## Files

- `index.html`: the app (static page)
- `api/`: Vercel serverless functions
  - `week.js`: shifts for one week (public)
  - `meta.js`: stores and staff (public; phone numbers only for managers)
  - `login.js`: manager sign-in
  - `write.js`: every change (managers only)
- `lib/`: database connection, input checks and sign-in tokens
- `scripts/seed.mjs`: loads the week of Dec 14, 2026 (`MONGODB_URI=... npm run seed`)

## Environment variables (Vercel → Project → Settings → Environment Variables)

| Name | Value |
|---|---|
| `MONGODB_URI` | Atlas connection string, with the real password |
| `MANAGER_PASSWORD` | the password managers type to sign in |
| `AUTH_SECRET` | a long random string used to sign manager sessions |
| `MONGODB_DB` | optional, defaults to `alsalam` |

Never commit these values.

## Deploy

1. In Atlas, go to Network Access and allow `0.0.0.0/0`, because Vercel's servers don't have fixed IP addresses.
2. On Vercel, add a new project, import this repo, pick framework "Other" and leave the build command empty.
3. Add the environment variables above, then deploy.

## Data

Database `alsalam`, with three collections:

- `stores`: `{ _id: "S" | "N", name, tag, sort }`
- `staff`: `{ name }`
- `shifts`: `{ week: "YYYY-MM-DD" (Monday), day: 0–6, n, st, s, e, b: [start, end] | null, note }`. Times are minutes after midnight.
