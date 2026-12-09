// Dial In: a tiny relay server. It serves the game page and passes each player's
// state ("presence") to everyone else in the same room. All game rules run in the page.
const http = require("http");
const fs = require("fs");
const path = require("path");
const { WebSocketServer } = require("ws");

const PORT = process.env.PORT || 3000;
const INDEX = fs.readFileSync(path.join(__dirname, "public", "index.html"));
const MAX_IN_ROOM = 16;          // the game seats 8; the rest watch
const MAX_PRESENCE = 4096;       // bytes of JSON per player
const ROOM_RE = /^[a-z0-9][a-z0-9_.-]{0,47}$/;
const PEER_RE = /^[a-z0-9]{8,32}$/;

// Icons and the home-screen manifest, loaded once at start.
const TYPES = { ".png": "image/png", ".svg": "image/svg+xml", ".webmanifest": "application/manifest+json" };
const FILES = new Map();
for (const f of ["icon.svg", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png", "favicon-32.png", "manifest.webmanifest"])
  FILES.set("/" + f, { body: fs.readFileSync(path.join(__dirname, "public", f)), type: TYPES[path.extname(f)] });

const srv = http.createServer((req, res) => {
  const url = (req.url || "/").split("?")[0];
  if (url === "/health") { res.end("ok"); return; }
  const file = FILES.get(url === "/favicon.ico" ? "/favicon-32.png" : url);
  if (file) { res.writeHead(200, { "content-type": file.type, "cache-control": "public, max-age=86400" }); res.end(file.body); return; }
  res.writeHead(200, { "content-type": "text/html; charset=utf-8", "cache-control": "no-cache" });
  res.end(INDEX);
});
const wss = new WebSocketServer({ server: srv, maxPayload: 8192 });
const rooms = new Map(); // room name -> Map(peer -> { ws, presence })

function broadcast(name) {
  const r = rooms.get(name);
  if (!r) return;
  const msg = JSON.stringify({ t: "peers", room: name, peers: [...r].map(([peer, e]) => ({ peer, presence: e.presence })) });
  for (const e of r.values()) if (e.ws.readyState === 1) e.ws.send(msg);
}
function remove(name, peer, ws) {
  const r = rooms.get(name);
  if (!r || r.get(peer)?.ws !== ws) return;
  r.delete(peer);
  if (r.size) broadcast(name); else rooms.delete(name);
}
const okPresence = p => p && typeof p === "object" && !Array.isArray(p) && Buffer.byteLength(JSON.stringify(p)) <= MAX_PRESENCE;

wss.on("connection", ws => {
  ws.joined = new Map(); // room name -> peer
  ws.alive = true;
  ws.on("pong", () => { ws.alive = true; });
  ws.on("message", buf => {
    let m; try { m = JSON.parse(buf); } catch { return; }
    if (!m || typeof m !== "object" || typeof m.room !== "string" || !ROOM_RE.test(m.room)) return;
    if (m.t === "join") {
      if (typeof m.peer !== "string" || !PEER_RE.test(m.peer)) return;
      let r = rooms.get(m.room);
      if (!r) { r = new Map(); rooms.set(m.room, r); }
      if (!r.has(m.peer) && r.size >= MAX_IN_ROOM) { ws.send(JSON.stringify({ t: "full", room: m.room })); return; }
      r.set(m.peer, { ws, presence: okPresence(m.presence) ? m.presence : {} });
      ws.joined.set(m.room, m.peer);
      broadcast(m.room);
    } else if (m.t === "presence") {
      const peer = ws.joined.get(m.room), e = peer && rooms.get(m.room)?.get(peer);
      if (!e || e.ws !== ws || !okPresence(m.presence)) return;
      e.presence = m.presence;
      broadcast(m.room);
    } else if (m.t === "leave") {
      const peer = ws.joined.get(m.room);
      if (peer) { ws.joined.delete(m.room); remove(m.room, peer, ws); }
    }
  });
  ws.on("close", () => { for (const [name, peer] of ws.joined) remove(name, peer, ws); });
});

// Drop connections that stopped answering (closed laptops, lost Wi-Fi).
setInterval(() => {
  for (const ws of wss.clients) {
    if (!ws.alive) { ws.terminate(); continue; }
    ws.alive = false; ws.ping();
  }
}, 20000);

srv.listen(PORT, () => console.log(`Dial In running on http://localhost:${PORT}`));
