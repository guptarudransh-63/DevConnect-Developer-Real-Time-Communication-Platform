import { Notification } from '../models/Notification.js';
import { User } from '../models/User.js';

export const createNotification = async ({
  recipientId,
  senderId = null,
  type,
  title,
  message,
  data = {},
  io = null,
}) => {
  // Do not notify a user about their own action
  if (senderId && senderId.toString() === recipientId.toString()) {
    return null;
  }

  const notification = await Notification.create({
    recipientId,
    senderId,
    type,
    title,
    message,
    data,
  });

  const populated = await Notification.findById(notification._id).populate('senderId', 'username displayName avatarUrl');

  if (io) {
    io.to(`user:${recipientId}`).emit('notification:created', populated);
  }

  return populated;
};

export const parseMentionsAndNotify = async ({ content, sender, channel, server, messageId, io }) => {
  // Extract @username
  const mentionMatches = content.match(/@([a-zA-Z0-9_.-]+)/g);
  if (!mentionMatches) return;

  const usernames = [...new Set(mentionMatches.map(m => m.slice(1).toLowerCase()))];
  const mentionedUsers = await User.find({ username: { $in: usernames } });

  for (const user of mentionedUsers) {
    await createNotification({
      recipientId: user._id,
      senderId: sender._id,
      type: 'mention',
      title: `@${sender.displayName} mentioned you`,
      message: `In #${channel.name}: ${content.slice(0, 100)}`,
      data: {
        channelId: channel._id,
        serverId: server?._id,
        messageId,
      },
      io,
    });
  }
};
