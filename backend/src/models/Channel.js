import mongoose from 'mongoose';

const channelSchema = new mongoose.Schema(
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
      lowercase: true,
      minlength: 1,
      maxlength: 100,
    },
    topic: {
      type: String,
      default: '',
      maxlength: 1024,
    },
    type: {
      type: String,
      enum: ['text', 'voice'],
      default: 'text',
    },
    category: {
      type: String,
      default: 'TEXT CHANNELS',
      trim: true,
    },
    position: {
      type: Number,
      default: 0,
    },
    isPrivate: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

channelSchema.index({ serverId: 1, position: 1 });

export const Channel = mongoose.model('Channel', channelSchema);
