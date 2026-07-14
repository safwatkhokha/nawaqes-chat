// ─── Nawaqes Chat — iMessage Style with Gold/Black Luxury Theme ────
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Send, Search, Plus, ArrowRight, LogOut, Phone, Video,
  Image as ImageIcon, Camera, Mic, X, Check, CheckCheck,
  MoreVertical, Trash2, Reply, Edit, Smile, Paperclip,
  Users, Star, MessageCircle, Loader2, User, ChevronLeft,
} from 'lucide-react';
import { useAuth } from './contexts/AuthContext';
import { useWebSocket } from './hooks/useWebSocket';
import { api } from './api';

// ─── Theme ──────────────────────────────────────────────────────────
const THEME = {
  dark: {
    bg: '#0B0F19',
    bgSecondary: '#11151F',
    card: '#1A1F2E',
    border: '#2A2F3E',
    text: '#F0F4F8',
    textMuted: '#8B92A0',
    accent: '#FFD700',
    accentGradient: 'linear-gradient(135deg, #FFD700, #FFA500)',
    bubbleSent: 'linear-gradient(135deg, #FFD700, #FFA500)',
    bubbleSentText: '#1A1A2E',
    bubbleReceived: '#2A2F3E',
    bubbleReceivedText: '#F0F4F8',
    online: '#22C55E',
    input: '#11151F',
  },
};

type Theme = typeof THEME.dark;

// ─── Types ──────────────────────────────────────────────────────────
interface Contact {
  id: string;
  name: string;
  avatar: string;
  isOnline: boolean;
  lastSeen: string;
  lastMessage: string;
  lastMessageType: string;
  lastTime: string;
  unread: number;
}

interface Message {
  id: string;
  sender_id: string;
  receiver_id: string;
  text: string;
  message_type: string;
  image_url: string;
  voice_url: string;
  voice_duration: number;
  created_at: string;
  is_read: number;
  is_edited: number;
  deleted_for: string;
  reactions: string;
}

// ─── Helper: format time ───────────────────────────────────────────
function formatTime(iso: string): string {
  if (!iso) return '';
  const date = new Date(iso.includes('T') ? iso : iso.replace(' ', 'T'));
  const now = new Date();
  const diff = now.getTime() - date.getTime();
  const mins = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);
  if (mins < 1) return 'الآن';
  if (mins < 60) return `${mins}د`;
  if (hours < 24) return `${hours}س`;
  if (days < 7) return `${days}ي`;
  return date.toLocaleDateString('ar-EG', { day: 'numeric', month: 'short' });
}

function getFullUrl(url: string): string {
  if (!url) return '';
  if (url.startsWith('http')) return url;
  return `${window.location.origin}${url}`;
}

// ─── Login Screen ───────────────────────────────────────────────────
const LoginScreen: React.FC = () => {
  const { login, register } = useAuth();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (mode === 'login') {
        await login(email, password);
      } else {
        await register(name, email, password, phone);
      }
    } catch (err: any) {
      setError(err.message);
    }
    setLoading(false);
  };

  const theme = THEME.dark;

  return (
    <div style={{
      minHeight: '100dvh', display: 'flex', flexDirection: 'column',
      alignItems: 'center', justifyContent: 'center',
      background: `radial-gradient(ellipse at top, ${theme.bgSecondary}, ${theme.bg})`,
      padding: 20, color: theme.text,
    }}>
      {/* Logo */}
      <motion.div
        initial={{ scale: 0, rotate: -180 }}
        animate={{ scale: 1, rotate: 0 }}
        transition={{ type: 'spring', stiffness: 200, damping: 15 }}
        style={{
          width: 100, height: 100, borderRadius: 28,
          background: theme.accentGradient,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: 56, fontWeight: 900, color: theme.bg,
          boxShadow: '0 20px 60px rgba(255, 215, 0, 0.3)',
          marginBottom: 24,
        }}
      >
        N
      </motion.div>

      <motion.h1
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        style={{ fontSize: 28, fontWeight: 800, marginBottom: 8 }}
      >
        نواقص دردشة
      </motion.h1>
      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.3 }}
        style={{ color: theme.textMuted, fontSize: 14, marginBottom: 32 }}
      >
        تطبيق المحادثات الفاخر
      </motion.p>

      {/* Form */}
      <motion.form
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
        onSubmit={handleSubmit}
        style={{
          width: '100%', maxWidth: 380, display: 'flex', flexDirection: 'column', gap: 14,
        }}
      >
        {mode === 'register' && (
          <input
            type="text" placeholder="الاسم" value={name}
            onChange={e => setName(e.target.value)} required
            style={inputStyle(theme)}
          />
        )}
        <input
          type="email" placeholder="البريد الإلكتروني" value={email}
          onChange={e => setEmail(e.target.value)} required
          style={inputStyle(theme)}
        />
        <input
          type="password" placeholder="كلمة المرور" value={password}
          onChange={e => setPassword(e.target.value)} required
          style={inputStyle(theme)}
        />
        {mode === 'register' && (
          <input
            type="tel" placeholder="رقم الهاتف (اختياري)" value={phone}
            onChange={e => setPhone(e.target.value)}
            style={inputStyle(theme)}
          />
        )}

        {error && (
          <div style={{
            background: 'rgba(239, 68, 68, 0.1)', color: '#EF4444',
            padding: '10px 14px', borderRadius: 12, fontSize: 13,
          }}>
            {error}
          </div>
        )}

        <button
          type="submit" disabled={loading}
          style={{
            padding: '14px', borderRadius: 14, border: 'none',
            background: theme.accentGradient, color: theme.bg,
            fontSize: 16, fontWeight: 700, cursor: 'pointer',
            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
            opacity: loading ? 0.6 : 1,
          }}
        >
          {loading ? <Loader2 size={20} className="animate-spin" /> :
            mode === 'login' ? 'تسجيل الدخول' : 'إنشاء حساب'}
        </button>

        <button
          type="button"
          onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError(''); }}
          style={{
            background: 'none', border: 'none', color: theme.accent,
            fontSize: 14, cursor: 'pointer', padding: 8,
          }}
        >
          {mode === 'login' ? 'ليس لديك حساب؟ إنشاء حساب' : 'لديك حساب؟ تسجيل الدخول'}
        </button>
      </motion.form>

      <div style={{ marginTop: 24, fontSize: 11, color: theme.textMuted, textAlign: 'center' }}>
        حساب تجريبي: admin@nawaqes.chat / Admin123!
      </div>
    </div>
  );
};

const inputStyle = (theme: Theme): React.CSSProperties => ({
  width: '100%', padding: '14px 16px', borderRadius: 14,
  background: theme.input, border: `1px solid ${theme.border}`,
  color: theme.text, fontSize: 15, fontFamily: 'inherit', outline: 'none',
});

// ─── Contact List ───────────────────────────────────────────────────
const ContactList: React.FC<{
  contacts: Contact[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  onLogout: () => void;
  onSearch: () => void;
  theme: Theme;
  loading: boolean;
}> = ({ contacts, selectedId, onSelect, onLogout, onSearch, theme, loading }) => {
  const [search, setSearch] = useState('');

  const filtered = contacts.filter(c =>
    !search || c.name.toLowerCase().includes(search.toLowerCase()) ||
    c.lastMessage.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <motion.div
      initial={{ x: 0 }}
      animate={{ x: selectedId ? '-100%' : 0 }}
      transition={{ type: 'spring', stiffness: 300, damping: 30 }}
      style={{
        position: 'absolute', top: 0, right: 0, bottom: 0, width: '100%',
        display: 'flex', flexDirection: 'column', background: theme.bg,
      }}
    >
      {/* Header */}
      <div style={{
        padding: '16px 20px 12px', display: 'flex', alignItems: 'center', gap: 12,
        background: theme.bgSecondary, borderBottom: `1px solid ${theme.border}`,
      }}>
        <div style={{
          width: 40, height: 40, borderRadius: 12,
          background: theme.accentGradient,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: 22, fontWeight: 900, color: theme.bg,
        }}>N</div>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 18, fontWeight: 800 }}>نواقص دردشة</div>
          <div style={{ fontSize: 11, color: theme.textMuted }}>{contacts.length} محادثة</div>
        </div>
        <button onClick={onSearch} style={iconBtn(theme)} title="بحث">
          <Search size={22} color={theme.accent} />
        </button>
        <button onClick={onLogout} style={iconBtn(theme)} title="خروج">
          <LogOut size={20} color={theme.textMuted} />
        </button>
      </div>

      {/* Search */}
      <div style={{ padding: '12px 16px' }}>
        <div style={{
          display: 'flex', alignItems: 'center', gap: 10,
          background: theme.input, borderRadius: 24, padding: '12px 16px',
        }}>
          <Search size={18} color={theme.textMuted} />
          <input
            type="text" placeholder="بحث في المحادثات..." value={search}
            onChange={e => setSearch(e.target.value)}
            style={{
              flex: 1, background: 'none', border: 'none', outline: 'none',
              color: theme.text, fontSize: 14, fontFamily: 'inherit',
            }}
          />
          {search && (
            <button onClick={() => setSearch('')} style={{ background: 'none', border: 'none', cursor: 'pointer' }}>
              <X size={16} color={theme.textMuted} />
            </button>
          )}
        </div>
      </div>

      {/* Contacts */}
      <div style={{ flex: 1, overflowY: 'auto' }}>
        {loading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: 40 }}>
            <Loader2 size={32} className="animate-spin" color={theme.accent} />
          </div>
        ) : filtered.length === 0 ? (
          <div style={{ textAlign: 'center', padding: 60, color: theme.textMuted }}>
            <MessageCircle size={48} style={{ margin: '0 auto 12px', opacity: 0.3 }} />
            <div style={{ fontSize: 15, fontWeight: 600 }}>لا توجد محادثات</div>
            <div style={{ fontSize: 13, marginTop: 4 }}>ابدأ محادثة جديدة بالبحث</div>
          </div>
        ) : (
          filtered.map((c, i) => (
            <motion.div
              key={c.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.03 }}
              onClick={() => onSelect(c.id)}
              whileTap={{ scale: 0.98 }}
              style={{
                display: 'flex', alignItems: 'center', gap: 12,
                padding: '12px 16px', cursor: 'pointer',
                borderBottom: `1px solid ${theme.border}`,
              }}
            >
              {/* Avatar */}
              <div style={{ position: 'relative', flexShrink: 0 }}>
                <img
                  src={c.avatar} alt={c.name}
                  style={{
                    width: 54, height: 54, borderRadius: '50%',
                    objectFit: 'cover', background: theme.card,
                  }}
                  onError={(e) => {
                    e.currentTarget.src = `data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='54' height='54'><rect width='54' height='54' fill='%232A2F3E'/><text x='27' y='32' font-size='22' fill='%23FFD700' text-anchor='middle'>${c.name[0] || 'N'}</text></svg>`;
                  }}
                />
                {c.isOnline && (
                  <div style={{
                    position: 'absolute', bottom: 2, right: 2,
                    width: 13, height: 13, borderRadius: '50%',
                    background: theme.online, border: `2.5px solid ${theme.bg}`,
                  }} />
                )}
              </div>

              {/* Content */}
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontWeight: 700, fontSize: 15, color: theme.text, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {c.name}
                  </span>
                  <span style={{ fontSize: 11, color: c.unread > 0 ? theme.accent : theme.textMuted, fontWeight: c.unread > 0 ? 700 : 400 }}>
                    {formatTime(c.lastTime)}
                  </span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 3 }}>
                  <span style={{
                    fontSize: 13, color: theme.textMuted,
                    overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', flex: 1,
                  }}>
                    {c.lastMessage || 'لا توجد رسائل'}
                  </span>
                  {c.unread > 0 && (
                    <span style={{
                      background: theme.accent, color: theme.bg,
                      fontSize: 11, fontWeight: 700, borderRadius: 12,
                      padding: '2px 8px', minWidth: 22, textAlign: 'center', marginRight: 8,
                    }}>
                      {c.unread}
                    </span>
                  )}
                </div>
              </div>
            </motion.div>
          ))
        )}
      </div>
    </motion.div>
  );
};

const iconBtn = (theme: Theme): React.CSSProperties => ({
  background: 'none', border: 'none', cursor: 'pointer', padding: 8,
  display: 'flex', alignItems: 'center', justifyContent: 'center',
});

// ─── Chat Window ────────────────────────────────────────────────────
const ChatWindow: React.FC<{
  contact: Contact | null;
  messages: Message[];
  onBack: () => void;
  onSend: (text: string, type?: string, url?: string) => void;
  theme: Theme;
  userId: string;
  typing: boolean;
}> = ({ contact, messages, onBack, onSend, theme, userId, typing }) => {
  const [text, setText] = useState('');
  const [replyTo, setReplyTo] = useState<Message | null>(null);
  const [showEmoji, setShowEmoji] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const [recording, setRecording] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = () => {
    if (!text.trim()) return;
    onSend(text, 'text');
    setText('');
    setReplyTo(null);
  };

  const handleImageSelect = async (file: File) => {
    try {
      const result = await api.uploadImage(file) as any;
      onSend('', 'image', result.url);
    } catch (e: any) {
      alert(e.message);
    }
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream);
      audioChunksRef.current = [];
      mr.ondataavailable = e => { if (e.data.size > 0) audioChunksRef.current.push(e.data); };
      mr.onstop = async () => {
        const blob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        const file = new File([blob], `voice-${Date.now()}.webm`, { type: 'audio/webm' });
        try {
          const result = await api.uploadVoice(file) as any;
          onSend('', 'voice', result.url);
        } catch (e: any) {
          alert(e.message);
        }
        stream.getTracks().forEach(t => t.stop());
      };
      mr.start();
      mediaRecorderRef.current = mr;
      setRecording(true);
    } catch (e: any) {
      alert('لا يمكن الوصول للميكروفون');
    }
  };

  const stopRecording = () => {
    mediaRecorderRef.current?.stop();
    setRecording(false);
  };

  if (!contact) return null;

  return (
    <motion.div
      initial={{ x: '100%' }}
      animate={{ x: 0 }}
      exit={{ x: '100%' }}
      transition={{ type: 'spring', stiffness: 300, damping: 30 }}
      style={{
        position: 'absolute', top: 0, right: 0, bottom: 0, width: '100%',
        display: 'flex', flexDirection: 'column', background: theme.bg,
      }}
    >
      {/* Header */}
      <div style={{
        padding: '12px 16px', display: 'flex', alignItems: 'center', gap: 12,
        background: theme.bgSecondary, borderBottom: `1px solid ${theme.border}`,
      }}>
        <button onClick={onBack} style={iconBtn(theme)}>
          <ChevronLeft size={24} color={theme.accent} style={{ transform: 'scaleX(-1)' }} />
        </button>
        <div style={{ position: 'relative' }}>
          <img
            src={contact.avatar} alt={contact.name}
            style={{ width: 40, height: 40, borderRadius: '50%', objectFit: 'cover' }}
            onError={(e) => {
              e.currentTarget.src = `data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='40' height='40'><rect width='40' height='40' fill='%232A2F3E'/><text x='20' y='25' font-size='18' fill='%23FFD700' text-anchor='middle'>${contact.name[0] || 'N'}</text></svg>`;
            }}
          />
          {contact.isOnline && (
            <div style={{
              position: 'absolute', bottom: 0, right: 0,
              width: 10, height: 10, borderRadius: '50%',
              background: theme.online, border: `2px solid ${theme.bgSecondary}`,
            }} />
          )}
        </div>
        <div style={{ flex: 1 }}>
          <div style={{ fontWeight: 700, fontSize: 15 }}>{contact.name}</div>
          <div style={{ fontSize: 11, color: typing ? theme.accent : (contact.isOnline ? theme.online : theme.textMuted) }}>
            {typing ? '✍️ يكتب الآن…' : contact.isOnline ? 'متصل الآن' : `آخر ظهور ${formatTime(contact.lastSeen)}`}
          </div>
        </div>
        <button style={iconBtn(theme)} title="اتصال"><Phone size={20} color={theme.accent} /></button>
        <button style={iconBtn(theme)} title="فيديو"><Video size={20} color={theme.accent} /></button>
      </div>

      {/* Messages */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '16px 12px' }}>
        {messages.length === 0 ? (
          <div style={{ textAlign: 'center', padding: 40, color: theme.textMuted }}>
            <MessageCircle size={48} style={{ margin: '0 auto 12px', opacity: 0.3 }} />
            <div>ابدأ المحادثة الآن</div>
          </div>
        ) : (
          messages.map((msg, i) => {
            const mine = msg.sender_id === userId;
            const isDeleted = msg.deleted_for === 'everyone';
            return (
              <motion.div
                key={msg.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: Math.min(i * 0.02, 0.5) }}
                style={{
                  display: 'flex', justifyContent: mine ? 'flex-start' : 'flex-end',
                  marginBottom: 8,
                }}
              >
                <div style={{
                  maxWidth: '75%', padding: '10px 14px', borderRadius: 18,
                  background: isDeleted ? 'transparent' : (mine ? theme.bubbleSent : theme.bubbleReceived),
                  color: isDeleted ? theme.textMuted : (mine ? theme.bubbleSentText : theme.bubbleReceivedText),
                  border: isDeleted ? `1px dashed ${theme.border}` : 'none',
                  fontSize: 14, wordBreak: 'break-word',
                  borderBottomRightRadius: mine ? 4 : 18,
                  borderBottomLeftRadius: mine ? 18 : 4,
                }}>
                  {isDeleted ? (
                    <span style={{ fontStyle: 'italic', fontSize: 13 }}>🗑️ تم حذف هذه الرسالة</span>
                  ) : msg.message_type === 'image' && msg.image_url ? (
                    <img
                      src={getFullUrl(msg.image_url)}
                      alt="صورة"
                      style={{
                        width: '100%', maxWidth: 250, minHeight: 120,
                        borderRadius: 12, objectFit: 'cover', display: 'block',
                      }}
                      onError={(e) => {
                        const target = e.currentTarget;
                        if (!target.dataset.retried) {
                          target.dataset.retried = '1';
                          setTimeout(() => { target.src = getFullUrl(msg.image_url) + '?retry=' + Date.now(); }, 2000);
                        }
                      }}
                    />
                  ) : msg.message_type === 'voice' && msg.voice_url ? (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <Mic size={18} />
                      <audio controls src={getFullUrl(msg.voice_url)} style={{ height: 32 }} />
                    </div>
                  ) : (
                    <span>{msg.text}</span>
                  )}
                  {!isDeleted && (
                    <div style={{
                      fontSize: 10, marginTop: 4, opacity: 0.7,
                      display: 'flex', alignItems: 'center', gap: 4,
                      justifyContent: mine ? 'flex-start' : 'flex-end',
                    }}>
                      {msg.is_edited ? 'تم التعديل · ' : ''}
                      {formatTime(msg.created_at)}
                      {mine && (msg.is_read ? <CheckCheck size={12} /> : <Check size={12} />)}
                    </div>
                  )}
                </div>
              </motion.div>
            );
          })
        )}
        {typing && (
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 8 }}>
            <div style={{
              background: theme.bubbleReceived, padding: '12px 16px',
              borderRadius: 18, borderBottomLeftRadius: 4,
              display: 'flex', gap: 4,
            }}>
              <span className="typing-dot" style={{ width: 8, height: 8, borderRadius: '50%', background: theme.textMuted }} />
              <span className="typing-dot" style={{ width: 8, height: 8, borderRadius: '50%', background: theme.textMuted }} />
              <span className="typing-dot" style={{ width: 8, height: 8, borderRadius: '50%', background: theme.textMuted }} />
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div style={{
        padding: '8px 12px', display: 'flex', alignItems: 'flex-end', gap: 8,
        background: theme.bgSecondary, borderTop: `1px solid ${theme.border}`,
      }}>
        <input ref={fileInputRef} type="file" accept="image/*" style={{ display: 'none' }}
          onChange={e => { const f = e.target.files?.[0]; if (f) handleImageSelect(f); e.target.value = ''; }} />
        <input ref={cameraInputRef} type="file" accept="image/*" capture="environment" style={{ display: 'none' }}
          onChange={e => { const f = e.target.files?.[0]; if (f) handleImageSelect(f); e.target.value = ''; }} />

        {recording ? (
          <>
            <div style={{ flex: 1, padding: '12px 16px', borderRadius: 22, background: theme.input, color: '#EF4444', fontSize: 14, display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ width: 10, height: 10, borderRadius: '50%', background: '#EF4444', animation: 'pulse 1s infinite' }} />
              جاري التسجيل...
            </div>
            <button onClick={stopRecording} style={{
              width: 42, height: 42, borderRadius: '50%', border: 'none',
              background: '#EF4444', color: '#fff', cursor: 'pointer',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <Send size={18} style={{ transform: 'scaleX(-1)' }} />
            </button>
          </>
        ) : (
          <>
            <button onClick={() => fileInputRef.current?.click()} style={iconBtn(theme)} title="صورة">
              <ImageIcon size={22} color={theme.accent} />
            </button>
            <button onClick={() => cameraInputRef.current?.click()} style={iconBtn(theme)} title="كاميرا">
              <Camera size={22} color={theme.accent} />
            </button>
            <textarea
              value={text}
              onChange={e => setText(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); } }}
              placeholder="اكتب رسالة..."
              rows={1}
              style={{
                flex: 1, padding: '12px 16px', borderRadius: 22,
                background: theme.input, border: 'none', outline: 'none',
                color: theme.text, fontSize: 15, fontFamily: 'inherit',
                resize: 'none', maxHeight: 100,
              }}
            />
            {text.trim() ? (
              <button onClick={handleSend} style={{
                width: 42, height: 42, borderRadius: '50%', border: 'none',
                background: theme.accentGradient, color: theme.bg, cursor: 'pointer',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                boxShadow: '0 4px 12px rgba(255, 215, 0, 0.3)',
              }}>
                <Send size={18} style={{ transform: 'scaleX(-1)' }} />
              </button>
            ) : (
              <button onClick={startRecording} style={iconBtn(theme)} title="رسالة صوتية">
                <Mic size={22} color={theme.accent} />
              </button>
            )}
          </>
        )}
      </div>
    </motion.div>
  );
};

// ─── Search Modal ───────────────────────────────────────────────────
const SearchModal: React.FC<{
  onClose: () => void;
  onSelect: (userId: string, name: string) => void;
  theme: Theme;
}> = ({ onClose, onSelect, theme }) => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (query.length < 2) { setResults([]); return; }
    setLoading(true);
    const timer = setTimeout(async () => {
      try {
        const res = await api.searchUsers(query) as any;
        setResults(res.users || []);
      } catch {}
      setLoading(false);
    }, 300);
    return () => clearTimeout(timer);
  }, [query]);

  return (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      onClick={onClose}
      style={{
        position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)',
        display: 'flex', alignItems: 'flex-start', justifyContent: 'center',
        paddingTop: 80, zIndex: 100,
      }}
    >
      <motion.div
        initial={{ y: -50, opacity: 0 }} animate={{ y: 0, opacity: 1 }}
        onClick={e => e.stopPropagation()}
        style={{
          width: '90%', maxWidth: 400, background: theme.card,
          borderRadius: 20, overflow: 'hidden',
          border: `1px solid ${theme.border}`,
        }}
      >
        <div style={{
          padding: 16, display: 'flex', alignItems: 'center', gap: 10,
          borderBottom: `1px solid ${theme.border}`,
        }}>
          <Search size={20} color={theme.accent} />
          <input
            type="text" placeholder="ابحث عن مستخدم..." value={query}
            onChange={e => setQuery(e.target.value)} autoFocus
            style={{
              flex: 1, background: 'none', border: 'none', outline: 'none',
              color: theme.text, fontSize: 15, fontFamily: 'inherit',
            }}
          />
          <button onClick={onClose} style={iconBtn(theme)}>
            <X size={20} color={theme.textMuted} />
          </button>
        </div>
        <div style={{ maxHeight: 400, overflowY: 'auto' }}>
          {loading ? (
            <div style={{ padding: 40, textAlign: 'center' }}>
              <Loader2 size={24} className="animate-spin" color={theme.accent} />
            </div>
          ) : results.length === 0 ? (
            <div style={{ padding: 40, textAlign: 'center', color: theme.textMuted, fontSize: 14 }}>
              {query.length < 2 ? 'اكتب حرفين على الأقل' : 'لا توجد نتائج'}
            </div>
          ) : (
            results.map(u => (
              <div
                key={u.id}
                onClick={() => { onSelect(u.id, u.name); onClose(); }}
                style={{
                  display: 'flex', alignItems: 'center', gap: 12,
                  padding: '12px 16px', cursor: 'pointer',
                  borderBottom: `1px solid ${theme.border}`,
                }}
              >
                <div style={{ position: 'relative' }}>
                  <img src={u.avatar} alt={u.name} style={{ width: 44, height: 44, borderRadius: '50%', objectFit: 'cover' }} />
                  {u.is_online && (
                    <div style={{
                      position: 'absolute', bottom: 0, right: 0,
                      width: 10, height: 10, borderRadius: '50%',
                      background: theme.online, border: `2px solid ${theme.card}`,
                    }} />
                  )}
                </div>
                <div>
                  <div style={{ fontWeight: 600, color: theme.text }}>{u.name}</div>
                  <div style={{ fontSize: 12, color: theme.textMuted }}>
                    {u.is_online ? 'متصل' : `آخر ظهور ${formatTime(u.last_seen)}`}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </motion.div>
    </motion.div>
  );
};

// ─── Main App ───────────────────────────────────────────────────────
const ChatApp: React.FC = () => {
  const { user, loading, logout } = useAuth();
  const theme = THEME.dark;
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [selectedContact, setSelectedContact] = useState<string | null>(null);
  const [showSearch, setShowSearch] = useState(false);
  const [typing, setTyping] = useState(false);
  const [contactsLoading, setContactsLoading] = useState(true);
  const contactsCache = useRef<Map<string, Contact>>(new Map());

  const loadContacts = useCallback(async () => {
    if (!user) return;
    try {
      const data = await api.getContacts() as any[];
      const mapped = (Array.isArray(data) ? data : []).map(c => ({
        id: c.id,
        name: c.name,
        avatar: c.avatar,
        isOnline: c.isOnline,
        lastSeen: c.lastSeen,
        lastMessage: c.lastMessage,
        lastMessageType: c.lastMessageType,
        lastTime: c.lastTime,
        unread: c.unread,
      }));
      setContacts(mapped);
      mapped.forEach(c => contactsCache.current.set(c.id, c));
    } catch {}
    setContactsLoading(false);
  }, [user]);

  useEffect(() => {
    loadContacts();
    const interval = setInterval(loadContacts, 30000);
    return () => clearInterval(interval);
  }, [loadContacts]);

  useEffect(() => {
    if (!selectedContact) { setMessages([]); return; }
    api.getMessages(selectedContact).then((data: any) => {
      setMessages(Array.isArray(data) ? data : []);
    }).catch(() => setMessages([]));
  }, [selectedContact]);

  // WebSocket
  useWebSocket(user?.id || null, (msg: any) => {
    if (msg.event === 'chat_message' && msg.data) {
      const m = msg.data as Message;
      // Add to messages if in current chat
      if (selectedContact && (m.sender_id === selectedContact || m.receiver_id === selectedContact)) {
        setMessages(prev => {
          if (prev.find(x => x.id === m.id)) return prev;
          return [...prev, m];
        });
      }
      // Update contacts list
      loadContacts();
    } else if (msg.event === 'typing' && msg.data?.from === selectedContact) {
      setTyping(true);
      setTimeout(() => setTyping(false), 3000);
    }
  });

  const handleSend = async (text: string, type: string = 'text', url?: string) => {
    if (!selectedContact) return;
    try {
      const result = await api.sendMessage(
        selectedContact,
        type === 'text' ? text : '',
        type,
        type === 'image' ? url : undefined,
        type === 'voice' ? url : undefined,
      ) as any;
      setMessages(prev => [...prev, result]);
      loadContacts();
    } catch (e: any) {
      alert(e.message);
    }
  };

  const handleSelectUser = (userId: string, name: string) => {
    // Add to contacts if not exists
    if (!contacts.find(c => c.id === userId)) {
      const newContact: Contact = {
        id: userId, name,
        avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(name)}`,
        isOnline: false, lastSeen: '', lastMessage: '', lastMessageType: 'text', lastTime: '', unread: 0,
      };
      setContacts(prev => [newContact, ...prev]);
    }
    setSelectedContact(userId);
  };

  if (loading) {
    return (
      <div style={{
        position: 'fixed', inset: 0, background: theme.bg,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        <Loader2 size={40} className="animate-spin" color={theme.accent} />
      </div>
    );
  }

  if (!user) {
    return <LoginScreen />;
  }

  const selectedContactData = contacts.find(c => c.id === selectedContact) || null;

  return (
    <div style={{
      position: 'fixed', inset: 0, background: theme.bg,
      overflow: 'hidden', color: theme.text,
    }}>
      <div style={{ position: 'relative', width: '100%', height: '100%', overflow: 'hidden' }}>
        <ContactList
          contacts={contacts}
          selectedId={selectedContact}
          onSelect={setSelectedContact}
          onLogout={logout}
          onSearch={() => setShowSearch(true)}
          theme={theme}
          loading={contactsLoading}
        />
        <AnimatePresence>
          {selectedContact && (
            <ChatWindow
              key={selectedContact}
              contact={selectedContactData}
              messages={messages}
              onBack={() => setSelectedContact(null)}
              onSend={handleSend}
              theme={theme}
              userId={user.id}
              typing={typing}
            />
          )}
        </AnimatePresence>
      </div>

      <AnimatePresence>
        {showSearch && (
          <SearchModal onClose={() => setShowSearch(false)} onSelect={handleSelectUser} theme={theme} />
        )}
      </AnimatePresence>
    </div>
  );
};

const App: React.FC = () => {
  return (
    <AuthProvider>
      <ChatApp />
    </AuthProvider>
  );
};

export default App;
