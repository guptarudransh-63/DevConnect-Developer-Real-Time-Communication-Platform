import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { connectDB, disconnectDB } from '../config/db.js';
import { User } from '../models/User.js';
import { Server } from '../models/Server.js';
import { ServerMember } from '../models/ServerMember.js';
import { Role } from '../models/Role.js';
import { Channel } from '../models/Channel.js';
import { Message } from '../models/Message.js';
import { Conversation } from '../models/Conversation.js';
import { Invitation } from '../models/Invitation.js';
import { Counter } from '../models/Counter.js';
import { UserReadState } from '../models/UserReadState.js';
import { Notification } from '../models/Notification.js';
import { PERMISSIONS, DEFAULT_EVERYONE_PERMISSIONS, ALL_PERMISSIONS } from '../constants/permissions.js';

const seed = async () => {
  try {
    console.log('[Seed] Connecting to database...');
    await connectDB();

    console.log('[Seed] Clearing existing data...');
    await Promise.all([
      User.deleteMany({}),
      Server.deleteMany({}),
      ServerMember.deleteMany({}),
      Role.deleteMany({}),
      Channel.deleteMany({}),
      Message.deleteMany({}),
      Conversation.deleteMany({}),
      Invitation.deleteMany({}),
      Counter.deleteMany({}),
      UserReadState.deleteMany({}),
      Notification.deleteMany({}),
    ]);

    console.log('[Seed] Creating demo users...');
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash('Password123!', salt);

    const admin = await User.create({
      username: 'admin',
      email: 'admin@devconnect.local',
      passwordHash,
      displayName: 'Alex Admin',
      avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150',
      customStatus: '⚡ Keeping the servers humming',
      platformRole: 'admin',
      presenceStatus: 'online',
    });

    const alice = await User.create({
      username: 'alice',
      email: 'alice@devconnect.local',
      passwordHash,
      displayName: 'Alice Developer',
      avatarUrl: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150',
      customStatus: '🚀 Shipping DevConnect v1.0',
      platformRole: 'user',
      presenceStatus: 'online',
    });

    const bob = await User.create({
      username: 'bob',
      email: 'bob@devconnect.local',
      passwordHash,
      displayName: 'Bob Engineer',
      avatarUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150',
      customStatus: '☕ Refactoring the WebSocket pipeline',
      platformRole: 'user',
      presenceStatus: 'online',
    });

    const charlie = await User.create({
      username: 'charlie',
      email: 'charlie@devconnect.local',
      passwordHash,
      displayName: 'Charlie DevOps',
      avatarUrl: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150',
      customStatus: '🐳 Dockerizing all services',
      platformRole: 'user',
      presenceStatus: 'idle',
    });

    const david = await User.create({
      username: 'david',
      email: 'david@devconnect.local',
      passwordHash,
      displayName: 'David Junior',
      avatarUrl: 'https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?w=150',
      customStatus: '📚 Learning real-time systems',
      platformRole: 'user',
      presenceStatus: 'dnd',
    });

    console.log('[Seed] Creating demo server: DevConnect Community...');
    const server = await Server.create({
      name: 'DevConnect Community',
      description: 'The premier real-time communication community for developers, engineers, and creators.',
      iconUrl: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=150',
      ownerId: alice._id,
      isPrivate: false,
    });

    console.log('[Seed] Creating server roles...');
    const everyoneRole = await Role.create({
      serverId: server._id,
      name: '@everyone',
      color: '#99aab5',
      permissions: DEFAULT_EVERYONE_PERMISSIONS,
      position: 0,
      isDefault: true,
    });

    const adminRole = await Role.create({
      serverId: server._id,
      name: 'Admin',
      color: '#e74c3c',
      permissions: ALL_PERMISSIONS,
      position: 3,
    });

    const coreRole = await Role.create({
      serverId: server._id,
      name: 'Core Contributor',
      color: '#3498db',
      permissions: [
        PERMISSIONS.VIEW_CHANNELS,
        PERMISSIONS.SEND_MESSAGES,
        PERMISSIONS.MANAGE_MESSAGES,
        PERMISSIONS.PIN_MESSAGES,
        PERMISSIONS.CREATE_INVITES,
        PERMISSIONS.ATTACH_FILES,
        PERMISSIONS.ADD_REACTIONS,
      ],
      position: 2,
    });

    const devRole = await Role.create({
      serverId: server._id,
      name: 'Developer',
      color: '#2ecc71',
      permissions: [
        PERMISSIONS.VIEW_CHANNELS,
        PERMISSIONS.SEND_MESSAGES,
        PERMISSIONS.ATTACH_FILES,
        PERMISSIONS.ADD_REACTIONS,
      ],
      position: 1,
    });

    console.log('[Seed] Adding server members...');
    await Promise.all([
      ServerMember.create({ serverId: server._id, userId: alice._id, roles: [everyoneRole._id, adminRole._id] }),
      ServerMember.create({ serverId: server._id, userId: bob._id, roles: [everyoneRole._id, coreRole._id] }),
      ServerMember.create({ serverId: server._id, userId: charlie._id, roles: [everyoneRole._id, devRole._id] }),
      ServerMember.create({ serverId: server._id, userId: david._id, roles: [everyoneRole._id, devRole._id] }),
    ]);

    console.log('[Seed] Creating channels...');
    const generalChannel = await Channel.create({
      serverId: server._id,
      name: 'general',
      topic: 'General discussion, welcome, and project banter',
      category: 'WELCOME',
      position: 0,
    });

    const announcementsChannel = await Channel.create({
      serverId: server._id,
      name: 'announcements',
      topic: 'Platform updates, key announcements, and releases',
      category: 'WELCOME',
      position: 1,
    });

    const frontendChannel = await Channel.create({
      serverId: server._id,
      name: 'frontend',
      topic: 'React, Tailwind CSS, Vite, animations, and frontend state',
      category: 'ENGINEERING',
      position: 2,
    });

    const backendChannel = await Channel.create({
      serverId: server._id,
      name: 'backend',
      topic: 'Node.js, Express, MongoDB, Socket.IO, and architecture',
      category: 'ENGINEERING',
      position: 3,
    });

    const devopsChannel = await Channel.create({
      serverId: server._id,
      name: 'devops',
      topic: 'Containers, deployment pipelines, and observability',
      category: 'ENGINEERING',
      position: 4,
    });

    server.defaultChannelId = generalChannel._id;
    await server.save();

    console.log('[Seed] Generating invitation link...');
    await Invitation.create({
      serverId: server._id,
      code: 'DEVCONNECT',
      creatorId: alice._id,
      expiresAt: null, // Never expires
      maxUses: 0, // Unlimited
    });

    console.log('[Seed] Seeding sample messages...');
    // Counter for general channel
    const msg1 = await Message.create({
      channelId: generalChannel._id,
      senderId: alice._id,
      clientMsgId: 'seed-msg-1',
      seq: 1,
      content: '👋 Welcome to DevConnect! We built this platform for modern engineering teams.',
      reactions: [{ emoji: '🎉', users: [bob._id, charlie._id, david._id] }],
      isPinned: true,
      pinnedAt: new Date(),
      pinnedBy: alice._id,
    });

    const msg2 = await Message.create({
      channelId: generalChannel._id,
      senderId: bob._id,
      clientMsgId: 'seed-msg-2',
      seq: 2,
      content: 'Hey Alice! The WebSocket delivery and reconnect engine is buttery smooth! 🔥',
      replyTo: msg1._id,
      reactions: [{ emoji: '🚀', users: [alice._id] }],
    });

    const msg3 = await Message.create({
      channelId: generalChannel._id,
      senderId: charlie._id,
      clientMsgId: 'seed-msg-3',
      seq: 3,
      content: 'Checked the database schema: atomic sequence counters guarantee message ordering across reconnects. Outstanding engineering work!',
      reactions: [{ emoji: '❤️', users: [bob._id, alice._id] }],
    });

    const msg4 = await Message.create({
      channelId: generalChannel._id,
      senderId: david._id,
      clientMsgId: 'seed-msg-4',
      seq: 4,
      content: 'Excited to be here! Can we test file uploads and link previews?',
    });

    await Counter.create({
      _id: `channel:${generalChannel._id}`,
      seq: 4,
    });

    // Seeding direct message conversation between Alice and Bob
    console.log('[Seed] Seeding direct message conversation...');
    const participantKey = [alice._id.toString(), bob._id.toString()].sort().join(':');
    const dmConv = await Conversation.create({
      type: 'direct',
      participants: [alice._id, bob._id],
      participantKey,
      lastMessageAt: new Date(),
    });

    const dm1 = await Message.create({
      conversationId: dmConv._id,
      senderId: alice._id,
      clientMsgId: 'seed-dm-1',
      seq: 1,
      content: 'Hey Bob, did you verify the client message idempotency with retry backoff?',
    });

    const dm2 = await Message.create({
      conversationId: dmConv._id,
      senderId: bob._id,
      clientMsgId: 'seed-dm-2',
      seq: 2,
      content: 'Yes! Tested network drop simulation: retry requests with duplicate clientMsgId safely return the persisted message without duplicate events.',
      replyTo: dm1._id,
    });

    dmConv.lastMessage = dm2._id;
    await dmConv.save();

    await Counter.create({
      _id: `conversation:${dmConv._id}`,
      seq: 2,
    });

    console.log('[Seed] Done! Demo seed data created successfully:');
    console.log('--------------------------------------------------');
    console.log('Demo Users:');
    console.log(' - admin@devconnect.local  / Password123! (Alex Admin - Platform Admin)');
    console.log(' - alice@devconnect.local  / Password123! (Alice Developer - Server Owner)');
    console.log(' - bob@devconnect.local    / Password123! (Bob Engineer - Core Contributor)');
    console.log(' - charlie@devconnect.local/ Password123! (Charlie DevOps - Developer)');
    console.log(' - david@devconnect.local  / Password123! (David Junior - Developer)');
    console.log('Demo Server: "DevConnect Community" (Invite code: DEVCONNECT)');
    console.log('--------------------------------------------------');

    await disconnectDB();
  } catch (error) {
    console.error('[Seed] Error during seeding:', error);
    process.exit(1);
  }
};

seed();
