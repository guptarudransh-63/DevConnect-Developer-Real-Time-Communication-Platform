import http from 'http';
import { Server as SocketIOServer } from 'socket.io';
import ioClient from 'socket.io-client';
import { createApp } from '../src/app.js';
import { setupSocketIO } from '../src/sockets/index.js';
import { setupTestDB } from './setup.js';
import { User } from '../src/models/User.js';
import { Server } from '../src/models/Server.js';
import { Channel } from '../src/models/Channel.js';
import { ServerMember } from '../src/models/ServerMember.js';
import { Role } from '../src/models/Role.js';
import { createToken } from '../src/services/authService.js';
import { ALL_PERMISSIONS } from '../src/constants/permissions.js';

describe('Real-Time Socket.IO Ack & Reconnect Recovery Tests', () => {
  setupTestDB();

  let server, io, port, socketClient, user, token, testServer, testChannel;

  beforeAll(async () => {
    // 1. Create entities
    user = await User.create({
      username: 'socket_user_' + Date.now(),
      email: `socket_user_${Date.now()}@example.com`,
      passwordHash: 'hash',
      displayName: 'Socket Tester',
    });

    token = createToken(user);

    testServer = await Server.create({
      name: 'Socket Test Server',
      ownerId: user._id,
    });

    const role = await Role.create({
      serverId: testServer._id,
      name: '@everyone',
      permissions: ALL_PERMISSIONS,
      isDefault: true,
    });

    testChannel = await Channel.create({
      serverId: testServer._id,
      name: 'socket-room',
      position: 0,
    });

    await ServerMember.create({
      serverId: testServer._id,
      userId: user._id,
      roles: [role._id],
    });

    // 2. Start HTTP & Socket server on dynamic port
    const app = createApp();
    server = http.createServer(app);
    io = new SocketIOServer(server);
    app.set('io', io);
    setupSocketIO(io);

    await new Promise(resolve => {
      server.listen(0, '127.0.0.1', () => {
        port = server.address().port;
        resolve();
      });
    });
  }, 30000);

  afterAll(async () => {
    if (socketClient && socketClient.connected) {
      socketClient.disconnect();
    }
    if (io) {
      io.close();
    }
    if (server) {
      await new Promise(resolve => server.close(resolve));
    }
  }, 30000);

  test('Connects to Socket.IO with auth token and joins channel', (done) => {
    socketClient = ioClient(`http://127.0.0.1:${port}`, {
      auth: { token },
      transports: ['websocket'],
    });

    socketClient.on('connect', () => {
      expect(socketClient.connected).toBe(true);

      socketClient.emit('channel:join', { channelId: testChannel._id.toString() }, (res) => {
        expect(res.success).toBe(true);
        expect(res.channelId).toBe(testChannel._id.toString());
        done();
      });
    });
  });

  test('Sends message over socket and receives delivery acknowledgment callback', (done) => {
    socketClient.emit(
      'message:send',
      {
        channelId: testChannel._id.toString(),
        clientMsgId: 'socket-msg-' + Date.now(),
        content: 'Socket delivery test message',
      },
      (ack) => {
        expect(ack.status).toBe('persisted');
        expect(ack.isDuplicate).toBe(false);
        expect(ack.message.content).toBe('Socket delivery test message');
        done();
      }
    );
  });

  test('Simulates reconnect and recovers missed messages via message:recover', (done) => {
    const missedClientMsgId = 'socket-msg-missed-' + Date.now();
    socketClient.emit(
      'message:send',
      {
        channelId: testChannel._id.toString(),
        clientMsgId: missedClientMsgId,
        content: 'Missed message during simulated disconnect',
      },
      (ack) => {
        const currentSeq = ack.message.seq;
        // Now ask to recover from before this message
        socketClient.emit(
          'message:recover',
          {
            channelId: testChannel._id.toString(),
            lastSeq: currentSeq - 1,
          },
          (res) => {
            expect(res.success).toBe(true);
            expect(res.messages.length).toBeGreaterThanOrEqual(1);
            const found = res.messages.find(m => m.clientMsgId === missedClientMsgId);
            expect(found).toBeDefined();
            expect(found.content).toBe('Missed message during simulated disconnect');
            done();
          }
        );
      }
    );
  });
});
