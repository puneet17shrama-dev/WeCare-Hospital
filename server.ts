import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { createServer as createViteServer } from 'vite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const ADMIN_EMAIL = (process.env.ADMIN_EMAIL || 'puneet17shrama@gmail.com').trim().toLowerCase();
const SESSION_SECRET =
  process.env.ADMIN_SESSION_SECRET || crypto.randomBytes(32).toString('hex');

interface StoredAdminHash {
  salt: string;
  hash: string;
}

// In-memory first-run claimed passcode hash (overridden whenever process.env.ADMIN_PASSCODE is set)
let claimedAdminHash: StoredAdminHash | null = null;

function hashPasscode(passcode: string, salt?: string): StoredAdminHash {
  const resolvedSalt = salt || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(passcode, resolvedSalt, 64).toString('hex');
  return { salt: resolvedSalt, hash: derived };
}

function verifyPasscodeConstantTime(passcode: string, stored: StoredAdminHash): boolean {
  const candidate = crypto.scryptSync(passcode, stored.salt, 64);
  const target = Buffer.from(stored.hash, 'hex');
  if (candidate.length !== target.length) return false;
  return crypto.timingSafeEqual(candidate, target);
}

function verifyEnvPasscode(passcode: string, expected: string): boolean {
  const a = Buffer.from(passcode, 'utf8');
  const b = Buffer.from(expected, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function signAdminToken(email: string): string {
  const payload = {
    email,
    role: 'admin',
    iat: Date.now(),
    exp: Date.now() + 8 * 60 * 60 * 1000, // 8 hours
  };
  const encodedPayload = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encodedPayload)
    .digest('base64url');
  return `${encodedPayload}.${sig}`;
}

function verifyAdminToken(token: string): { email: string } | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encodedPayload, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encodedPayload)
    .digest('base64url');

  const sigBuf = Buffer.from(sig, 'utf8');
  const expBuf = Buffer.from(expectedSig, 'utf8');
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(encodedPayload, 'base64url').toString('utf8')) as {
      email?: string;
      role?: string;
      exp?: number;
    };
    if (
      parsed.role !== 'admin' ||
      typeof parsed.email !== 'string' ||
      parsed.email.toLowerCase() !== ADMIN_EMAIL ||
      typeof parsed.exp !== 'number' ||
      Date.now() > parsed.exp
    ) {
      return null;
    }
    return { email: parsed.email };
  } catch {
    return null;
  }
}

function isPasscodeConfigured(): boolean {
  const envPass = (process.env.ADMIN_PASSCODE || '').trim();
  return envPass.length > 0 || claimedAdminHash !== null;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '100kb' }));

  app.get('/api/admin/status', (_req, res) => {
    res.json({
      configured: isPasscodeConfigured(),
      adminEmail: ADMIN_EMAIL,
    });
  });

  app.post('/api/admin/setup', (req, res) => {
    if (isPasscodeConfigured()) {
      res.status(409).json({
        error: 'Admin passcode is already configured.',
      });
      return;
    }

    const body = req.body as { email?: unknown; passcode?: unknown };
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const passcode = typeof body.passcode === 'string' ? body.passcode.trim() : '';

    if (email !== ADMIN_EMAIL) {
      res.status(403).json({
        error: `Admin setup is restricted to ${ADMIN_EMAIL}.`,
      });
      return;
    }

    if (passcode.length < 4 || passcode.length > 64) {
      res.status(400).json({
        error: 'Passcode must be between 4 and 64 characters.',
      });
      return;
    }

    claimedAdminHash = hashPasscode(passcode);
    const token = signAdminToken(ADMIN_EMAIL);
    res.json({ token, email: ADMIN_EMAIL });
  });

  app.post('/api/admin/login', (req, res) => {
    const body = req.body as { email?: unknown; passcode?: unknown };
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const passcode = typeof body.passcode === 'string' ? body.passcode.trim() : '';

    if (!isPasscodeConfigured()) {
      res.status(409).json({
        error: 'Admin passcode has not been set up yet.',
      });
      return;
    }

    if (email !== ADMIN_EMAIL) {
      res.status(401).json({
        error: 'Invalid admin email or passcode.',
      });
      return;
    }

    const envPass = (process.env.ADMIN_PASSCODE || '').trim();
    const isValid =
      envPass.length > 0
        ? verifyEnvPasscode(passcode, envPass)
        : claimedAdminHash !== null && verifyPasscodeConstantTime(passcode, claimedAdminHash);

    if (!isValid) {
      res.status(401).json({
        error: 'Invalid admin email or passcode.',
      });
      return;
    }

    const token = signAdminToken(ADMIN_EMAIL);
    res.json({ token, email: ADMIN_EMAIL });
  });

  app.get('/api/admin/session', (req, res) => {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    const verified = token ? verifyAdminToken(token) : null;
    if (!verified) {
      res.status(401).json({ authenticated: false });
      return;
    }
    res.json({ authenticated: true, email: verified.email });
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`WeCare Hospital server listening on port ${PORT}`);
  });
}

void startServer();
