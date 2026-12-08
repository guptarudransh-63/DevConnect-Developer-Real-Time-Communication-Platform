import { User } from '../models/User.js';
import { Server } from '../models/Server.js';
import { ServerMember } from '../models/ServerMember.js';
import { Role } from '../models/Role.js';
import { Channel } from '../models/Channel.js';
import { ChannelPermissionOverride } from '../models/ChannelPermissionOverride.js';
import { PERMISSIONS, ALL_PERMISSIONS } from '../constants/permissions.js';

export const getServerPermissions = async (userId, serverId) => {
  const user = await User.findById(userId);
  if (!user) return new Set();

  // 1. Platform Administrator has all permissions globally
  if (user.platformRole === 'admin') {
    return new Set(ALL_PERMISSIONS);
  }

  const server = await Server.findById(serverId);
  if (!server) return new Set();

  // 2. Server Owner has all permissions on their server
  if (server.ownerId.toString() === userId.toString()) {
    return new Set(ALL_PERMISSIONS);
  }

  // 3. Must be a member of the server
  const member = await ServerMember.findOne({ serverId, userId }).populate('roles');
  if (!member) {
    return new Set();
  }

  const permissions = new Set();

  // 4. Default @everyone role permissions
  const everyoneRole = await Role.findOne({ serverId, isDefault: true });
  if (everyoneRole && everyoneRole.permissions) {
    everyoneRole.permissions.forEach(p => permissions.add(p));
  }

  // 5. Union of permissions from all assigned roles
  if (member.roles && member.roles.length > 0) {
    for (const role of member.roles) {
      if (role.permissions) {
        // If any role has ADMINISTRATOR, member gets all permissions
        if (role.permissions.includes(PERMISSIONS.ADMINISTRATOR)) {
          return new Set(ALL_PERMISSIONS);
        }
        role.permissions.forEach(p => permissions.add(p));
      }
    }
  }

  return permissions;
};

export const getChannelPermissions = async (userId, channelId) => {
  const channel = await Channel.findById(channelId);
  if (!channel) return new Set();

  const user = await User.findById(userId);
  if (!user) return new Set();

  // 1. Platform Administrator
  if (user.platformRole === 'admin') {
    return new Set(ALL_PERMISSIONS);
  }

  const server = await Server.findById(channel.serverId);
  if (!server) return new Set();

  // 2. Server Owner
  if (server.ownerId.toString() === userId.toString()) {
    return new Set(ALL_PERMISSIONS);
  }

  // 3. Member check
  const member = await ServerMember.findOne({ serverId: channel.serverId, userId });
  if (!member) {
    return new Set();
  }

  // 4. Base Server Permissions
  const basePermissions = await getServerPermissions(userId, channel.serverId);

  // If user has ADMINISTRATOR on server, channel overrides cannot revoke it
  if (basePermissions.has(PERMISSIONS.ADMINISTRATOR)) {
    return new Set(ALL_PERMISSIONS);
  }

  const effectivePermissions = new Set(basePermissions);

  // 5. Channel Role Overrides
  const everyoneRole = await Role.findOne({ serverId: channel.serverId, isDefault: true });
  const relevantRoleIds = [...(member.roles || [])];
  if (everyoneRole) {
    relevantRoleIds.push(everyoneRole._id);
  }

  const roleOverrides = await ChannelPermissionOverride.find({
    channelId,
    targetType: 'role',
    targetId: { $in: relevantRoleIds },
  });

  // Apply role denies first, then allows
  for (const override of roleOverrides) {
    if (override.deny) {
      override.deny.forEach(p => effectivePermissions.delete(p));
    }
  }
  for (const override of roleOverrides) {
    if (override.allow) {
      override.allow.forEach(p => effectivePermissions.add(p));
    }
  }

  // 6. Member-specific Channel Override (highest precedence)
  const memberOverride = await ChannelPermissionOverride.findOne({
    channelId,
    targetType: 'member',
    targetId: userId,
  });

  if (memberOverride) {
    if (memberOverride.deny) {
      memberOverride.deny.forEach(p => effectivePermissions.delete(p));
    }
    if (memberOverride.allow) {
      memberOverride.allow.forEach(p => effectivePermissions.add(p));
    }
  }

  return effectivePermissions;
};

export const can = async (userId, channelId, permission) => {
  const perms = await getChannelPermissions(userId, channelId);
  return perms.has(permission) || perms.has(PERMISSIONS.ADMINISTRATOR);
};

export const canInServer = async (userId, serverId, permission) => {
  const perms = await getServerPermissions(userId, serverId);
  return perms.has(permission) || perms.has(PERMISSIONS.ADMINISTRATOR);
};
