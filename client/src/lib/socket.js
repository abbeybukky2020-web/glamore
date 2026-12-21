import { io } from 'socket.io-client';
import { getAccessToken } from '../api/client';

let socket = null;
let currentToken;
let currentUrl;

function resolveUrl() {
  if (import.meta.env.VITE_SOCKET_URL) return import.meta.env.VITE_SOCKET_URL;
  const apiUrl = import.meta.env.VITE_API_URL;
  if (apiUrl && /^https?:\/\//i.test(apiUrl)) {
    try {
      return new URL(apiUrl).origin;
    } catch {
      return undefined;
    }
  }
  return undefined;
}

/**
 * Connects (or re-authenticates) the shared Socket.IO connection.
 * Guests still connect so they receive live inventory updates.
 */
export function connectSocket(token = getAccessToken()) {
  const authToken = token || null;
  const url = resolveUrl();

  if (socket && (url !== currentUrl)) {
    socket.disconnect();
    socket = null;
  }

  if (!socket) {
    currentUrl = url;
    currentToken = authToken;
    socket = io(url, {
      path: '/socket.io',
      auth: { token: authToken },
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionDelay: 1500,
    });
    return socket;
  }

  if (authToken !== currentToken) {
    currentToken = authToken;
    socket.auth = { token: authToken };
    socket.disconnect();
    socket.connect();
  }
  return socket;
}

export function getSocket() {
  return socket || connectSocket();
}

export function disconnectSocket() {
  if (socket) {
    socket.removeAllListeners();
    socket.disconnect();
    socket = null;
  }
  currentToken = undefined;
}
