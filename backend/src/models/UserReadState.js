import mongoose from 'mongoose';

const userReadStateSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    channelId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Channel',
      index: true,
    },
    conversationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Conversation',
      index: true,
    },
    lastReadSeq: {
      type: Number,
      default: 0,
    },
    lastReadAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

userReadStateSchema.index(
  { userId: 1, channelId: 1 },
  { unique: true, partialFilterExpression: { channelId: { $exists: true } } }
);

userReadStateSchema.index(
  { userId: 1, conversationId: 1 },
  { unique: true, partialFilterExpression: { conversationId: { $exists: true } } }
);

export const UserReadState = mongoose.model('UserReadState', userReadStateSchema);
