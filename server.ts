import express, { Request, Response } from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

interface AuthEvent {
  id: string;
  type: 'register' | 'login' | 'profile_update' | 'password_change';
  label: string;
  timestamp: string;
}

interface StoredUser {
  id: string;
  name: string;
  phone: string;
  email: string;
  passwordHash: string;
  createdAt: string;
  lastLoginAt: string;
  events: AuthEvent[];
}

interface StoredSession {
  token: string;
  userId: string;
  createdAt: string;
  expiresAt: string;
}

interface AuthStoreData {
  users: StoredUser[];
  sessions: StoredSession[];
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_PATH = path.join(DATA_DIR, 'auth-store.json');
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days

function ensureStoreFile(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(STORE_PATH)) {
    const initial: AuthStoreData = { users: [], sessions: [] };
    fs.writeFileSync(STORE_PATH, JSON.stringify(initial, null, 2), 'utf8');
  }
}

function readStore(): AuthStoreData {
  ensureStoreFile();
  try {
    const raw = fs.readFileSync(STORE_PATH, 'utf8');
    const parsed = JSON.parse(raw) as Partial<AuthStoreData>;
    return {
      users: Array.isArray(parsed.users) ? parsed.users : [],
      sessions: Array.isArray(parsed.sessions) ? parsed.sessions : [],
    };
  } catch {
    return { users: [], sessions: [] };
  }
}

function writeStore(data: AuthStoreData): void {
  ensureStoreFile();
  const now = Date.now();
  const cleaned: AuthStoreData = {
    users: data.users,
    sessions: data.sessions.filter((s) => new Date(s.expiresAt).getTime() > now),
  };
  fs.writeFileSync(STORE_PATH, JSON.stringify(cleaned, null, 2), 'utf8');
}

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const storedBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(derived, storedBuf);
}

function sanitizeUser(user: StoredUser) {
  return {
    id: user.id,
    name: user.name,
    phone: user.phone,
    email: user.email,
    createdAt: user.createdAt,
    lastLoginAt: user.lastLoginAt,
    events: user.events,
  };
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
}

function normalizePhone(phone: string): string {
  return phone.trim().replace(/\s+/g, ' ');
}

function isValidPhone(phone: string): boolean {
  const digits = phone.replace(/\D/g, '');
  return digits.length >= 7 && digits.length <= 16;
}

function extractBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  const token = header.slice('Bearer '.length).trim();
  return token.length > 0 ? token : null;
}

function findAuthenticatedUser(req: Request, store: AuthStoreData): { user: StoredUser; token: string } | null {
  const token = extractBearerToken(req);
  if (!token) return null;
  const now = Date.now();
  const session = store.sessions.find(
    (s) => s.token === token && new Date(s.expiresAt).getTime() > now,
  );
  if (!session) return null;
  const user = store.users.find((u) => u.id === session.userId);
  if (!user) return null;
  return { user, token };
}

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  app.use(express.json({ limit: '64kb' }));

  app.post('/api/auth/register', (req: Request, res: Response) => {
    const rawName = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    const rawPhone = typeof req.body?.phone === 'string' ? normalizePhone(req.body.phone) : '';
    const rawEmail = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const rawPassword = typeof req.body?.password === 'string' ? req.body.password : '';

    if (rawName.length < 2 || rawName.length > 100) {
      res.status(400).json({ error: 'Укажите имя (от 2 до 100 символов).' });
      return;
    }
    if (!isValidPhone(rawPhone)) {
      res.status(400).json({ error: 'Укажите корректный номер телефона (от 7 до 16 цифр).' });
      return;
    }
    if (!isValidEmail(rawEmail) || rawEmail.length > 160) {
      res.status(400).json({ error: 'Укажите корректный адрес электронной почты.' });
      return;
    }
    if (rawPassword.length < 6 || rawPassword.length > 128) {
      res.status(400).json({ error: 'Пароль должен содержать от 6 до 128 символов.' });
      return;
    }

    const store = readStore();
    const existing = store.users.find((u) => u.email === rawEmail);
    if (existing) {
      res.status(409).json({ error: 'Пользователь с таким email уже зарегистрирован.' });
      return;
    }

    const nowIso = new Date().toISOString();
    const newUser: StoredUser = {
      id: `USR-${crypto.randomBytes(4).toString('hex').toUpperCase()}`,
      name: rawName,
      phone: rawPhone,
      email: rawEmail,
      passwordHash: hashPassword(rawPassword),
      createdAt: nowIso,
      lastLoginAt: nowIso,
      events: [
        {
          id: crypto.randomUUID(),
          type: 'register',
          label: 'Регистрация аккаунта и вход в систему',
          timestamp: nowIso,
        },
      ],
    };

    const token = crypto.randomBytes(32).toString('hex');
    const session: StoredSession = {
      token,
      userId: newUser.id,
      createdAt: nowIso,
      expiresAt: new Date(Date.now() + SESSION_TTL_MS).toISOString(),
    };

    store.users.push(newUser);
    store.sessions.push(session);
    writeStore(store);

    res.status(201).json({
      token,
      user: sanitizeUser(newUser),
    });
  });

  app.post('/api/auth/login', (req: Request, res: Response) => {
    const rawEmail = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const rawPassword = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!isValidEmail(rawEmail) || rawPassword.length === 0) {
      res.status(400).json({ error: 'Введите email и пароль.' });
      return;
    }

    const store = readStore();
    const user = store.users.find((u) => u.email === rawEmail);
    if (!user || !verifyPassword(rawPassword, user.passwordHash)) {
      res.status(401).json({ error: 'Неверный email или пароль.' });
      return;
    }

    const nowIso = new Date().toISOString();
    user.lastLoginAt = nowIso;
    user.events = [
      {
        id: crypto.randomUUID(),
        type: 'login' as const,
        label: 'Вход по email и паролю',
        timestamp: nowIso,
      },
      ...user.events,
    ].slice(0, 20);

    const token = crypto.randomBytes(32).toString('hex');
    store.sessions.push({
      token,
      userId: user.id,
      createdAt: nowIso,
      expiresAt: new Date(Date.now() + SESSION_TTL_MS).toISOString(),
    });
    writeStore(store);

    res.json({
      token,
      user: sanitizeUser(user),
    });
  });

  app.get('/api/auth/me', (req: Request, res: Response) => {
    const store = readStore();
    const auth = findAuthenticatedUser(req, store);
    if (!auth) {
      res.status(401).json({ error: 'Сессия недействительна или истекла.' });
      return;
    }
    res.json({ user: sanitizeUser(auth.user) });
  });

  app.patch('/api/auth/profile', (req: Request, res: Response) => {
    const store = readStore();
    const auth = findAuthenticatedUser(req, store);
    if (!auth) {
      res.status(401).json({ error: 'Требуется авторизация.' });
      return;
    }

    const rawName = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    const rawPhone = typeof req.body?.phone === 'string' ? normalizePhone(req.body.phone) : '';

    if (rawName.length < 2 || rawName.length > 100) {
      res.status(400).json({ error: 'Укажите имя (от 2 до 100 символов).' });
      return;
    }
    if (!isValidPhone(rawPhone)) {
      res.status(400).json({ error: 'Укажите корректный номер телефона (от 7 до 16 цифр).' });
      return;
    }

    const nowIso = new Date().toISOString();
    auth.user.name = rawName;
    auth.user.phone = rawPhone;
    auth.user.events = [
      {
        id: crypto.randomUUID(),
        type: 'profile_update' as const,
        label: 'Обновлены имя и номер телефона',
        timestamp: nowIso,
      },
      ...auth.user.events,
    ].slice(0, 20);

    writeStore(store);
    res.json({ user: sanitizeUser(auth.user) });
  });

  app.post('/api/auth/password', (req: Request, res: Response) => {
    const store = readStore();
    const auth = findAuthenticatedUser(req, store);
    if (!auth) {
      res.status(401).json({ error: 'Требуется авторизация.' });
      return;
    }

    const currentPassword = typeof req.body?.currentPassword === 'string' ? req.body.currentPassword : '';
    const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';

    if (!verifyPassword(currentPassword, auth.user.passwordHash)) {
      res.status(400).json({ error: 'Текущий пароль указан неверно.' });
      return;
    }
    if (newPassword.length < 6 || newPassword.length > 128) {
      res.status(400).json({ error: 'Новый пароль должен содержать от 6 до 128 символов.' });
      return;
    }

    const nowIso = new Date().toISOString();
    auth.user.passwordHash = hashPassword(newPassword);
    auth.user.events = [
      {
        id: crypto.randomUUID(),
        type: 'password_change' as const,
        label: 'Пароль успешно изменён',
        timestamp: nowIso,
      },
      ...auth.user.events,
    ].slice(0, 20);

    writeStore(store);
    res.json({ user: sanitizeUser(auth.user) });
  });

  app.post('/api/auth/logout', (req: Request, res: Response) => {
    const token = extractBearerToken(req);
    if (token) {
      const store = readStore();
      store.sessions = store.sessions.filter((s) => s.token !== token);
      writeStore(store);
    }
    res.json({ ok: true });
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
