import { z } from 'zod';
import { ALL_PERMISSIONS } from '../constants/permissions.js';

export const registerSchema = z.object({
  username: z
    .string()
    .min(3, 'Username must be at least 3 characters')
    .max(30, 'Username cannot exceed 30 characters')
    .regex(/^[a-zA-Z0-9_.-]+$/, 'Username can only contain letters, numbers, underscores, dots and dashes'),
  email: z.string().email('Invalid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  displayName: z.string().min(1, 'Display name is required').max(32, 'Display name cannot exceed 32 characters'),
  avatarUrl: z.string().url().optional().or(z.literal('')),
});

export const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(1, 'Password is required'),
});

export const updateProfileSchema = z.object({
  displayName: z.string().min(1).max(32).optional(),
  avatarUrl: z.string().url().optional().or(z.literal('')),
  customStatus: z.string().max(128).optional(),
  presenceStatus: z.enum(['online', 'idle', 'dnd', 'offline']).optional(),
});

export const createServerSchema = z.object({
  name: z.string().min(2, 'Server name must be at least 2 characters').max(100),
  description: z.string().max(1024).optional().default(''),
  iconUrl: z.string().url().optional().or(z.literal('')),
  isPrivate: z.boolean().optional().default(false),
});

export const updateServerSchema = z.object({
  name: z.string().min(2).max(100).optional(),
  description: z.string().max(1024).optional(),
  iconUrl: z.string().url().optional().or(z.literal('')),
  isPrivate: z.boolean().optional(),
});

export const createChannelSchema = z.object({
  name: z.string().min(1).max(100).regex(/^[a-zA-Z0-9_-]+$/, 'Channel name can only contain letters, numbers, hyphens, and underscores'),
  topic: z.string().max(1024).optional().default(''),
  type: z.enum(['text', 'voice']).optional().default('text'),
  category: z.string().max(64).optional().default('TEXT CHANNELS'),
  isPrivate: z.boolean().optional().default(false),
});

export const updateChannelSchema = z.object({
  name: z.string().min(1).max(100).regex(/^[a-zA-Z0-9_-]+$/).optional(),
  topic: z.string().max(1024).optional(),
  category: z.string().max(64).optional(),
  position: z.number().int().optional(),
  isPrivate: z.boolean().optional(),
});

export const createRoleSchema = z.object({
  name: z.string().min(1).max(32),
  color: z.string().regex(/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/, 'Invalid hex color').optional().default('#99aab5'),
  permissions: z.array(z.enum(ALL_PERMISSIONS)).optional().default([]),
  position: z.number().int().optional().default(1),
});

export const updateRoleSchema = z.object({
  name: z.string().min(1).max(32).optional(),
  color: z.string().regex(/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/).optional(),
  permissions: z.array(z.enum(ALL_PERMISSIONS)).optional(),
  position: z.number().int().optional(),
});

export const createInviteSchema = z.object({
  expiresInHours: z.number().nonnegative().optional().default(24), // 0 = never
  maxUses: z.number().int().nonnegative().optional().default(0), // 0 = unlimited
});

export const sendMessageSchema = z.object({
  clientMsgId: z.string().min(1, 'clientMsgId is required'),
  content: z.string().max(4000).optional().default(''),
  replyTo: z.string().optional(),
  attachments: z
    .array(
      z.object({
        url: z.string(),
        filename: z.string(),
        size: z.number(),
        mimeType: z.string(),
      })
    )
    .optional()
    .default([]),
}).refine(data => data.content.trim().length > 0 || data.attachments.length > 0, {
  message: 'Message must contain text content or at least one attachment',
});

export const editMessageSchema = z.object({
  content: z.string().min(1, 'Content cannot be empty').max(4000),
});

export const reactionSchema = z.object({
  emoji: z.string().min(1).max(16),
});

export const createConversationSchema = z.object({
  recipientId: z.string().min(1, 'recipientId is required'),
});

export const markReadSchema = z.object({
  seq: z.number().int().nonnegative(),
});
