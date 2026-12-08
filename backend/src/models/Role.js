import mongoose from 'mongoose';
import { ALL_PERMISSIONS } from '../constants/permissions.js';

const roleSchema = new mongoose.Schema(
  {
    serverId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Server',
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 32,
    },
    color: {
      type: String,
      default: '#99aab5',
    },
    permissions: [
      {
        type: String,
        enum: ALL_PERMISSIONS,
      },
    ],
    position: {
      type: Number,
      default: 0,
    },
    isDefault: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

roleSchema.index({ serverId: 1, position: -1 });

export const Role = mongoose.model('Role', roleSchema);
