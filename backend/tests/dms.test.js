import request from 'supertest';
import { createApp } from '../src/app.js';
import { setupTestDB } from './setup.js';
import { User } from '../src/models/User.js';
import { Conversation } from '../src/models/Conversation.js';
import { createToken } from '../src/services/authService.js';

describe('Direct Messaging & Privacy Tests', () => {
  setupTestDB();
  const app = createApp();

  let alice, bob, eve, aliceToken, eveToken, conversation;
  const ts = Date.now();

  beforeAll(async () => {
    alice = await User.create({
      username: `dm_alice_${ts}`,
      email: `dm_alice_${ts}@example.com`,
      passwordHash: 'hash',
      displayName: 'Alice DM',
    });

    bob = await User.create({
      username: `dm_bob_${ts}`,
      email: `dm_bob_${ts}@example.com`,
      passwordHash: 'hash',
      displayName: 'Bob DM',
    });

    eve = await User.create({
      username: `dm_eve_${ts}`,
      email: `dm_eve_${ts}@example.com`,
      passwordHash: 'hash',
      displayName: 'Eve Snooper',
    });

    aliceToken = createToken(alice);
    eveToken = createToken(eve);
  });

  test('Creates or retrieves unique 1-to-1 conversation', async () => {
    const res = await request(app)
      .post('/api/v1/conversations')
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({ recipientId: bob._id.toString() });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.conversation).toBeDefined();

    conversation = res.body.conversation;
    expect(conversation.participants.length).toBe(2);
  });

  test('Alice can send a direct message in conversation', async () => {
    const res = await request(app)
      .post(`/api/v1/conversations/${conversation._id}/messages`)
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({
        clientMsgId: `dm-alice-1-${ts}`,
        content: 'Top secret developer message',
      });

    expect(res.status).toBe(201);
    expect(res.body.message.content).toBe('Top secret developer message');
    expect(res.body.message.seq).toBe(1);
  });

  test('Privacy Enforcement: Eve (non-participant) is rejected with 403', async () => {
    const res = await request(app)
      .get(`/api/v1/conversations/${conversation._id}/messages`)
      .set('Authorization', `Bearer ${eveToken}`);

    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
  });

  test('Alice can mark conversation as read', async () => {
    const res = await request(app)
      .post(`/api/v1/conversations/${conversation._id}/read`)
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({ seq: 1 });

    expect(res.status).toBe(200);
    expect(res.body.readState.lastReadSeq).toBe(1);
  });
});
