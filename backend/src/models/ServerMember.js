import mongoose from 'mongoose';

const serverMemberSchema = new mongoose.Schema(
  {
    serverId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Server',
      required: true,
      index: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    roles: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Role',
      },
    ],
    nickname: {
      type: String,
      default: '',
      maxlength: 32,
    },
    joinedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

serverMemberSchema.index({ serverId: 1, userId: 1 }, { unique: true });

export const ServerMember = mongoose.model('ServerMember', serverMemberSchema);
