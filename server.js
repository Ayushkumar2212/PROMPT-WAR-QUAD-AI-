'use strict';
/*
 * FASAL RAKSHAK — Backend server (zero dependencies)
 * ---------------------------------------------------
 * A tiny Node.js HTTP server that does two jobs:
 *   1. Serves the static frontend (index.html, api.js, ...).
 *   2. Exposes a REST API backed by the mock database file (db.json).
 *
 * Run:  node server.js        (or:  npm start)
 * Open: http://localhost:8080
 */

const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 8080;
const ROOT = __dirname;
const DB_FILE = path.join(ROOT, 'db.json');

/* ---------------- mock database (file-backed) ---------------- */
let db = {};
function loadDb() {
  try {
    db = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
  } catch (e) {
    db = { farmers: [] };
  }
  if (!Array.isArray(db.farmers)) db.farmers = [];
  return db;
}
function saveDb() {
  const tmp = DB_FILE + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(db, null, 2));
  fs.renameSync(tmp, DB_FILE);
}

/* ---------------- small helpers ---------------- */
function r2(n) { return Math.round((Number(n) || 0) * 100) / 100; }

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
  '.webmanifest': 'application/manifest+json'
};

function sendJson(res, code, obj) {
  const body = JSON.stringify(obj, null, 2);
  res.writeHead(code, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type'
  });
  res.end(body);
}

function readBody(req) {
  return new Promise(function (resolve) {
    let data = '';
    req.on('data', function (c) { data += c; if (data.length > 5e6) req.destroy(); });
    req.on('end', function () {
      if (!data) return resolve({});
      try { resolve(JSON.parse(data)); } catch (e) { resolve(null); }
    });
    req.on('error', function () { resolve(null); });
  });
}

/* Server-side planner — mirrors planData() in the frontend. */
function computePlan(district, season, crop, land, unit) {
  const cropDb = db.cropDb || {};
  const fertMrp = db.fertMrp || {};
  const fertName = db.fertName || {};
  const blackMarkup = db.blackMarkup || {};
  const seedMarkup = db.seedMarkup || 1.12;

  const d = cropDb[crop] || cropDb.wheat;
  const kat = (Number(land) || 0) * (unit === 'Bigha' ? 20 : 1);
  const seeds = d.seeds.map(function (s) {
    return { n: s.n, kg: r2(s.kg * kat), rate: s.p, cost: r2(s.kg * kat * s.p) };
  });
  const ferts = Object.keys(fertName).map(function (f) {
    const per = d.fert[f] || 0;
    const kg = r2(per * kat);
    return { key: f, name: fertName[f], kg: kg, rate: fertMrp[f], cost: r2(kg * fertMrp[f]) };
  }).filter(function (f) { return f.kg > 0; });

  const seedCost = seeds.length ? seeds[0].cost : 0;
  const fertCost = ferts.reduce(function (a, f) { return a + f.cost; }, 0);
  const total = r2(seedCost + fertCost);
  const seedBlack = r2(seedCost * seedMarkup);
  const fertBlack = r2(ferts.reduce(function (a, f) { return a + f.cost * (blackMarkup[f.key] || 1.15); }, 0));
  const blackTotal = r2(seedBlack + fertBlack);
  const savings = r2(Math.max(0, blackTotal - total));
  const savingsPct = blackTotal > 0 ? Math.round((savings / blackTotal) * 100) : 0;

  return {
    district: district, season: season, crop: crop, land: land, unit: unit, kattha: r2(kat),
    seeds: seeds, ferts: ferts,
    seedCost: r2(seedCost), fertCost: r2(fertCost), total: total,
    blackTotal: blackTotal, savings: savings, savingsPct: savingsPct
  };
}

/* Server-side price/fraud check — mirrors scanChecklist(). */
function checkScan(data) {
  const over = r2((Number(data.govtMRP) || 0) - (Number(data.dealer) || 0));
  return {
    overcharge: over < 0,
    difference: r2(Math.abs(over)),
    priceOk: over >= 0,
    authOk: !!(data.batch && String(data.batch).length >= 4 && data.expiry)
  };
}

/* ---------------- API router ---------------- */
function api(req, res, url) {
  const parts = url.pathname.replace(/^\/api\/?/, '').split('/').filter(Boolean);
  const resource = parts[0] || '';
  const id = parts[1] || '';
  const method = req.method.toUpperCase();

  if (method === 'OPTIONS') return sendJson(res, 204, {});

  /* ---- static catalogue resources ---- */
  if (resource === 'health') {
    return sendJson(res, 200, {
      ok: true, app: db.meta && db.meta.app, version: db.meta && db.meta.version,
      farmers: db.farmers.length, time: new Date().toISOString()
    });
  }
  if (resource === 'meta')     return sendJson(res, 200, db.meta || {});
  if (resource === 'districts') return sendJson(res, 200, db.districts || []);
  if (resource === 'blocks')   return sendJson(res, 200, db.blocks || {});
  if (resource === 'crops')    return sendJson(res, 200, db.crops || []);
  if (resource === 'sellers')  return sendJson(res, 200, db.sellers || []);
  if (resource === 'schemes')  return sendJson(res, 200, db.schemes || []);
  if (resource === 'scan-presets') return sendJson(res, 200, db.scanPresets || []);
  if (resource === 'mrp') {
    return sendJson(res, 200, {
      fertMrp: db.fertMrp || {}, fertName: db.fertName || {},
      blackMarkup: db.blackMarkup || {}, seedMarkup: db.seedMarkup || 1.12
    });
  }

  /* ---- planners & checks (POST) ---- */
  if (resource === 'plan' && method === 'POST') {
    return readBody(req).then(function (b) {
      if (!b) return sendJson(res, 400, { error: 'Invalid JSON body' });
      const plan = computePlan(b.district, b.season, b.crop, b.land, b.unit || 'Kattha');
      sendJson(res, 200, plan);
    });
  }
  if (resource === 'scan' && id === 'check' && method === 'POST') {
    return readBody(req).then(function (b) {
      if (!b) return sendJson(res, 400, { error: 'Invalid JSON body' });
      sendJson(res, 200, checkScan(b));
    });
  }

  /* ---- farmers CRUD ---- */
  if (resource === 'farmers') {
    if (method === 'GET' && !id) return sendJson(res, 200, db.farmers);

    if (method === 'GET' && id) {
      const f = db.farmers.find(function (x) { return String(x.userId || x.user_id) === id; });
      return f ? sendJson(res, 200, f) : sendJson(res, 404, { error: 'Farmer not found' });
    }

    if (method === 'POST' || method === 'PUT') {
      return readBody(req).then(function (b) {
        if (!b) return sendJson(res, 400, { error: 'Invalid JSON body' });
        const key = id || b.userId || b.user_id || b.mobile;
        if (!key) return sendJson(res, 400, { error: 'userId (or mobile) is required' });
        b.userId = key;
        b.updatedAt = new Date().toISOString();
        const i = db.farmers.findIndex(function (x) { return String(x.userId) === String(key); });
        if (i >= 0) db.farmers[i] = Object.assign({}, db.farmers[i], b);
        else db.farmers.push(b);
        saveDb();
        sendJson(res, i >= 0 ? 200 : 201, b);
      });
    }

    if (method === 'DELETE' && id) {
      const before = db.farmers.length;
      db.farmers = db.farmers.filter(function (x) { return String(x.userId || x.user_id) !== id; });
      if (db.farmers.length === before) return sendJson(res, 404, { error: 'Farmer not found' });
      saveDb();
      return sendJson(res, 200, { deleted: id });
    }

    return sendJson(res, 405, { error: 'Method not allowed' });
  }

  return sendJson(res, 404, { error: 'Unknown API endpoint: ' + url.pathname });
}

/* ---------------- static file server ---------------- */
function serveStatic(req, res, url) {
  let rel = decodeURIComponent(url.pathname);
  if (rel === '/' || rel === '') rel = '/index.html';
  const filePath = path.join(ROOT, path.normalize(rel));
  if (!filePath.startsWith(ROOT)) return sendJson(res, 403, { error: 'Forbidden' });

  fs.stat(filePath, function (err, st) {
    if (err || !st.isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      return res.end('404 Not Found');
    }
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
    fs.createReadStream(filePath).pipe(res);
  });
}

/* ---------------- server ---------------- */
loadDb();

const server = http.createServer(function (req, res) {
  const url = new URL(req.url, 'http://' + (req.headers.host || 'localhost'));
  if (url.pathname === '/api' || url.pathname.startsWith('/api/')) {
    return api(req, res, url);
  }
  serveStatic(req, res, url);
});

server.listen(PORT, function () {
  console.log('');
  console.log('  🌾  FASAL RAKSHAK — backend running');
  console.log('  ------------------------------------------------');
  console.log('  App      :  http://localhost:' + PORT + '/');
  console.log('  API      :  http://localhost:' + PORT + '/api/health');
  console.log('  Database :  ' + DB_FILE + '  (' + db.farmers.length + ' farmers)');
  console.log('  Stop     :  Ctrl + C');
  console.log('');
});
