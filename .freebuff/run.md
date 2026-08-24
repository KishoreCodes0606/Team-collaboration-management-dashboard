# Run guide — TN NEXORA (Grading System)

## Reproduce the uncommitted artifacts

- `.env.local` — already present in the checkout (workspace == main checkout). It sets `VITE_USE_EMULATORS=true` with placeholder keys; if missing, copy `.env.local.example` from the repo and keep `VITE_USE_EMULATORS=true`.
- `node_modules` — install with `npm install` if missing (project uses npm; vite 6).
- Emulator data is seeded, not persisted: run `npm run seed` after the emulators start to create the 3 teams + persona users.

## Run the server (Windows)

1. Start emulators detached (Firestore :8080, Auth :9099):
   ```
   powershell -NoProfile -Command "(Start-Process -FilePath 'C:\Users\<USER>\AppData\Roaming\npm\firebase.cmd' -ArgumentList 'emulators:start','--only','auth,firestore' -RedirectStandardOutput '<log>' -RedirectStandardError '<log>.err' -WindowStyle Hidden -PassThru).Id"
   ```
   Note: use the full path to `firebase.cmd`; do not use `$` variables inside the -Command string (bash strips them). The wrapper may time out — verify with `netstat -ano | grep -E ':(8080|9099)'` instead.
2. Seed: `npm run seed` (waits for 8080/9099 to answer).
3. Start the vite dev server detached on port 3000:
   ```
   powershell -NoProfile -Command "(Start-Process -FilePath 'C:\Program Files\nodejs\npm.cmd' -ArgumentList 'run','dev' -RedirectStandardOutput '<log>' -RedirectStandardError '<log>.err' -WindowStyle Hidden -PassThru).Id"
   ```
   Verify with `curl -s -o /dev/null -w "%{http_code}" http://localhost:3000/` → 200, then register the preview.
4. Stop: kill the PIDs from `netstat -ano | grep LISTENING | grep -E ':(3000|8080|9099)'`.

Default ports: vite 3000 (prefer if free), Firestore 8080, Auth 9099.
