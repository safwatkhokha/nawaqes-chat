// ─── Database Setup (better-sqlite3 + SQLite) ────────────────────────
import Database from 'better-sqlite3';
import path from 'path';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import fs from 'fs';

const PERSISTENT_DIR = fs.existsSync('/data') ? '/data' : path.resolve(process.cwd(), 'data');
const DB_PATH = path.resolve(PERSISTENT_DIR, 'nawaqes-chat.db');

const dataDir = path.dirname(DB_PATH);
if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });

console.log(`[DB] Database path: ${DB_PATH}`);

const db = new Database(DB_PATH);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');
db.pragma('busy_timeout = 5000');
db.pragma('synchronous = NORMAL');

// ─── Schema ──────────────────────────────────────────────────────────
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    avatar TEXT DEFAULT '',
    phone TEXT DEFAULT '',
    bio TEXT DEFAULT '',
    is_online INTEGER DEFAULT 0,
    last_seen TEXT DEFAULT (datetime('now')),
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS chat_messages (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
    sender_id TEXT NOT NULL REFERENCES users(id),
    receiver_id TEXT REFERENCES users(id),
    text TEXT NOT NULL DEFAULT '',
    message_type TEXT DEFAULT 'text',
    image_url TEXT DEFAULT '',
    voice_url TEXT DEFAULT '',
    voice_duration REAL DEFAULT 0,
    file_url TEXT DEFAULT '',
    file_name TEXT DEFAULT '',
    file_size INTEGER DEFAULT 0,
    file_mimetype TEXT DEFAULT '',
    reply_to_id TEXT,
    reactions TEXT DEFAULT '{}',
    deleted_for TEXT DEFAULT '',
    is_read INTEGER DEFAULT 0,
    delivered INTEGER DEFAULT 0,
    is_edited INTEGER DEFAULT 0,
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS friendships (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
    requester_id TEXT NOT NULL REFERENCES users(id),
    addressee_id TEXT NOT NULL REFERENCES users(id),
    status TEXT DEFAULT 'pending',
    created_at TEXT DEFAULT (datetime('now')),
    UNIQUE(requester_id, addressee_id)
  );

  CREATE TABLE IF NOT EXISTS blocked_users (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
    blocker_id TEXT NOT NULL REFERENCES users(id),
    blocked_id TEXT NOT NULL REFERENCES users(id),
    created_at TEXT DEFAULT (datetime('now')),
    UNIQUE(blocker_id, blocked_id)
  );

  CREATE INDEX IF NOT EXISTS idx_chat_sender ON chat_messages(sender_id);
  CREATE INDEX IF NOT EXISTS idx_chat_receiver ON chat_messages(receiver_id);
  CREATE INDEX IF NOT EXISTS idx_friendships_requester ON friendships(requester_id);
  CREATE INDEX IF NOT EXISTS idx_friendships_addressee ON friendships(addressee_id);
  CREATE INDEX IF NOT EXISTS idx_users_online ON users(is_online);
`);

// ─── Seed admin user ────────────────────────────────────────────────
const adminExists = db.prepare("SELECT id FROM users WHERE email = ?").get('admin@nawaqes.chat');
if (!adminExists) {
  const adminId = crypto.randomBytes(16).toString('hex');
  const hash = bcrypt.hashSync('Admin123!', 10);
  db.prepare('INSERT INTO users (id, name, email, password_hash, avatar, phone) VALUES (?, ?, ?, ?, ?, ?)')
    .run(adminId, 'مدير نواقص', 'admin@nawaqes.chat', hash, '', '01000000000');
  console.log('[DB] ✅ Admin user created: admin@nawaqes.chat / Admin123!');
}

export default db;
