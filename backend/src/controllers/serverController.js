import crypto from 'crypto';
import { Server } from '../models/Server.js';
import { ServerMember } from '../models/ServerMember.js';
import { Role } from '../models/Role.js';
import { Channel } from '../models/Channel.js';
import { Invitation } from '../models/Invitation.js';
import { AuditLog } from '../models/AuditLog.js';
import { AppError } from '../middleware/errorHandler.js';
import { PERMISSIONS, DEFAULT_EVERYONE_PERMISSIONS } from '../constants/permissions.js';
import { canInServer, getServerPermissions } from '../services/permissionService.js';
import { presenceManager } from '../services/presenceManager.js';

export const getServers = async (req, res, next) => {
  try {
    const memberships = await ServerMember.find({ userId: req.user._id })
      .populate('serverId')
      .sort({ createdAt: 1 });

    const servers = memberships
      .filter(m => m.serverId)
      .map(m => m.serverId);

    res.status(200).json({
      success: true,
      servers,
    });
  } catch (error) {
    next(error);
  }
};

export const createServer = async (req, res, next) => {
  try {
    const { name, description, iconUrl, isPrivate } = req.body;

    // 1. Create server
    const server = await Server.create({
      name,
      description,
      iconUrl,
      ownerId: req.user._id,
      isPrivate: isPrivate || false,
    });

    // 2. Create default @everyone role
    const everyoneRole = await Role.create({
      serverId: server._id,
      name: '@everyone',
      color: '#99aab5',
      permissions: DEFAULT_EVERYONE_PERMISSIONS,
      position: 0,
      isDefault: true,
    });

    // 3. Create default #general text channel
    const generalChannel = await Channel.create({
      serverId: server._id,
      name: 'general',
      topic: 'General discussion for everyone',
      type: 'text',
      category: 'TEXT CHANNELS',
      position: 0,
    });

    server.defaultChannelId = generalChannel._id;
    await server.save();

    // 4. Add owner as first member
    await ServerMember.create({
      serverId: server._id,
      userId: req.user._id,
      roles: [everyoneRole._id],
    });

    // 5. Create audit log
    await AuditLog.create({
      serverId: server._id,
      actorId: req.user._id,
      action: 'SERVER_CREATE',
      targetType: 'Server',
      targetId: server._id,
      metadata: { name: server.name },
    });

    res.status(201).json({
      success: true,
      server,
      defaultChannel: generalChannel,
    });
  } catch (error) {
    next(error);
  }
};

export const getServerById = async (req, res, next) => {
  try {
    const serverId = req.params.id;
    const server = await Server.findById(serverId);
    if (!server) {
      throw new AppError('Server not found.', 404);
    }

    // Verify user is a member or platform admin
    const isMember = await ServerMember.findOne({ serverId, userId: req.user._id });
    if (!isMember && req.user.platformRole !== 'admin') {
      throw new AppError('You are not a member of this server.', 403);
    }

    const channels = await Channel.find({ serverId }).sort({ position: 1, createdAt: 1 });
    const roles = await Role.find({ serverId }).sort({ position: -1 });
    const permissions = await getServerPermissions(req.user._id, serverId);

    res.status(200).json({
      success: true,
      server,
      channels,
      roles,
      permissions: Array.from(permissions),
      isOwner: server.ownerId.toString() === req.user._id.toString(),
    });
  } catch (error) {
    next(error);
  }
};

export const updateServer = async (req, res, next) => {
  try {
    const serverId = req.params.id;
    const allowed = await canInServer(req.user._id, serverId, PERMISSIONS.MANAGE_SERVER);
    if (!allowed) {
      throw new AppError('You do not have permission to manage this server.', 403);
    }

    const updated = await Server.findByIdAndUpdate(serverId, req.body, { new: true });
    res.status(200).json({
      success: true,
      server: updated,
    });
  } catch (error) {
    next(error);
  }
};

export const deleteServer = async (req, res, next) => {
  try {
    const serverId = req.params.id;
    const server = await Server.findById(serverId);
    if (!server) {
      throw new AppError('Server not found.', 404);
    }

    // Only server owner or platform admin can delete a server
    if (server.ownerId.toString() !== req.user._id.toString() && req.user.platformRole !== 'admin') {
      throw new AppError('Only the server owner can delete this server.', 403);
    }

    await Server.findByIdAndDelete(serverId);
    await ServerMember.deleteMany({ serverId });
    await Channel.deleteMany({ serverId });
    await Role.deleteMany({ serverId });
    await Invitation.deleteMany({ serverId });

    res.status(200).json({
      success: true,
      message: 'Server deleted successfully.',
    });
  } catch (error) {
    next(error);
  }
};

export const leaveServer = async (req, res, next) => {
  try {
    const serverId = req.params.id;
    const server = await Server.findById(serverId);
    if (!server) {
      throw new AppError('Server not found.', 404);
    }

    if (server.ownerId.toString() === req.user._id.toString()) {
      throw new AppError('Server owner cannot leave without transferring ownership first.', 400);
    }

    await ServerMember.findOneAndDelete({ serverId, userId: req.user._id });

    res.status(200).json({
      success: true,
      message: 'You have left the server.',
    });
  } catch (error) {
    next(error);
  }
};

export const getMembers = async (req, res, next) => {
  try {
    const serverId = req.params.id;
    const isMember = await ServerMember.findOne({ serverId, userId: req.user._id });
    if (!isMember && req.user.platformRole !== 'admin') {
      throw new AppError('Access denied.', 403);
    }

    const members = await ServerMember.find({ serverId })
      .populate('userId', 'username displayName avatarUrl customStatus presenceStatus')
      .populate('roles');

    const formatted = members
      .filter(m => m.userId)
      .map(m => {
        const livePresence = presenceManager.getUserPresence(m.userId._id);
        return {
          _id: m._id,
          user: {
            _id: m.userId._id,
            username: m.userId.username,
            displayName: m.userId.displayName,
            avatarUrl: m.userId.avatarUrl,
            customStatus: m.userId.customStatus,
            presenceStatus: livePresence.status,
          },
          roles: m.roles,
          nickname: m.nickname,
          joinedAt: m.joinedAt,
        };
      });

    res.status(200).json({
      success: true,
      members: formatted,
    });
  } catch (error) {
    next(error);
  }
};

export const createInvitation = async (req, res, next) => {
  try {
    const serverId = req.params.id;
    const allowed = await canInServer(req.user._id, serverId, PERMISSIONS.CREATE_INVITES);
    if (!allowed) {
      throw new AppError('You do not have permission to create invite links.', 403);
    }

    const { expiresInHours = 24, maxUses = 0 } = req.body;
    const code = crypto.randomBytes(4).toString('hex'); // 8-char code

    let expiresAt = null;
    if (expiresInHours > 0) {
      expiresAt = new Date(Date.now() + expiresInHours * 60 * 60 * 1000);
    }

    const invite = await Invitation.create({
      serverId,
      code,
      creatorId: req.user._id,
      expiresAt,
      maxUses,
    });

    res.status(201).json({
      success: true,
      invitation: invite,
    });
  } catch (error) {
    next(error);
  }
};

export const redeemInvitation = async (req, res, next) => {
  try {
    const { code } = req.params;

    // 1. Find invite
    const invite = await Invitation.findOne({ code, isRevoked: false });
    if (!invite) {
      throw new AppError('Invalid or expired invitation link.', 404);
    }

    // 2. Check expiration
    if (invite.expiresAt && invite.expiresAt < new Date()) {
      throw new AppError('This invitation link has expired.', 410);
    }

    // 3. Check already member
    const existing = await ServerMember.findOne({
      serverId: invite.serverId,
      userId: req.user._id,
    });

    if (existing) {
      return res.status(200).json({
        success: true,
        message: 'You are already a member of this server.',
        serverId: invite.serverId,
      });
    }

    // 4. Atomic increment if maxUses > 0
    if (invite.maxUses > 0) {
      const updatedInvite = await Invitation.findOneAndUpdate(
        {
          _id: invite._id,
          useCount: { $lt: invite.maxUses },
          isRevoked: false,
        },
        { $inc: { useCount: 1 } },
        { returnDocument: 'after' }
      );

      if (!updatedInvite) {
        throw new AppError('This invitation has reached its maximum number of uses.', 410);
      }
    } else {
      await Invitation.findByIdAndUpdate(invite._id, { $inc: { useCount: 1 } });
    }

    // 5. Add default @everyone role
    const everyoneRole = await Role.findOne({ serverId: invite.serverId, isDefault: true });

    await ServerMember.create({
      serverId: invite.serverId,
      userId: req.user._id,
      roles: everyoneRole ? [everyoneRole._id] : [],
    });

    const server = await Server.findById(invite.serverId);

    res.status(200).json({
      success: true,
      message: 'Successfully joined server.',
      server,
    });
  } catch (error) {
    next(error);
  }
};

export const getRoles = async (req, res, next) => {
  try {
    const serverId = req.params.id;
    const roles = await Role.find({ serverId }).sort({ position: -1 });
    res.status(200).json({ success: true, roles });
  } catch (error) {
    next(error);
  }
};

export const createRole = async (req, res, next) => {
  try {
    const serverId = req.params.id;
    const allowed = await canInServer(req.user._id, serverId, PERMISSIONS.MANAGE_ROLES);
    if (!allowed) {
      throw new AppError('You do not have permission to manage roles.', 403);
    }

    const { name, color, permissions, position } = req.body;
    const role = await Role.create({
      serverId,
      name,
      color,
      permissions,
      position: position || 1,
    });

    res.status(201).json({ success: true, role });
  } catch (error) {
    next(error);
  }
};

export const updateRole = async (req, res, next) => {
  try {
    const roleId = req.params.id;
    const role = await Role.findById(roleId);
    if (!role) {
      throw new AppError('Role not found.', 404);
    }

    const allowed = await canInServer(req.user._id, role.serverId, PERMISSIONS.MANAGE_ROLES);
    if (!allowed) {
      throw new AppError('Permission denied.', 403);
    }

    const updated = await Role.findByIdAndUpdate(roleId, req.body, { new: true });
    res.status(200).json({ success: true, role: updated });
  } catch (error) {
    next(error);
  }
};

export const updateMemberRoles = async (req, res, next) => {
  try {
    const { id: serverId, userId } = req.params;
    const allowed = await canInServer(req.user._id, serverId, PERMISSIONS.MANAGE_ROLES);
    if (!allowed) {
      throw new AppError('Permission denied to assign roles.', 403);
    }

    const { roles } = req.body; // array of role IDs
    const member = await ServerMember.findOneAndUpdate(
      { serverId, userId },
      { roles },
      { new: true }
    ).populate('roles');

    res.status(200).json({ success: true, member });
  } catch (error) {
    next(error);
  }
};
