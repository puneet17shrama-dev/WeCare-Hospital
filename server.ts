import 'dotenv/config';
import crypto from 'node:crypto';
import express, { NextFunction, Request, Response } from 'express';

const parsedPort = Number(process.env.PORT);
const PORT = Number.isFinite(parsedPort) && parsedPort > 0 ? parsedPort : 3000;
const IS_PRODUCTION = process.env.NODE_ENV === 'production';
const ADMIN_EMAIL = (process.env.ADMIN_EMAIL || 'puneet17shrama@gmail.com').trim().toLowerCase();
const SESSION_SECRET =
  (process.env.ADMIN_SESSION_SECRET || '').trim() || crypto.randomBytes(32).toString('hex');

interface StoredAdminHash {
  salt: string;
  hash: string;
}

// In-memory first-run claimed passcode hash (overridden whenever process.env.ADMIN_PASSCODE is set)
let claimedAdminHash: StoredAdminHash | null = null;

function normalizeOrigin(origin: string): string {
  return origin.trim().replace(/\/+$/, '');
}

function buildAllowedOrigins(): Set<string> {
  const origins = new Set<string>([
    'http://localhost:3000',
    'http://127.0.0.1:3000',
    'http://localhost:5173',
    'http://127.0.0.1:5173',
    'http://localhost:4173',
    'http://127.0.0.1:4173',
  ]);

  const rawFrontendUrls = process.env.FRONTEND_URL || '';
  for (const entry of rawFrontendUrls.split(',')) {
    const normalized = normalizeOrigin(entry);
    if (normalized) {
      origins.add(normalized);
    }
  }

  const appUrl = normalizeOrigin(process.env.APP_URL || '');
  if (appUrl) {
    origins.add(appUrl);
  }

  return origins;
}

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

function getAuthMode(): 'env' | 'memory' | 'unconfigured' {
  const envPass = (process.env.ADMIN_PASSCODE || '').trim();
  if (envPass.length > 0) return 'env';
  if (claimedAdminHash !== null) return 'memory';
  return 'unconfigured';
}

function isPasscodeConfigured(): boolean {
  return getAuthMode() !== 'unconfigured';
}

async function startServer() {
  const app = express();
  const allowedOrigins = buildAllowedOrigins();

  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(express.json({ limit: '100kb' }));

  // CORS middleware for split Vercel frontend + Render backend & local development
  app.use((req: Request, res: Response, next: NextFunction) => {
    const originHeader = req.headers.origin;
    if (!originHeader) {
      if (req.method === 'OPTIONS') {
        res.status(204).end();
        return;
      }
      next();
      return;
    }

    const normalizedOrigin = normalizeOrigin(originHeader);
    const isAllowed = allowedOrigins.has(normalizedOrigin);

    if (isAllowed) {
      res.setHeader('Access-Control-Allow-Origin', originHeader);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
      res.setHeader('Access-Control-Max-Age', '86400');
    }

    if (req.method === 'OPTIONS') {
      if (!isAllowed) {
        res.status(403).json({ error: 'Origin not allowed by CORS policy.' });
        return;
      }
      res.status(204).end();
      return;
    }

    if (!isAllowed && req.path.startsWith('/api/')) {
      res.status(403).json({ error: 'Origin not allowed by CORS policy.' });
      return;
    }

    next();
  });

  app.get('/api/health', (_req: Request, res: Response) => {
    res.status(200).json({
      ok: true,
      status: 'healthy',
      service: 'wecare-hospital-backend',
      environment: IS_PRODUCTION ? 'production' : 'development',
      timestamp: new Date().toISOString(),
    });
  });

  app.get('/api/admin/status', (_req: Request, res: Response) => {
    res.status(200).json({
      configured: isPasscodeConfigured(),
      mode: getAuthMode(),
      adminEmail: ADMIN_EMAIL,
    });
  });

  app.post('/api/admin/setup', (req: Request, res: Response) => {
    if (isPasscodeConfigured()) {
      res.status(409).json({
        error: 'Admin passcode is already configured.',
      });
      return;
    }

    const body = (req.body ?? {}) as { email?: unknown; passcode?: unknown };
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
    res.status(200).json({ token, email: ADMIN_EMAIL });
  });

  app.post('/api/admin/login', (req: Request, res: Response) => {
    const body = (req.body ?? {}) as { email?: unknown; passcode?: unknown };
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
    res.status(200).json({ token, email: ADMIN_EMAIL });
  });

  app.get('/api/admin/session', (req: Request, res: Response) => {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    const verified = token ? verifyAdminToken(token) : null;
    if (!verified) {
      res.status(401).json({ authenticated: false });
      return;
    }
    res.status(200).json({ authenticated: true, email: verified.email });
  });

  // Unknown API routes always return JSON 404
  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  if (!IS_PRODUCTION) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    // Separate production backend on Render does not serve the Vite frontend
    app.get('/', (_req: Request, res: Response) => {
      res.status(200).json({
        ok: true,
        service: 'wecare-hospital-backend',
        message: 'WeCare Hospital API server is running.',
        health: '/api/health',
      });
    });

    app.use((_req: Request, res: Response) => {
      res.status(404).json({
        error: 'Route not found on API server. Access the frontend application via Vercel.',
      });
    });
  }

  // Safe Express error handler (never leaks stack traces or secrets)
  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof SyntaxError && 'status' in err && (err as { status?: number }).status === 400) {
      res.status(400).json({ error: 'Invalid JSON request body.' });
      return;
    }
    console.error('Unhandled server error:', err instanceof Error ? err.message : 'Unknown error');
    res.status(500).json({ error: 'Internal server error.' });
  });

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`WeCare Hospital server listening on 0.0.0.0:${PORT} (${IS_PRODUCTION ? 'production' : 'development'})`);
    if (IS_PRODUCTION) {
      if (!(process.env.FRONTEND_URL || '').trim()) {
        console.warn('Notice: FRONTEND_URL is not set. Set FRONTEND_URL to your Vercel domain for production CORS.');
      }
      if (!(process.env.ADMIN_PASSCODE || '').trim()) {
        console.warn('Notice: ADMIN_PASSCODE is not set. Falling back to ephemeral first-run setup.');
      }
      if (!(process.env.ADMIN_SESSION_SECRET || '').trim()) {
        console.warn('Notice: ADMIN_SESSION_SECRET is not set. Admin sessions will reset on server restart.');
      }
    }
  });
}

void startServer();
