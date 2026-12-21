import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';
import { env } from './env.js';

let io = null;

export function initSocket(httpServer) {
  io = new Server(httpServer, {
    cors: { origin: env.clientUrl, credentials: true },
  });

  io.use((socket, next) => {
    const token = socket.handshake.auth?.token;
    if (!token) return next();
    try {
      const payload = jwt.verify(token, env.accessSecret);
      socket.data.userId = String(payload.sub);
      socket.data.role = payload.role;
    } catch {
      /* Treat as a guest connection */
    }
    next();
  });

  io.on('connection', (socket) => {
    socket.join('inventory');
    if (socket.data.userId) {
      socket.join(`user:${socket.data.userId}`);
      if (socket.data.role === 'admin') socket.join('admins');
    }
  });

  return io;
}

export function getIO() {
  return io;
}

export function emitToAdmins(event, payload) {
  if (io) io.to('admins').emit(event, payload);
}

export function emitToUser(userId, event, payload) {
  if (io && userId) io.to(`user:${userId}`).emit(event, payload);
}

export function emitInventory(payload) {
  if (io) io.to('inventory').emit('inventory:update', payload);
}
