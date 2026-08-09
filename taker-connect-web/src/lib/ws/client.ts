"use client";

/**
 * Reconnecting WebSocket client.
 * M5+ will use this for real-time chat/booking events (FCM parity).
 */
type Listener = (event: WebSocketEventMap["message"]) => void;

interface Options {
  protocols?: string | string[];
  reconnectMinDelay?: number;
  reconnectMaxDelay?: number;
  maxReconnectAttempts?: number;
}

export class ReconnectingWebSocket {
  private url: string;
  private options: Options;
  private socket: WebSocket | null = null;
  private listeners = new Set<Listener>();
  private reconnectAttempts = 0;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private shouldReconnect = true;
  private closing = false;
  private heartbeatInterval: ReturnType<typeof setInterval> | null = null;

  onConnected: (() => void) | null = null;
  onDisconnected: ((wasClean: boolean) => void) | null = null;
  onError: ((event: Event) => void) | null = null;

  constructor(url: string, options: Options = {}) {
    this.url = url;
    this.options = {
      reconnectMinDelay: 1_000,
      reconnectMaxDelay: 30_000,
      maxReconnectAttempts: Infinity,
      ...options,
    };
  }

  get isConnected() {
    return this.socket?.readyState === WebSocket.OPEN;
  }

  connect() {
    this.closing = false;
    this.shouldReconnect = true;
    this.open();
  }

  private open() {
    if (this.closing) return;
    this.socket = new WebSocket(this.url, this.options.protocols);

    this.socket.addEventListener("open", () => {
      this.reconnectAttempts = 0;
      this.startHeartbeat();
      this.onConnected?.();
    });

    this.socket.addEventListener("message", (event) => {
      for (const listener of this.listeners) listener(event);
    });

    this.socket.addEventListener("error", (event) => {
      this.onError?.(event);
    });

    this.socket.addEventListener("close", (event) => {
      this.stopHeartbeat();
      this.onDisconnected?.(event.wasClean);
      if (this.shouldReconnect && !this.closing) this.scheduleReconnect();
    });
  }

  private scheduleReconnect() {
    if (this.reconnectAttempts >= this.options.maxReconnectAttempts!) return;
    const delay = Math.min(
      this.options.reconnectMinDelay! * 2 ** this.reconnectAttempts,
      this.options.reconnectMaxDelay!,
    );
    this.reconnectAttempts += 1;
    this.reconnectTimer = setTimeout(() => {
      if (!this.closing) this.open();
    }, delay);
  }

  private startHeartbeat() {
    this.stopHeartbeat();
    this.heartbeatInterval = setInterval(() => {
      if (this.isConnected) {
        try {
          this.socket?.send(JSON.stringify({ type: "ping" }));
        } catch {
          /* ignore */
        }
      }
    }, 30_000);
  }

  private stopHeartbeat() {
    if (this.heartbeatInterval !== null) {
      clearInterval(this.heartbeatInterval);
      this.heartbeatInterval = null;
    }
  }

  onMessage(listener: Listener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  send(data: string | ArrayBufferLike | Blob | ArrayBufferView) {
    if (this.isConnected && this.socket) {
      this.socket.send(data);
      return true;
    }
    return false;
  }

  close() {
    this.closing = true;
    this.shouldReconnect = false;
    if (this.reconnectTimer !== null) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    this.stopHeartbeat();
    this.socket?.close(1000, "Client closing");
    this.socket = null;
  }
}

/** Resolve wss:// when served over https, ws:// otherwise. */
export function websocketUrl(baseUrl: string): string {
  const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
  return `${protocol}//${baseUrl}`;
}
