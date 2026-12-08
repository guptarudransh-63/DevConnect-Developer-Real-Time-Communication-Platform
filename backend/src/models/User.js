import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    username: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      minlength: 3,
      maxlength: 30,
      index: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    passwordHash: {
      type: String,
      required: true,
      select: false,
    },
    displayName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 32,
    },
    avatarUrl: {
      type: String,
      default: '',
    },
    customStatus: {
      type: String,
      default: '',
      maxlength: 128,
    },
    presenceStatus: {
      type: String,
      enum: ['online', 'idle', 'dnd', 'offline'],
      default: 'offline',
    },
    platformRole: {
      type: String,
      enum: ['user', 'admin'],
      default: 'user',
    },
    settings: {
      mutedServers: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Server' }],
      mutedChannels: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Channel' }],
      mutedConversations: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Conversation' }],
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform: (doc, ret) => {
        delete ret.passwordHash;
        delete ret.__v;
        return ret;
      },
    },
  }
);

export const User = mongoose.model('User', userSchema);
