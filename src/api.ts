// ─── API Service ────────────────────────────────────────────────────
const API_BASE = '/api';

class ApiService {
  token: string | null = null;

  constructor() {
    try {
      this.token = localStorage.getItem('chat_token');
    } catch {}
  }

  setToken(token: string | null) {
    this.token = token;
    try {
      if (token) localStorage.setItem('chat_token', token);
      else localStorage.removeItem('chat_token');
    } catch {}
  }

  async request<T>(path: string, options: RequestInit = {}): Promise<T> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...options.headers as Record<string, string>,
    };
    if (this.token) headers['Authorization'] = `Bearer ${this.token}`;

    const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Request failed');
    return data as T;
  }

  // Auth
  register(name: string, email: string, password: string, phone?: string) {
    return this.request('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password, phone }),
    });
  }

  login(email: string, password: string) {
    return this.request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
  }

  getMe() { return this.request('/auth/me'); }

  searchUsers(q: string) { return this.request(`/users/search?q=${encodeURIComponent(q)}`); }

  // Chat
  getContacts() { return this.request('/chat/contacts'); }

  getMessages(contactId: string) {
    return this.request(`/chat/messages/${contactId}`);
  }

  sendMessage(receiverId: string, text: string, messageType?: string, imageUrl?: string, voiceUrl?: string, voiceDuration?: number, replyToId?: string) {
    return this.request('/chat/send', {
      method: 'POST',
      body: JSON.stringify({ receiverId, text, messageType, imageUrl, voiceUrl, voiceDuration, replyToId }),
    });
  }

  async uploadImage(file: File) {
    const formData = new FormData();
    formData.append('image', file);
    const headers: Record<string, string> = {};
    if (this.token) headers['Authorization'] = `Bearer ${this.token}`;
    const res = await fetch(`${API_BASE}/chat/upload-image`, {
      method: 'POST', headers, body: formData,
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error);
    return data;
  }

  async uploadVoice(file: File) {
    const formData = new FormData();
    formData.append('voice', file);
    const headers: Record<string, string> = {};
    if (this.token) headers['Authorization'] = `Bearer ${this.token}`;
    const res = await fetch(`${API_BASE}/chat/upload-voice`, {
      method: 'POST', headers, body: formData,
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error);
    return data;
  }

  async uploadFile(file: File) {
    const formData = new FormData();
    formData.append('file', file);
    const headers: Record<string, string> = {};
    if (this.token) headers['Authorization'] = `Bearer ${this.token}`;
    const res = await fetch(`${API_BASE}/chat/upload-file`, {
      method: 'POST', headers, body: formData,
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error);
    return data;
  }

  reactToMessage(messageId: string, emoji: string) {
    return this.request(`/chat/messages/${messageId}/react`, {
      method: 'POST',
      body: JSON.stringify({ emoji }),
    });
  }

  editMessage(messageId: string, text: string) {
    return this.request(`/chat/messages/${messageId}`, {
      method: 'PUT',
      body: JSON.stringify({ text }),
    });
  }

  deleteMessage(messageId: string, forEveryone = false) {
    return this.request(`/chat/messages/${messageId}?forEveryone=${forEveryone}`, {
      method: 'DELETE',
    });
  }

  sendFriendRequest(userId: string) {
    return this.request(`/chat/friend-request/${userId}`, { method: 'POST' });
  }

  acceptFriendRequest(userId: string) {
    return this.request(`/chat/friend-request/${userId}/accept`, { method: 'POST' });
  }

  getFriends() { return this.request('/chat/friends'); }
}

export const api = new ApiService();
