import http from 'http';
import { Server as SocketIOServer } from 'socket.io';
import { createApp } from './app.js';
import { connectDB } from './config/db.js';
import { config } from './config/env.js';
import { setupSocketIO } from './sockets/index.js';

const startServer = async () => {
  try {
    // 1. Connect to Database
    await connectDB();

    // 2. Initialize App & HTTP Server
    const app = createApp();
    const server = http.createServer(app);

    // 3. Initialize Socket.IO
    const io = new SocketIOServer(server, {
      cors: {
        origin: [config.clientUrl, 'http://localhost:5173', 'http://127.0.0.1:5173'],
        credentials: true,
      },
      pingTimeout: 20000,
      pingInterval: 10000,
    });

    app.set('io', io);
    setupSocketIO(io);

    // 4. Start Listening
    server.listen(config.port, () => {
      console.log(`[DevConnect] Server listening on http://localhost:${config.port}`);
      console.log(`[DevConnect] API Docs available at http://localhost:${config.port}/api/v1/docs`);
    });

    return { server, app, io };
  } catch (error) {
    console.error('[DevConnect] Fatal startup failure:', error);
    process.exit(1);
  }
};

startServer();
