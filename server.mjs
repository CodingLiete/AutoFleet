import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST_DIR = path.join(__dirname, 'dist');
const DATA_DIR = path.join(__dirname, 'data');
const DB_FILE = path.join(DATA_DIR, 'db.json');
const PORT = Number(process.env.PORT) || 3000;

const defaultAdminEmail = (process.env.ADMIN_EMAIL || 'admin@autofleet.cm').toLowerCase();
const defaultAdminPassword = process.env.ADMIN_PASSWORD || 'Admin1234!';

// --- PERSISTANCE JSON ---
function loadDatabase() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  let state = { users: [], vehicles: [], bookings: [] };

  if (fs.existsSync(DB_FILE)) {
    try {
      state = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
    } catch {
      state = { users: [], vehicles: [], bookings: [] };
    }
  }

  const usersMap = new Map(state.users.map((u) => [u.email, u]));
  if (!usersMap.has(defaultAdminEmail)) {
    usersMap.set(defaultAdminEmail, {
      id: 'usr-admin-1',
      firstName: process.env.ADMIN_FIRST_NAME || 'Admin',
      lastName: process.env.ADMIN_LAST_NAME || 'Système',
      email: defaultAdminEmail,
      phone: '+237600000000',
      password: defaultAdminPassword,
      role: 'ADMIN',
    });
  }

  return {
    users: usersMap,
    vehicles: Array.isArray(state.vehicles) ? state.vehicles : [],
    bookings: Array.isArray(state.bookings) ? state.bookings : [],
  };
}

const db = loadDatabase();
const sessions = new Map();

function saveDatabase() {
  fs.writeFileSync(
    DB_FILE,
    JSON.stringify(
      {
        users: Array.from(db.users.values()),
        vehicles: db.vehicles,
        bookings: db.bookings,
      },
      null,
      2
    ),
    'utf8'
  );
}

// --- UTILITAIRES HTTP ---
const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
};

function parseCookies(req) {
  const header = req.headers.cookie || '';
  return Object.fromEntries(
    header
      .split(';')
      .map((c) => c.trim().split('='))
      .filter(([k]) => Boolean(k))
      .map(([k, ...v]) => [k, decodeURIComponent(v.join('='))])
  );
}

async function readBody(req) {
  const chunks = [];
  for await (const chunk of req) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  const rawBuffer = Buffer.concat(chunks);
  const contentType = req.headers['content-type'] || '';

  if (contentType.includes('application/json')) {
    return JSON.parse(rawBuffer.toString('utf8') || '{}');
  }

  if (contentType.includes('multipart/form-data')) {
    const boundaryMatch = contentType.match(/boundary=(?:"([^"]+)"|([^;]+))/i);
    if (!boundaryMatch) return {};
    const boundary = boundaryMatch[1] || boundaryMatch[2];
    const rawText = rawBuffer.toString('latin1');
    const parts = rawText.split(`--${boundary}`);
    const fields = {};

    for (const part of parts) {
      const headerEnd = part.indexOf('\r\n\r\n');
      if (headerEnd === -1) continue;
      const headers = part.slice(0, headerEnd);
      const body = part.slice(headerEnd + 4).replace(/\r\n$/, '');
      const nameMatch = headers.match(/name="([^"]+)"/);
      const fileMatch = headers.match(/filename="([^"]+)"/);

      if (nameMatch) {
        const key = nameMatch[1];
        fields[key] = fileMatch
          ? `/uploads/mock-${fileMatch[1]}`
          : Buffer.from(body, 'latin1').toString('utf8');
      }
    }
    return fields;
  }

  return {};
}

function sendJson(res, status, payload, extraHeaders = {}) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    ...extraHeaders,
  });
  res.end(JSON.stringify(payload));
}

function sanitizeUser(u) {
  const { password, ...safe } = u;
  void password;
  return safe;
}

function buildSessionCookie(sid, maxAgeSeconds) {
  const isHttps = process.env.NODE_ENV === 'production';
  const parts = [
    `af_session=${sid}`,
    'HttpOnly',
    'Path=/',
    'SameSite=Lax',
    ...(maxAgeSeconds !== undefined ? [`Max-Age=${maxAgeSeconds}`] : []),
    ...(isHttps ? ['Secure'] : []),
  ];
  return parts.join('; ');
}

// --- SERVEUR PRINCIPAL ---
const server = http.createServer(async (req, res) => {
  const url = (req.url || '/').split('?')[0];

  // 1. ROUTES API
  if (url.startsWith('/api/')) {
    const cookies = parseCookies(req);
    const sessionEmail = cookies.af_session ? sessions.get(cookies.af_session) : undefined;
    const currentUser = sessionEmail ? db.users.get(sessionEmail) : undefined;

    if (req.method === 'POST' && url === '/api/auth/register') {
      const data = await readBody(req);
      const requestedRole = String(data.role || 'CLIENT');

      if (requestedRole !== 'CLIENT' && requestedRole !== 'DRIVER') {
        return sendJson(res, 403, { message: 'Création de compte administrateur interdite.' });
      }

      const email = String(data.email || '').trim().toLowerCase();
      const password = String(data.password || '');
      const firstName = String(data.firstName || '').trim();
      const lastName = String(data.lastName || '').trim();

      if (!email || !password || !firstName || !lastName) {
        return sendJson(res, 400, { message: 'Champs obligatoires manquants.' });
      }
      if (db.users.has(email)) {
        return sendJson(res, 409, { message: 'Un compte existe déjà avec cette adresse e-mail.' });
      }

      const newUser = {
        id: `usr-${crypto.randomUUID().slice(0, 8)}`,
        firstName,
        lastName,
        email,
        phone: String(data.phone || ''),
        password,
        role: requestedRole,
        ...(requestedRole === 'DRIVER'
          ? {
              driverStatus: 'PENDING',
              licenseNumber: String(data.licenseNumber || ''),
              specialty: String(data.specialty || 'Standard'),
              documentUrl: String(data.licenseDocument || '/uploads/permis-demo.pdf'),
            }
          : {}),
      };

      db.users.set(email, newUser);
      saveDatabase();

      const sid = crypto.randomUUID();
      sessions.set(sid, email);
      return sendJson(res, 201, sanitizeUser(newUser), {
        'Set-Cookie': buildSessionCookie(sid),
      });
    }

    if (req.method === 'POST' && url === '/api/auth/login') {
      const data = await readBody(req);
      const email = String(data.email || '').trim().toLowerCase();
      const user = db.users.get(email);

      if (!user || user.password !== String(data.password || '')) {
        return sendJson(res, 401, { message: 'Adresse e-mail ou mot de passe incorrect.' });
      }

      const sid = crypto.randomUUID();
      sessions.set(sid, email);
      return sendJson(res, 200, sanitizeUser(user), {
        'Set-Cookie': buildSessionCookie(sid),
      });
    }

    if (req.method === 'GET' && url === '/api/auth/me') {
      if (!currentUser) return sendJson(res, 401, { message: 'Non authentifié.' });
      return sendJson(res, 200, sanitizeUser(currentUser));
    }

    if (req.method === 'POST' && url === '/api/auth/logout') {
      if (cookies.af_session) sessions.delete(cookies.af_session);
      return sendJson(res, 200, { ok: true }, { 'Set-Cookie': buildSessionCookie('', 0) });
    }

    if (req.method === 'GET' && url === '/api/admin/drivers') {
      if (currentUser?.role !== 'ADMIN') {
        return sendJson(res, 403, { message: 'Accès réservé aux administrateurs.' });
      }
      const drivers = Array.from(db.users.values())
        .filter((u) => u.role === 'DRIVER')
        .map((u) => ({
          id: u.id,
          fullName: `${u.firstName} ${u.lastName}`,
          email: u.email,
          phone: u.phone,
          licenseNumber: u.licenseNumber || 'N/A',
          specialty: u.specialty || 'Standard',
          submittedAt: new Date().toISOString(),
          status: u.driverStatus || 'PENDING',
          documentUrl: u.documentUrl || '#',
        }));
      return sendJson(res, 200, drivers);
    }

    const decisionMatch = url.match(/^\/api\/admin\/drivers\/([^/]+)\/status$/);
    if (req.method === 'PATCH' && decisionMatch) {
      if (currentUser?.role !== 'ADMIN') {
        return sendJson(res, 403, { message: 'Accès réservé aux administrateurs.' });
      }
      const data = await readBody(req);
      const target = Array.from(db.users.values()).find((u) => u.id === decisionMatch[1]);
      if (!target) return sendJson(res, 404, { message: 'Chauffeur introuvable.' });

      target.driverStatus = String(data.status);
      if (data.note) target.rejectionReason = String(data.note);
      saveDatabase();
      return sendJson(res, 200, sanitizeUser(target));
    }

    if (req.method === 'GET' && url === '/api/vehicles') {
      return sendJson(res, 200, db.vehicles);
    }

    if (req.method === 'POST' && url === '/api/admin/vehicles') {
      if (currentUser?.role !== 'ADMIN') {
        return sendJson(res, 403, { message: 'Accès réservé aux administrateurs.' });
      }
      const data = await readBody(req);
      const id = `veh-${crypto.randomUUID().slice(0, 8)}`;
      const slug = `${String(data.name || 'vehicule')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')}-${id.slice(-4)}`;
      const created = { ...data, id, slug };
      db.vehicles.unshift(created);
      saveDatabase();
      return sendJson(res, 201, created);
    }

    const vehicleIdMatch = url.match(/^\/api\/admin\/vehicles\/([^/]+)$/);
    if (vehicleIdMatch) {
      if (currentUser?.role !== 'ADMIN') {
        return sendJson(res, 403, { message: 'Accès réservé aux administrateurs.' });
      }
      const idx = db.vehicles.findIndex((v) => v.id === vehicleIdMatch[1]);
      if (idx === -1) return sendJson(res, 404, { message: 'Véhicule introuvable.' });

      if (req.method === 'PATCH') {
        const patch = await readBody(req);
        db.vehicles[idx] = { ...db.vehicles[idx], ...patch };
        saveDatabase();
        return sendJson(res, 200, db.vehicles[idx]);
      }
      if (req.method === 'DELETE') {
        db.vehicles.splice(idx, 1);
        saveDatabase();
        return sendJson(res, 200, { ok: true });
      }
    }

    if (req.method === 'GET' && url === '/api/bookings') {
      if (!currentUser) return sendJson(res, 401, { message: 'Non authentifié.' });
      const list =
        currentUser.role === 'ADMIN'
          ? db.bookings
          : db.bookings.filter((b) => b.clientId === currentUser.id);
      return sendJson(res, 200, list);
    }

    if (req.method === 'POST' && url === '/api/bookings') {
      if (!currentUser) return sendJson(res, 401, { message: 'Connexion requise.' });
      const data = await readBody(req);
      const created = {
        ...data,
        id: `bk-${crypto.randomUUID().slice(0, 8)}`,
        clientId: currentUser.id,
        status: 'PENDING',
        createdAt: new Date().toISOString(),
      };
      db.bookings.unshift(created);
      saveDatabase();
      return sendJson(res, 201, created);
    }

    const bookingIdMatch = url.match(/^\/api\/admin\/bookings\/([^/]+)$/);
    if (req.method === 'PATCH' && bookingIdMatch) {
      if (currentUser?.role !== 'ADMIN') {
        return sendJson(res, 403, { message: 'Accès réservé aux administrateurs.' });
      }
      const idx = db.bookings.findIndex((b) => b.id === bookingIdMatch[1]);
      if (idx === -1) return sendJson(res, 404, { message: 'Réservation introuvable.' });
      const patch = await readBody(req);
      db.bookings[idx] = { ...db.bookings[idx], ...patch };
      saveDatabase();
      return sendJson(res, 200, db.bookings[idx]);
    }

    return sendJson(res, 404, { message: `Route API inconnue : ${req.method} ${url}` });
  }

  // 2. FICHIERS STATIQUES DU BUILD VITE + FALLBACK SPA
  const safePath = path.normalize(url).replace(/^(\.\.[/\\])+/, '');
  let filePath = path.join(DIST_DIR, safePath === '/' ? 'index.html' : safePath);

  if (!filePath.startsWith(DIST_DIR)) {
    res.writeHead(403);
    return res.end('Forbidden');
  }

  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    filePath = path.join(DIST_DIR, 'index.html');
  }

  if (!fs.existsSync(filePath)) {
    res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
    return res.end('Build manquant : exécutez "npm run build" avant de démarrer le serveur.');
  }

  const ext = path.extname(filePath).toLowerCase();
  res.writeHead(200, {
    'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
    ...(ext !== '.html' ? { 'Cache-Control': 'public, max-age=31536000, immutable' } : {}),
  });
  fs.createReadStream(filePath).pipe(res);
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`AutoFleet en ligne sur http://0.0.0.0:${PORT}`);
});
