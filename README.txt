Ship Tracker server (no dependencies, Node 16+). Run locally: node server.js
Env vars: PORT (default 3000), CREW_KEY (shared password, recommended), DATA_FILE (default ./ships.json)

Host it on Render (free, no card):
1. Put these 3 files in a new GitHub repo.
2. render.com -> New -> Web Service -> pick the repo. Runtime Node, build command blank (or npm install), start command: node server.js
3. Environment -> add CREW_KEY = a password your crew shares.
4. Copy the https://xxxx.onrender.com address into the mod's Settings (with the same crew key).

Free-tier notes: the service sleeps after ~15 min idle, so the first request after a break can take up to a minute.
Its disk is wiped on restarts; the mod keeps a local copy and re-uploads the list automatically if that happens.
