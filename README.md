<p align="center">
  <a href="https://waibern.github.io/Hellosense/">
    <img src="./src/assets/hellosense-icon.png" width="80" height="80" alt="HelloSense logo" />
  </a>
</p>

<h1 align="center">HelloSense</h1>

<p align="center">School QR attendance, straight from a student's phone to the teacher's dashboard.</p>

<p align="center">
  <a href="https://waibern.github.io/Hellosense/"><strong>Web Demo</strong></a> ·
  <a href="https://github.com/Waibern/Hellosense/releases/latest/download/HelloSense.apk">Android APK</a> ·
  <a href="https://github.com/Waibern/Hellosense/releases">Releases</a> ·
  <a href="./PRODUCT.md">Product</a> ·
  <a href="./DESIGN.md">Design</a> ·
  <a href="./BACKEND_DATABASE_PLAN.md">Database</a>
</p>

<p align="center">
  <a href="https://waibern.github.io/Hellosense/">
    <img src="./src/assets/hellosense-readme-preview.png" width="100%" alt="HelloSense web dashboard on desktop alongside the student mobile app" />
  </a>
</p>

Students scan a dynamic QR code at the school gate from their phone. Once checked in, attendance updates show up right away on the web dashboard for admins, coordinators, homeroom teachers, and gate staff.

Built with React + Vite on the web, Expo / React Native on mobile (Android, iOS, and Web), and Supabase + PostgreSQL underneath.

## What you get

- **Rotating QR codes, not static posters.** The gate kiosk mints a new token every few seconds via [`mint-gate-qr`](./supabase/functions/mint-gate-qr), and `submit_scan` checks its HMAC signature and expiry on the server. Old QR photos or screenshots get rejected.
- **Phone and web stay in sync.** One Supabase backend. Students scan at the gate or send leave requests from their phone, and staff see live check-in pop-ups and updates on the web without refreshing.
- **More than a scanner.** Students can check today's status, browse their monthly calendar (`Present`, `Late`, `Excused`, `Sick`, `Alpha`), and upload leave or doctor notes from camera or gallery.
- **Full staff control.** Run the QR Gate kiosk view, monitor arrival times and on-time trends, override attendance manually when a phone acts up, review leave passes, and export date-range recaps.
- **Auto-alpha cutoff.** Students who haven't scanned or filed leave past the cutoff time get marked `Alpha` automatically by `pg_cron` (`mark_alpha`).
- **Try it with zero setup.** Open the [web demo](https://waibern.github.io/Hellosense/) and click **Demo** on the login screen to click through everything with local sample data.

## Download & Run

| Platform | Link |
| --- | --- |
| Web Dashboard (Demo) | [waibern.github.io/Hellosense](https://waibern.github.io/Hellosense/) |
| Android (APK) | [HelloSense.apk (v1.0.0)](https://github.com/Waibern/Hellosense/releases/latest/download/HelloSense.apk) |
| All Releases | [GitHub Releases](https://github.com/Waibern/Hellosense/releases) |

### Supabase

Run the SQL files in [`supabase/migrations/`](./supabase/migrations/) (`001_init.sql`–`005_gender_avatars.sql`) followed by [`supabase/seed.sql`](./supabase/seed.sql), deploy `mint-gate-qr` & `admin-manage-user`, and provision initial accounts:

```bash
SUPABASE_URL=https://<project-ref>.supabase.co \
SUPABASE_SERVICE_ROLE_KEY=<service-role-key> \
PROVISION_DEFAULT_PASSWORD=<initial-password> \
node scripts/provision-auth-users.mjs
```

### Web

Copy [`.env.example`](./.env.example) to `.env.local`, fill in your Supabase credentials, and run:

```bash
npm install
npm run dev
```

### Mobile

Copy [`mobile/.env.example`](./mobile/.env.example) to `mobile/.env`, add your Supabase credentials, and run:

```bash
cd mobile && npm install
npm run web      # Expo Web
npm run android  # Android
npm run ios      # iOS
```

Build a release Android APK: `cd mobile/android && ./gradlew assembleRelease`.

## Docs

- [`PRODUCT.md`](./PRODUCT.md) — product flow & role requirements
- [`DESIGN.md`](./DESIGN.md) — colors, typography, & UI rules
- [`BACKEND_DATABASE_PLAN.md`](./BACKEND_DATABASE_PLAN.md) — schema, RLS, & RPC details

## Notes

- Local checks: `npm test && npm run build` (web), `cd mobile && npm test && npx tsc --noEmit` (mobile).
- Don't re-run `001_init.sql` or `seed.sql` against an active database, and never commit `.env.local`, `mobile/.env`, service role keys, or release keystores.
