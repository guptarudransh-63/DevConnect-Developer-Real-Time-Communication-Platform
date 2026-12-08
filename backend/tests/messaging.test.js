import { setupTestDB } from './setup.js';
import { User } from '../src/models/User.js';
import { Channel } from '../src/models/Channel.js';
import { Server } from '../src/models/Server.js';
import * as messagingEngine from '../src/services/messagingEngine.js';

describe('Reliable Messaging Engine Tests', () => {
  setupTestDB();

  let user, user2, server, channel;
  const ts = Date.now();

  beforeAll(async () => {
    user = await User.create({
      username: `msg_author_${ts}`,
      email: `msg_author_${ts}@example.com`,
      passwordHash: 'hash',
      displayName: 'Message Author',
    });

    user2 = await User.create({
      username: `msg_reactor_${ts}`,
      email: `msg_reactor_${ts}@example.com`,
      passwordHash: 'hash',
      displayName: 'Reactor',
    });

    server = await Server.create({
      name: `Messaging Test Server ${ts}`,
      ownerId: user._id,
    });

    channel = await Channel.create({
      serverId: server._id,
      name: 'dev-chat',
      position: 0,
    });
  });

  test('Persists message with monotonic sequence number', async () => {
    const res1 = await messagingEngine.persistMessage({
      channelId: channel._id,
      senderId: user._id,
      clientMsgId: `client-uuid-1-${ts}`,
      content: 'First persistent message',
    });

    expect(res1.isDuplicate).toBe(false);
    expect(res1.message.seq).toBe(1);
    expect(res1.message.content).toBe('First persistent message');

    const res2 = await messagingEngine.persistMessage({
      channelId: channel._id,
      senderId: user._id,
      clientMsgId: `client-uuid-2-${ts}`,
      content: 'Second persistent message',
    });

    expect(res2.isDuplicate).toBe(false);
    expect(res2.message.seq).toBe(2);
  });

  test('Idempotency: Re-sending with identical clientMsgId returns existing message and does NOT increment sequence', async () => {
    const retryRes = await messagingEngine.persistMessage({
      channelId: channel._id,
      senderId: user._id,
      clientMsgId: `client-uuid-1-${ts}`, // duplicate client ID
      content: 'First persistent message (retry)',
    });

    expect(retryRes.isDuplicate).toBe(true);
    expect(retryRes.message.seq).toBe(1);
    expect(retryRes.message.content).toBe('First persistent message');
  });

  test('Cursor pagination: Retrieves messages before a sequence number', async () => {
    // Add 3 more messages
    for (let i = 3; i <= 5; i++) {
      await messagingEngine.persistMessage({
        channelId: channel._id,
        senderId: user._id,
        clientMsgId: `client-uuid-${i}-${ts}`,
        content: `Message ${i}`,
      });
    }

    // Get messages before seq 4
    const history = await messagingEngine.getMessageHistory({
      channelId: channel._id,
      beforeSeq: 4,
      limit: 2,
    });

    expect(history.messages.length).toBe(2);
    expect(history.messages[0].seq).toBe(2);
    expect(history.messages[1].seq).toBe(3);
    expect(history.hasMore).toBe(true);
  });

  test('Reactions: Toggling emoji reactions adds and removes atomically', async () => {
    const { message } = await messagingEngine.persistMessage({
      channelId: channel._id,
      senderId: user._id,
      clientMsgId: `react-msg-1-${ts}`,
      content: 'React to me!',
    });

    // Add reaction
    let reactions = await messagingEngine.toggleReaction({
      messageId: message._id,
      userId: user2._id,
      emoji: '🔥',
    });

    expect(reactions.length).toBe(1);
    expect(reactions[0].emoji).toBe('🔥');
    expect(reactions[0].users.length).toBe(1);

    // Toggle same reaction off
    reactions = await messagingEngine.toggleReaction({
      messageId: message._id,
      userId: user2._id,
      emoji: '🔥',
    });

    expect(reactions.length).toBe(0);
  });

  test('Reconnect recovery: recoverMissedMessages fetches messages > lastSeq in ascending order', async () => {
    const recovered = await messagingEngine.recoverMissedMessages({
      channelId: channel._id,
      lastSeq: 3,
    });

    expect(recovered.length).toBeGreaterThanOrEqual(2);
    expect(recovered[0].seq).toBe(4);
    expect(recovered[1].seq).toBe(5);
  });
});
