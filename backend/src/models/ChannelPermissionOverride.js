import mongoose from 'mongoose';
import { ALL_PERMISSIONS } from '../constants/permissions.js';

const channelPermissionOverrideSchema = new mongoose.Schema(
  {
    channelId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Channel',
      required: true,
      index: true,
    },
    targetType: {
      type: String,
      enum: ['role', 'member'],
      required: true,
    },
    targetId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
    },
    allow: [
      {
        type: String,
        enum: ALL_PERMISSIONS,
      },
    ],
    deny: [
      {
        type: String,
        enum: ALL_PERMISSIONS,
      },
    ],
  },
  {
    timestamps: true,
  }
);

channelPermissionOverrideSchema.index(
  { channelId: 1, targetType: 1, targetId: 1 },
  { unique: true }
);

export const ChannelPermissionOverride = mongoose.model(
  'ChannelPermissionOverride',
  channelPermissionOverrideSchema
);
