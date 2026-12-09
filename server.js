// Enemy Ship Tracker server. No dependencies. Run: node server.js
// Env: PORT (default 3000), CREW_KEY (optional shared password), DATA_FILE (default ./ships.json)
const http = require("http"), fs = require("fs"), path = require("path");
const PORT = process.env.PORT || 3000;
const KEY = process.env.CREW_KEY || "";
const FILE = process.env.DATA_FILE || path.join(__dirname, "ships.json");
let ships = {};
let epoch = Date.now().toString(36); // changes only when the data file is lost, so clients can tell
try {
  const d = JSON.parse(fs.readFileSync(FILE, "utf8"));
  if (d && d.ships) { ships = d.ships; epoch = d.epoch || epoch; }
} catch (e) {}

let saving = false, dirty = false;
function persist() {
  if (saving) { dirty = true; return; }
  saving = true;
  fs.writeFile(FILE + ".tmp", JSON.stringify({ epoch, ships }), err => {
    if (!err) fs.rename(FILE + ".tmp", FILE, () => {});
    saving = false;
    if (dirty) { dirty = false; persist(); }
  });
}
const str = (v, n) => String(v == null ? "" : v).slice(0, n);
const num = v => Math.max(0, Math.min(9999, parseInt(v, 10) || 0));
function clean(id, b) {
  return { id, name: str(b.name, 60).trim() || "(unnamed)", owner: str(b.owner, 60), notes: str(b.notes, 200),
    status: b.status === "dead" ? "dead" : "alive", kills: num(b.kills), rebuilds: num(b.rebuilds), changedAt: Date.now() };
}
function send(res, code, body) {
  res.writeHead(code, { "Content-Type": "application/json",
    "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "content-type,x-crew-key",
    "Access-Control-Allow-Methods": "GET,PUT,DELETE,OPTIONS" });
  res.end(JSON.stringify(body));
}
http.createServer((req, res) => {
  if (req.method === "OPTIONS") return send(res, 204, {});
  const url = new URL(req.url, "http://x");
  if (url.pathname === "/") return send(res, 200, { ok: true, name: "ship-tracker", ships: Object.keys(ships).length });
  if (KEY && req.headers["x-crew-key"] !== KEY) return send(res, 401, { error: "bad key" });
  const m = url.pathname.match(/^\/ships(?:\/([\w-]{1,40}))?$/);
  if (!m) return send(res, 404, { error: "not found" });
  const id = m[1];
  if (req.method === "GET" && !id) return send(res, 200, { epoch, ships: Object.values(ships) });
  if (req.method === "DELETE" && id) { delete ships[id]; persist(); return send(res, 200, { ok: true }); }
  if (req.method === "PUT" && id) {
    let data = "";
    req.on("data", c => { data += c; if (data.length > 5000) req.destroy(); });
    req.on("end", () => {
      let b; try { b = JSON.parse(data); } catch (e) { return send(res, 400, { error: "bad json" }); }
      ships[id] = clean(id, b || {}); persist(); send(res, 200, ships[id]);
    });
    return;
  }
  send(res, 405, { error: "method not allowed" });
}).listen(PORT, () => console.log("Ship tracker server on port " + PORT + (KEY ? " (crew key required)" : " (no crew key set)")));
