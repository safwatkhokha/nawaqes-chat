// ─── WebSocket Manager ──────────────────────────────────────────────
import { WebSocketServer, WebSocket } from 'ws';
import http from 'http';

export class WSManager {
  private wss: WebSocketServer | null = null;
  private clients = new Map<string, Set<WebSocket>>();

  init(server: http.Server) {
    this.wss = new WebSocketServer({ server, path: '/ws' });
    this.wss.on('connection', (ws: WebSocket, req: any) => {
      const url = new URL(req.url, 'http://localhost');
      const userId = url.searchParams.get('userId');
      if (!userId) {
        ws.close();
        return;
      }

      if (!this.clients.has(userId)) {
        this.clients.set(userId, new Set());
      }
      this.clients.get(userId)!.add(ws);

      ws.on('close', () => {
        this.clients.get(userId)?.delete(ws);
        if (this.clients.get(userId)?.size === 0) {
          this.clients.delete(userId);
        }
      });

      ws.on('message', (data: any) => {
        try {
          const msg = JSON.parse(data.toString());
          if (msg.type === 'typing' && msg.to) {
            this.emitToUser(msg.to, 'typing', { from: userId });
          } else if (msg.type === 'read' && msg.to) {
            this.emitToUser(msg.to, 'read', { from: userId });
          }
        } catch {}
      });
    });
    console.log('[WS] ✅ WebSocket server initialized on /ws');
  }

  emitToUser(userId: string, event: string, data: any) {
    const clients = this.clients.get(userId);
    if (!clients) return;
    const message = JSON.stringify({ event, data });
    clients.forEach(ws => {
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(message);
      }
    });
  }
}

export const wsManager = new WSManager();
