import request from 'supertest';
import { createApp } from '../src/app.js';
import { setupTestDB } from './setup.js';
import { User } from '../src/models/User.js';
import { Server } from '../src/models/Server.js';
import { ServerMember } from '../src/models/ServerMember.js';
import { Role } from '../src/models/Role.js';
import { Channel } from '../src/models/Channel.js';
import { ChannelPermissionOverride } from '../src/models/ChannelPermissionOverride.js';
import { can, getServerPermissions } from '../src/services/permissionService.js';
import { PERMISSIONS, DEFAULT_EVERYONE_PERMISSIONS } from '../src/constants/permissions.js';

describe('Centralized Authorization Precedence Tests', () => {
  setupTestDB();
  const app = createApp();

  let owner, member, outsider, server, generalChannel;

  beforeAll(async () => {
    const timestamp = Date.now();
    owner = await User.create({
      username: `perm_owner_${timestamp}`,
      email: `perm_owner_${timestamp}@example.com`,
      passwordHash: 'hash',
      displayName: 'Server Owner',
    });

    member = await User.create({
      username: `perm_member_${timestamp}`,
      email: `perm_member_${timestamp}@example.com`,
      passwordHash: 'hash',
      displayName: 'Normal Member',
    });

    outsider = await User.create({
      username: `perm_outsider_${timestamp}`,
      email: `perm_outsider_${timestamp}@example.com`,
      passwordHash: 'hash',
      displayName: 'Outsider',
    });

    server = await Server.create({
      name: 'Permission Test Server',
      ownerId: owner._id,
    });

    const everyoneRole = await Role.create({
      serverId: server._id,
      name: '@everyone',
      permissions: DEFAULT_EVERYONE_PERMISSIONS,
      position: 0,
      isDefault: true,
    });

    generalChannel = await Channel.create({
      serverId: server._id,
      name: 'general',
      position: 0,
    });

    await ServerMember.create({
      serverId: server._id,
      userId: owner._id,
      roles: [everyoneRole._id],
    });

    await ServerMember.create({
      serverId: server._id,
      userId: member._id,
      roles: [everyoneRole._id],
    });
  });

  test('Server Owner has ALL permissions on server and channel', async () => {
    const serverPerms = await getServerPermissions(owner._id, server._id);
    expect(serverPerms.has(PERMISSIONS.ADMINISTRATOR)).toBe(true);
    expect(serverPerms.has(PERMISSIONS.MANAGE_SERVER)).toBe(true);
    expect(serverPerms.has(PERMISSIONS.MANAGE_CHANNELS)).toBe(true);

    const canSend = await can(owner._id, generalChannel._id, PERMISSIONS.SEND_MESSAGES);
    expect(canSend).toBe(true);
  });

  test('Outsider has NO permissions on server or channel', async () => {
    const serverPerms = await getServerPermissions(outsider._id, server._id);
    expect(serverPerms.size).toBe(0);

    const canView = await can(outsider._id, generalChannel._id, PERMISSIONS.VIEW_CHANNELS);
    expect(canView).toBe(false);
  });

  test('Normal Member has default @everyone permissions but cannot MANAGE_CHANNELS', async () => {
    const canView = await can(member._id, generalChannel._id, PERMISSIONS.VIEW_CHANNELS);
    const canSend = await can(member._id, generalChannel._id, PERMISSIONS.SEND_MESSAGES);
    const canManage = await can(member._id, generalChannel._id, PERMISSIONS.MANAGE_CHANNELS);

    expect(canView).toBe(true);
    expect(canSend).toBe(true);
    expect(canManage).toBe(false);
  });

  test('Channel Permission Override denying SEND_MESSAGES revokes permission for member', async () => {
    // Add override denying SEND_MESSAGES to member
    await ChannelPermissionOverride.create({
      channelId: generalChannel._id,
      targetType: 'member',
      targetId: member._id,
      deny: [PERMISSIONS.SEND_MESSAGES],
    });

    const canSendAfterOverride = await can(member._id, generalChannel._id, PERMISSIONS.SEND_MESSAGES);
    expect(canSendAfterOverride).toBe(false);
  });
});
