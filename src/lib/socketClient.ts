/**
 * Web Admin — Socket.io Realtime Client
 * ============================================
 * FIX: Menggunakan npm package socket.io-client (sebelumnya CDN script injection).
 *
 * CDN approach sebelumnya rapuh:
 *  - Gagal jika tidak ada internet
 *  - Race condition (script belum load tapi sudah dipanggil)
 *  - Tidak ada TypeScript types
 *
 * Sekarang: import langsung dari node_modules → reliable, typed, bundled.
 */
import { io, Socket } from 'socket.io-client';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

let socket: Socket | null = null;
let connected = false;
let listeners: Array<(event: string, data: any) => void> = [];

// Semua event realtime yang di-listen dari backend
const REALTIME_EVENTS = [
  'absensi:new',
  'patroli:update',
  'laporan:new',
  'laporan:validated',
  'laporan:urgent',
  'panic:alert',
  'panic:resolved',
  'broadcast:new',
  'user:status',
  'stats:update',
  'user:location',
  'geofence:violation',
  'geofence:izin',
];

/**
 * Inisialisasi Socket.io connection ke backend
 */
export function initSocketIO(token?: string) {
  // Jangan double-init
  if (socket?.connected) {
    console.log('[WebAdmin Socket.io] Already connected, skipping re-init');
    return;
  }

  // Disconnect existing socket sebelum buat baru
  if (socket) {
    socket.removeAllListeners();
    socket.disconnect();
    socket = null;
  }

  try {
    socket = io(API_URL, {
      auth: token ? { token } : undefined,
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 3000,
      reconnectionDelayMax: 10000,
      timeout: 10000,
    });

    socket.on('connect', () => {
      connected = true;
      console.log('[WebAdmin Socket.io] ✅ Connected — id:', socket?.id);
      notifyListeners('connected', { id: socket?.id });
    });

    socket.on('disconnect', (reason) => {
      connected = false;
      console.log('[WebAdmin Socket.io] ❌ Disconnected —', reason);
      notifyListeners('disconnected', { reason });
    });

    socket.on('connect_error', (err) => {
      console.log('[WebAdmin Socket.io] ⚠️ Connect error:', err.message);
    });

    // Register semua event listeners
    REALTIME_EVENTS.forEach(ev => {
      socket!.on(ev, (data: any) => {
        console.log(`[WebAdmin Socket.io] 📡 ${ev}`, data);
        notifyListeners(ev, data);
      });
    });

    console.log('[WebAdmin Socket.io] Connecting to', API_URL, '...');
  } catch (err) {
    console.error('[WebAdmin Socket.io] Init error:', err);
  }
}

/**
 * Notify semua registered listener
 */
function notifyListeners(event: string, data: any) {
  listeners.forEach(fn => {
    try {
      fn(event, data);
    } catch (err) {
      console.error('[WebAdmin Socket.io] Listener error:', err);
    }
  });
}

/**
 * Register event listener — returns unsubscribe function
 *
 * Usage:
 *   const unsub = onRealtimeEvent((event, data) => { ... });
 *   // Later:
 *   unsub();
 */
export function onRealtimeEvent(fn: (event: string, data: any) => void): () => void {
  listeners.push(fn);
  return () => {
    listeners = listeners.filter(l => l !== fn);
  };
}

/**
 * Check if currently connected
 */
export function isConnected(): boolean {
  return connected && !!socket?.connected;
}

/**
 * Disconnect & cleanup
 */
export function disconnectSocket() {
  if (socket) {
    socket.removeAllListeners();
    socket.disconnect();
    socket = null;
    connected = false;
    console.log('[WebAdmin Socket.io] 🔌 Disconnected & cleaned up');
  }
}

/**
 * Get socket instance (for advanced usage)
 */
export function getSocket(): Socket | null {
  return socket;
}
