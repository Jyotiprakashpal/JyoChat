import http from 'node:http';
import express from 'express';
import { Server } from 'socket.io';
import { createApp } from './app.js';
import { connectDatabase } from './config/database.js';
import { env } from './config/env.js';
import { updatePresence, findById } from './models/User.js';
import { verifyToken } from './utils/auth.js';

await connectDatabase();
const httpServer = http.createServer();
const io = new Server(httpServer, { cors: { origin: env.clientOrigins.includes('*') ? true : env.clientOrigins, credentials: true } });
httpServer.on('request', createApp(io));

io.use(async (socket, next) => {
  try {
    const token = socket.handshake.auth?.token;
    const payload = verifyToken(token);
    const user = await findById(payload.id);
    if (!user) return next(new Error('Unauthorized'));
    socket.user = user;
    next();
  } catch { next(new Error('Unauthorized')); }
});

io.on('connection', async (socket) => {
  const userId = socket.user.id;
  socket.join(`user:${userId}`);
  await updatePresence(userId, true);
  socket.on('conversation:join', (conversationId) => socket.join(`conversation:${conversationId}`));
  socket.on('typing', ({ conversationId, typing }) => socket.to(`conversation:${conversationId}`).emit('typing', { conversationId, typing: Boolean(typing), userId }));

  const forwardCallEvent = (event, payload = {}) => {
    const { toUserId, callId, ...data } = payload;
    if (!toUserId) return;
    io.to(`user:${toUserId}`).emit(event, { ...data, callId, fromUserId: userId });
  };
  socket.on('call:invite', (payload) => forwardCallEvent('call:incoming', payload));
  socket.on('call:accept', (payload) => forwardCallEvent('call:accepted', payload));
  socket.on('call:reject', (payload) => forwardCallEvent('call:rejected', payload));
  socket.on('call:offer', (payload) => forwardCallEvent('call:offer', payload));
  socket.on('call:answer', (payload) => forwardCallEvent('call:answer', payload));
  socket.on('call:ice-candidate', (payload) => forwardCallEvent('call:ice-candidate', payload));
  socket.on('call:end', (payload) => forwardCallEvent('call:ended', payload));
  socket.on('disconnect', async () => { await updatePresence(userId, false); io.emit('presence:update', { userId, isOnline: false }); });
});

httpServer.listen(env.port, '0.0.0.0', () => console.log(`JyoChat API listening on http://0.0.0.0:${env.port}`));
