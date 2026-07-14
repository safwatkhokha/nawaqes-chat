// ─── Chat Routes ────────────────────────────────────────────────────
import { Router, Request, Response } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import db from '../database/index.js';
import { authMiddleware } from './auth.js';
import { backupFileToHF } from '../services/fileBackup.js';

const router = Router();

const PERSISTENT_DIR = fs.existsSync('/data') ? '/data' : path.resolve(process.cwd(), 'data');
const UPLOAD_DIR = path.join(PERSISTENT_DIR, 'uploads', 'chat');
if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOAD_DIR),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname) || '.jpg';
    cb(null, `${crypto.randomBytes(16).toString('hex')}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 50 * 1024 * 1024 }, // 50MB
  fileFilter: (_req, file, cb) => {
    const allowed = /^image\/|^video\/|^audio\/|^application\/pdf|^application\/zip|^application\/msword|^application\/vnd\.openxmlformats/;
    cb(null, allowed.test(file.mimetype));
  },
});

// GET /api/chat/contacts
router.get('/contacts', authMiddleware, (req: Request, res: Response) => {
  const userId = (req as any).user.userId;
  const contacts = db.prepare(`
    SELECT DISTINCT
      CASE WHEN sender_id = ? THEN receiver_id ELSE sender_id END as contact_id,
      u.name, u.avatar, u.is_online, u.last_seen
    FROM chat_messages cm
    JOIN users u ON u.id = CASE WHEN sender_id = ? THEN receiver_id ELSE sender_id END
    WHERE (sender_id = ? OR receiver_id = ?) AND deleted_for != 'everyone'
    ORDER BY (SELECT MAX(created_at) FROM chat_messages WHERE sender_id = u.id OR receiver_id = u.id) DESC
  `).all(userId, userId, userId, userId);

  const friends = db.prepare(`
    SELECT u.id as contact_id, u.name, u.avatar, u.is_online, u.last_seen
    FROM friendships f
    JOIN users u ON (u.id = f.addressee_id OR u.id = f.requester_id)
    WHERE (f.requester_id = ? OR f.addressee_id = ?) AND f.status = 'accepted' AND u.id != ?
  `).all(userId, userId, userId);

  const merged = new Map();
  [...contacts, ...friends].forEach((c: any) => {
    if (!merged.has(c.contact_id)) {
      const lastMsg = db.prepare(`
        SELECT text, message_type, image_url, created_at FROM chat_messages
        WHERE (sender_id = ? AND receiver_id = ?) OR (sender_id = ? AND receiver_id = ?)
        ORDER BY created_at DESC LIMIT 1
      `).get(userId, c.contact_id, c.contact_id, userId) as any;
      const unread = db.prepare(`
        SELECT COUNT(*) as count FROM chat_messages
        WHERE sender_id = ? AND receiver_id = ? AND is_read = 0 AND deleted_for != 'everyone'
      `).get(c.contact_id, userId) as any;
      merged.set(c.contact_id, {
        id: c.contact_id,
        name: c.name,
        avatar: c.avatar,
        isOnline: !!c.is_online,
        lastSeen: c.last_seen,
        lastMessage: lastMsg?.message_type === 'image' ? '📷 صورة' :
                     lastMsg?.message_type === 'voice' ? '🎤 رسالة صوتية' :
                     lastMsg?.message_type === 'file' ? '📎 ملف' :
                     lastMsg?.text || '',
        lastMessageType: lastMsg?.message_type || 'text',
        lastTime: lastMsg?.created_at || '',
        unread: unread?.count || 0,
      });
    }
  });

  res.json(Array.from(merged.values()));
});

// GET /api/chat/messages/:contactId
router.get('/messages/:contactId', authMiddleware, (req: Request, res: Response) => {
  const userId = (req as any).user.userId;
  const { contactId } = req.params;
  const limit = parseInt(req.query.limit as string) || 50;

  const messages = db.prepare(`
    SELECT * FROM chat_messages
    WHERE (sender_id = ? AND receiver_id = ?) OR (sender_id = ? AND receiver_id = ?)
    AND deleted_for != ?
    ORDER BY created_at DESC LIMIT ?
  `).all(userId, contactId, contactId, userId, userId as any, limit).reverse();

  // Mark as read
  db.prepare('UPDATE chat_messages SET is_read = 1 WHERE sender_id = ? AND receiver_id = ? AND is_read = 0')
    .run(contactId, userId);

  res.json(messages);
});

// POST /api/chat/send
router.post('/send', authMiddleware, (req: Request, res: Response) => {
  const userId = (req as any).user.userId;
  const { receiverId, text, messageType, imageUrl, voiceUrl, voiceDuration, replyToId, fileUrl, fileName, fileSize, fileMimetype } = req.body;

  if (!receiverId) {
    res.status(400).json({ error: 'المستلم مطلوب' });
    return;
  }

  const id = crypto.randomBytes(16).toString('hex');
  db.prepare(`
    INSERT INTO chat_messages (id, sender_id, receiver_id, text, message_type, image_url, voice_url, voice_duration, file_url, file_name, file_size, file_mimetype, reply_to_id)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id, userId, receiverId,
    text || '',
    messageType || 'text',
    imageUrl || '',
    voiceUrl || '',
    voiceDuration || 0,
    fileUrl || '',
    fileName || '',
    fileSize || 0,
    fileMimetype || '',
    replyToId || null
  );

  const message = db.prepare('SELECT * FROM chat_messages WHERE id = ?').get(id);

  // Emit via WebSocket
  try {
    const wsManager = (req.app.locals as any).wsManager;
    if (wsManager) {
      wsManager.emitToUser(receiverId, 'chat_message', message);
    }
  } catch {}

  res.json(message);
});

// POST /api/chat/upload-image
router.post('/upload-image', authMiddleware, upload.single('image'), (req: Request, res: Response) => {
  if (!req.file) {
    res.status(400).json({ error: 'لم يتم رفع أي ملف' });
    return;
  }
  const url = `/uploads/chat/${req.file.filename}`;
  backupFileToHF(req.file.path);
  res.json({ url, filename: req.file.filename });
});

// POST /api/chat/upload-voice
router.post('/upload-voice', authMiddleware, upload.single('voice'), (req: Request, res: Response) => {
  if (!req.file) {
    res.status(400).json({ error: 'لم يتم رفع أي ملف' });
    return;
  }
  const url = `/uploads/chat/${req.file.filename}`;
  backupFileToHF(req.file.path);
  res.json({ url, filename: req.file.filename });
});

// POST /api/chat/upload-file
router.post('/upload-file', authMiddleware, upload.single('file'), (req: Request, res: Response) => {
  if (!req.file) {
    res.status(400).json({ error: 'لم يتم رفع أي ملف' });
    return;
  }
  const url = `/uploads/chat/${req.file.filename}`;
  backupFileToHF(req.file.path);
  res.json({
    url,
    filename: req.file.filename,
    size: req.file.size,
    mimeType: req.file.mimetype,
  });
});

// POST /api/chat/messages/:messageId/react
router.post('/messages/:messageId/react', authMiddleware, (req: Request, res: Response) => {
  const userId = (req as any).user.userId;
  const { messageId } = req.params;
  const { emoji } = req.body;

  const msg = db.prepare('SELECT reactions FROM chat_messages WHERE id = ?').get(messageId) as any;
  if (!msg) {
    res.status(404).json({ error: 'الرسالة غير موجودة' });
    return;
  }

  let reactions: Record<string, string> = {};
  try { reactions = JSON.parse(msg.reactions || '{}'); } catch {}
  if (reactions[userId] === emoji) {
    delete reactions[userId];
  } else {
    reactions[userId] = emoji;
  }

  db.prepare('UPDATE chat_messages SET reactions = ? WHERE id = ?')
    .run(JSON.stringify(reactions), messageId);

  res.json({ message: 'تم', reactions });
});

// PUT /api/chat/messages/:messageId
router.put('/messages/:messageId', authMiddleware, (req: Request, res: Response) => {
  const userId = (req as any).user.userId;
  const { messageId } = req.params;
  const { text } = req.body;

  const msg = db.prepare('SELECT sender_id FROM chat_messages WHERE id = ?').get(messageId) as any;
  if (!msg || msg.sender_id !== userId) {
    res.status(403).json({ error: 'غير مصرح' });
    return;
  }

  db.prepare('UPDATE chat_messages SET text = ?, is_edited = 1, updated_at = datetime(\'now\') WHERE id = ?')
    .run(text, messageId);

  const updated = db.prepare('SELECT * FROM chat_messages WHERE id = ?').get(messageId);
  res.json(updated);
});

// DELETE /api/chat/messages/:messageId
router.delete('/messages/:messageId', authMiddleware, (req: Request, res: Response) => {
  const userId = (req as any).user.userId;
  const { messageId } = req.params;
  const { forEveryone } = req.query;

  const msg = db.prepare('SELECT sender_id FROM chat_messages WHERE id = ?').get(messageId) as any;
  if (!msg) {
    res.status(404).json({ error: 'الرسالة غير موجودة' });
    return;
  }

  if (forEveryone === 'true' && msg.sender_id === userId) {
    db.prepare('UPDATE chat_messages SET deleted_for = \'everyone\', text = \'\', image_url = \'\', voice_url = \'\' WHERE id = ?').run(messageId);
  } else {
    db.prepare('UPDATE chat_messages SET deleted_for = ? WHERE id = ?').run(userId, messageId);
  }

  res.json({ message: 'تم الحذف' });
});

// POST /api/chat/friend-request/:userId
router.post('/friend-request/:userId', authMiddleware, (req: Request, res: Response) => {
  const userId = (req as any).user.userId;
  const { userId: targetId } = req.params;

  if (userId === targetId) {
    res.status(400).json({ error: 'لا يمكن إضافة نفسك' });
    return;
  }

  try {
    db.prepare('INSERT INTO friendships (requester_id, addressee_id, status) VALUES (?, ?, \'pending\')')
      .run(userId, targetId);
    res.json({ message: 'تم إرسال طلب الصداقة' });
  } catch {
    res.status(409).json({ error: 'طلب صداقة موجود بالفعل' });
  }
});

// POST /api/chat/friend-request/:userId/accept
router.post('/friend-request/:userId/accept', authMiddleware, (req: Request, res: Response) => {
  const userId = (req as any).user.userId;
  const { userId: requesterId } = req.params;

  db.prepare('UPDATE friendships SET status = \'accepted\' WHERE requester_id = ? AND addressee_id = ?')
    .run(requesterId, userId);

  res.json({ message: 'تم قبول طلب الصداقة' });
});

// GET /api/chat/friends
router.get('/friends', authMiddleware, (req: Request, res: Response) => {
  const userId = (req as any).user.userId;
  const friends = db.prepare(`
    SELECT u.id, u.name, u.avatar, u.is_online, u.last_seen, f.status
    FROM friendships f
    JOIN users u ON (u.id = f.requester_id OR u.id = f.addressee_id)
    WHERE (f.requester_id = ? OR f.addressee_id = ?) AND u.id != ?
    ORDER BY f.created_at DESC
  `).all(userId, userId, userId);
  res.json({ friends });
});

export default router;
