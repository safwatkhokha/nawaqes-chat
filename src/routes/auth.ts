// ─── Auth Routes ────────────────────────────────────────────────────
import { Router, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import db from '../database/index.js';

const router = Router();
const JWT_SECRET = process.env.JWT_SECRET || 'nawaqes-chat-secret-key-2026';
const JWT_EXPIRES_IN = '7d';

interface JwtPayload { userId: string; email: string; }

export const authMiddleware = (req: Request, res: Response, next: any) => {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith('Bearer ')) {
    res.status(401).json({ error: 'يجب تسجيل الدخول أولاً' });
    return;
  }
  const token = authHeader.slice(7);
  try {
    const payload = jwt.verify(token, JWT_SECRET) as JwtPayload;
    (req as any).user = payload;
    next();
  } catch {
    res.status(401).json({ error: 'جلسة منتهية، سجل دخول مجدداً' });
  }
};

// POST /api/auth/register
router.post('/register', (req: Request, res: Response) => {
  const { name, email, password, phone } = req.body;
  if (!name || !email || !password) {
    res.status(400).json({ error: 'الاسم والبريد وكلمة المرور مطلوبة' });
    return;
  }
  if (password.length < 6) {
    res.status(400).json({ error: 'كلمة المرور يجب أن تكون 6 أحرف على الأقل' });
    return;
  }
  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
  if (existing) {
    res.status(409).json({ error: 'البريد الإلكتروني مستخدم بالفعل' });
    return;
  }
  const id = crypto.randomBytes(16).toString('hex');
  const hash = bcrypt.hashSync(password, 10);
  const avatar = `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(name)}&backgroundColor=b6e3f4,c0aede,d1d4f9,ffd5dc,ffdfbf`;
  db.prepare('INSERT INTO users (id, name, email, password_hash, avatar, phone) VALUES (?, ?, ?, ?, ?, ?)')
    .run(id, name, email, hash, avatar, phone || '');
  const token = jwt.sign({ userId: id, email }, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
  const user = db.prepare('SELECT id, name, email, avatar, phone, bio, is_online, last_seen, created_at FROM users WHERE id = ?').get(id);
  res.json({ user, token });
});

// POST /api/auth/login
router.post('/login', (req: Request, res: Response) => {
  const { email, password } = req.body;
  if (!email || !password) {
    res.status(400).json({ error: 'البريد وكلمة المرور مطلوبة' });
    return;
  }
  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email) as any;
  if (!user || !bcrypt.compareSync(password, user.password_hash)) {
    res.status(401).json({ error: 'بيانات الدخول غير صحيحة' });
    return;
  }
  db.prepare('UPDATE users SET is_online = 1, last_seen = datetime(\'now\') WHERE id = ?').run(user.id);
  const token = jwt.sign({ userId: user.id, email: user.email }, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
  const safeUser = db.prepare('SELECT id, name, email, avatar, phone, bio, is_online, last_seen, created_at FROM users WHERE id = ?').get(user.id);
  res.json({ user: safeUser, token });
});

// GET /api/auth/me
router.get('/me', authMiddleware, (req: Request, res: Response) => {
  const userId = (req as any).user.userId;
  const user = db.prepare('SELECT id, name, email, avatar, phone, bio, is_online, last_seen, created_at FROM users WHERE id = ?').get(userId);
  if (!user) {
    res.status(404).json({ error: 'المستخدم غير موجود' });
    return;
  }
  res.json({ user });
});

// GET /api/users/search?q=
router.get('/users/search', authMiddleware, (req: Request, res: Response) => {
  const q = (req.query.q as string || '').trim();
  if (q.length < 2) {
    res.json({ users: [] });
    return;
  }
  const userId = (req as any).user.userId;
  const users = db.prepare(`
    SELECT id, name, avatar, is_online, last_seen
    FROM users
    WHERE id != ? AND (name LIKE ? OR email LIKE ? OR phone LIKE ?)
    LIMIT 20
  `).all(userId, `%${q}%`, `%${q}%`, `%${q}%`);
  res.json({ users });
});

export default router;
