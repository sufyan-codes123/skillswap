import { getAuthToken } from './api.ts';

type Listener = (payload: any) => void;

class RealtimeClient {
  private ws: WebSocket | null = null;
  private listeners = new Map<string, Set<Listener>>();
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private retryCount = 0;
  private shouldRun = false;
  public onlineUserIds = new Set<number>();
  public connected = false;

  connect(): void {
    this.shouldRun = true;
    if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) {
      return;
    }

    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const token = getAuthToken();
    const qs = token ? `?token=${encodeURIComponent(token)}` : '';
    const url = `${proto}//${window.location.host}/ws${qs}`;

    const socket = new WebSocket(url);
    this.ws = socket;

    socket.onopen = () => {
      this.connected = true;
      this.retryCount = 0;
      this.emit('ws:status', { connected: true });
    };

    socket.onmessage = (evt) => {
      try {
        const msg = JSON.parse(evt.data) as { event: string; payload: any };
        if (msg.event === 'presence:init' && Array.isArray(msg.payload?.onlineUserIds)) {
          this.onlineUserIds = new Set<number>(msg.payload.onlineUserIds);
        } else if (msg.event === 'presence:update' && msg.payload?.userId) {
          if (msg.payload.liveConnected) this.onlineUserIds.add(msg.payload.userId);
          else this.onlineUserIds.delete(msg.payload.userId);
        }
        this.emit(msg.event, msg.payload);
      } catch {
        // Ignore malformed packets
      }
    };

    socket.onclose = () => {
      this.connected = false;
      this.ws = null;
      this.emit('ws:status', { connected: false });
      if (this.shouldRun) {
        const delay = Math.min(10000, 1000 * Math.pow(1.6, this.retryCount++));
        this.reconnectTimer = setTimeout(() => this.connect(), delay);
      }
    };

    socket.onerror = () => {
      // Handled by onclose
    };
  }

  disconnect(): void {
    this.shouldRun = false;
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    this.connected = false;
    this.onlineUserIds.clear();
  }

  send(event: string, payload: Record<string, unknown>): boolean {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return false;
    this.ws.send(JSON.stringify({ event, payload }));
    return true;
  }

  on(event: string, fn: Listener): () => void {
    let set = this.listeners.get(event);
    if (!set) {
      set = new Set();
      this.listeners.set(event, set);
    }
    set.add(fn);
    return () => {
      set?.delete(fn);
    };
  }

  private emit(event: string, payload: any): void {
    const set = this.listeners.get(event);
    if (!set) return;
    for (const fn of set) {
      fn(payload);
    }
  }
}

export const realtime = new RealtimeClient();
