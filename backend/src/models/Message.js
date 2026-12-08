import mongoose from 'mongoose';

const attachmentSchema = new mongoose.Schema(
  {
    url: { type: String, required: true },
    filename: { type: String, required: true },
    size: { type: Number, required: true },
    mimeType: { type: String, required: true },
  },
  { _id: false }
);

const reactionSchema = new mongoose.Schema(
  {
    emoji: { type: String, required: true },
    users: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  },
  { _id: false }
);

const messageSchema = new mongoose.Schema(
  {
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
    senderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    clientMsgId: {
      type: String,
      required: true,
      trim: true,
    },
    seq: {
      type: Number,
      required: true,
      index: true,
    },
    content: {
      type: String,
      default: '',
      maxlength: 4000,
    },
    type: {
      type: String,
      enum: ['text', 'system'],
      default: 'text',
    },
    replyTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Message',
    },
    attachments: [attachmentSchema],
    reactions: [reactionSchema],
    isPinned: {
      type: Boolean,
      default: false,
      index: true,
    },
    pinnedAt: {
      type: Date,
    },
    pinnedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    isEdited: {
      type: Boolean,
      default: false,
    },
    editedAt: {
      type: Date,
    },
    isDeleted: {
      type: Boolean,
      default: false,
      index: true,
    },
    deletedAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
  }
);

// Compound indexes for history cursor queries and clientMsgId idempotency
messageSchema.index(
  { channelId: 1, clientMsgId: 1 },
  { unique: true, partialFilterExpression: { channelId: { $exists: true } } }
);

messageSchema.index(
  { conversationId: 1, clientMsgId: 1 },
  { unique: true, partialFilterExpression: { conversationId: { $exists: true } } }
);

messageSchema.index({ channelId: 1, seq: -1 });
messageSchema.index({ conversationId: 1, seq: -1 });

// Text index for search
messageSchema.index({ content: 'text' });

export const Message = mongoose.model('Message', messageSchema);
