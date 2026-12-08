# DevConnect Architecture & Technical Specification

DevConnect is a production-grade, Discord-inspired real-time communication platform designed for developer communities, engineering organizations, and collaborative teams.

---

## 1. High-Level System Architecture

```mermaid
flowchart TD
    subgraph Frontend["React 18 + Vite + Tailwind CSS"]
        UI["User Interface (Chat, Channels, DMs, Modals)"]
        Zustand["Zustand Stores (Auth, Server, Message, Presence, Notification)"]
        SocketClient["Resilient Socket.IO Client (Ack, Recovery, Typing)"]
        ApiClient["Axios (HttpOnly Cookie Authentication)"]
    end

    subgraph Backend["Node.js + Express + Socket.IO"]
        AuthMiddleware["JWT Authentication Middleware"]
        PermissionEngine["Centralized Authorization Engine"]
        ReliableEngine["Reliable Messaging Engine"]
        PresenceManager["Ephemeral Multi-Socket Presence Manager"]
        SearchService["Permission-Scoped Search Service"]
        NotificationService["In-App Notification Dispatcher"]
        RestRouter["REST API v1 (/api/v1/*)"]
        SocketRouter["Socket.IO Event Handlers"]
    end

    subgraph Database["MongoDB (Mongoose)"]
        Users[(Users)]
        Servers[(Servers & Members)]
        Roles[(Roles & Channel Overrides)]
        Channels[(Channels)]
        Messages[(Messages & Sequences)]
        Counters[(Atomic Monotonic Counters)]
        ReadStates[(User Read States)]
        Notifications[(Notifications)]
        AuditLogs[(Audit Logs)]
    end

    UI --> Zustand
    Zustand --> SocketClient
    Zustand --> ApiClient
    ApiClient --> RestRouter
    SocketClient --> SocketRouter

    RestRouter --> AuthMiddleware --> PermissionEngine
    SocketRouter --> AuthMiddleware --> PermissionEngine
    PermissionEngine --> ReliableEngine
    ReliableEngine --> Database
    PresenceManager -.-> SocketClient
```

---

## 2. The Reliable Messaging Engine

The cornerstone of DevConnect is its resilient messaging engine designed for network drops, duplicate submissions, strictly ordered message history, and reconnect recovery.

### A. Client Message IDs and Idempotency
- Every client-generated outgoing message includes a unique `clientMsgId` (e.g. `cmsg_1713..._a8f9`).
- MongoDB enforces a compound unique partial index:
  ```javascript
  messageSchema.index(
    { channelId: 1, clientMsgId: 1 },
    { unique: true, partialFilterExpression: { channelId: { $exists: true } } }
  );
  ```
- **Duplicate Handling**: If a network drop or client timeout triggers a retry with the same `clientMsgId`, MongoDB code 11000 duplicate key error is caught. The server safely fetches the already-persisted message and returns it as a success acknowledgment `{ status: 'persisted', isDuplicate: true, message }`.
- **Side-Effect Prevention**: Duplicate submissions do **not** trigger duplicate socket broadcasts, do not increment channel unread counters, and do not fire duplicate notifications.

### B. Gap-Free Monotonic Sequence Numbering & Cursor Pagination
- Rather than relying on non-authoritative client timestamps or unstable offsets, every channel and DM thread maintains an atomic counter in MongoDB:
  ```javascript
  const counter = await Counter.findOneAndUpdate(
    { _id: `channel:${channelId}` },
    { $inc: { seq: 1 } },
    { upsert: true, returnDocument: 'after' }
  );
  ```
- Every message is assigned a canonical, monotonically increasing sequence number `seq: 1, 2, 3...`.
- Cursor pagination uses stable `seq` boundaries:
  `GET /api/v1/channels/:id/messages?beforeSeq=100&limit=50`
  This guarantees that new incoming messages never shift pagination offsets or cause duplicate items.

### C. Delivery Acknowledgments
- Message submission over Socket.IO uses explicit acknowledgment callbacks:
  ```javascript
  socket.emit('message:send', payload, (ack) => {
    // ack: { status: 'persisted', isDuplicate: false, message: ... }
  });
  ```
- The acknowledgment is dispatched **strictly after** MongoDB confirms document write.
- The client transitions the message state from `sending` $\to$ `persisted`.

### D. Reconnect Recovery Protocol (`message:recover`)
When a client experiences temporary packet loss, socket disconnection, or page refresh:
1. Re-authenticates socket connection via JWT handshake.
2. Re-joins only authorized channel and conversation rooms.
3. Emits `message:recover` with `{ channelId, lastSeq }`.
4. Server queries `{ channelId, seq: { $gt: lastSeq } }` sorted by `seq: 1`.
5. Server streams back all missed messages.
6. The client merges and deduplicates recovered messages against its local Zustand cache without flicker.

---

## 3. Centralized Permission Precedence Model

DevConnect enforces permissions on both REST API endpoints and Socket.IO event handlers through a centralized authorization engine:

```
[1. Platform Administrator] (Global override: all permissions granted)
        │
[2. Server Owner] (Full server authority: all permissions granted)
        │
[3. Server Member Check] (Non-members denied access: 403 Forbidden)
        │
[4. Server Administrator Role] (Bypasses all channel-level denies)
        │
[5. Channel Member Override] (Member-specific allow/deny overrides)
        │
[6. Channel Role Overrides] (Role-specific allow/deny overrides)
        │
[7. Server Roles Union] (Union of permissions across all assigned roles)
        │
[8. Default @everyone Role] (Base permissions granted to all members)
        │
[9. Resource Ownership] (Author can edit/delete own messages subject to policy)
```

### Supported Permissions
- `ADMINISTRATOR`: Superuser permission bypassing channel restrictions.
- `VIEW_CHANNELS`: Required to see channels and receive messages.
- `SEND_MESSAGES`: Required to submit new messages.
- `MANAGE_MESSAGES`: Delete messages authored by other users.
- `MANAGE_CHANNELS`: Create, rename, reorder, or delete channels.
- `MANAGE_ROLES`: Create, modify, and assign server roles.
- `MANAGE_SERVER`: Edit server name, description, and icon.
- `CREATE_INVITES`: Generate server invitation links.
- `ATTACH_FILES`: Upload image and file attachments.
- `ADD_REACTIONS`: React to messages with emojis.
- `PIN_MESSAGES`: Pin messages in a channel.

---

## 4. Multi-Tab Presence & Ephemeral Typing Engine

### A. Presence Tracking
- Handled in-memory via `PresenceManager` mapping `userId -> Set<socketId>`.
- **Multi-Tab Safety**: If a user opens 3 tabs, closing one tab removes only that `socketId`. The user transitions to `offline` only when `userSockets.get(userId).size === 0`.
- Supported presence statuses: `online`, `idle`, `dnd`, `offline`.
- Custom statuses (e.g., "⚡ Shipping code") update across all connected clients in real time.

### B. Ephemeral Typing Indicators
- Emits `typing:start` and `typing:stop` over the relevant channel or conversation room.
- Client throttles emissions to at most once per 2 seconds.
- Server maintains an auto-expiring timer (5000ms) per user per room to automatically clean up stale typing states if a client abruptly disconnects or closes their laptop.
- Typing indicators are completely ephemeral and never incur database disk writes.

---

## 5. Direct Messages Privacy & Composite Indexes

- 1-to-1 Direct Messages use a unique composite key `participantKey` consisting of the two participant user IDs sorted lexicographically: `[userA, userB].sort().join(':')`.
- This ensures that concurrent requests to initiate a DM between Alice and Bob always resolve to the exact same conversation document.
- **Privacy Enforcement**: Both REST routes and Socket.IO room joins verify that `req.user._id` belongs to `conversation.participants`. Outsiders receive an explicit `403 Forbidden`.

---

## 6. Horizontal Scaling Strategy

While DevConnect runs as a single unified service for local development, it is architecturally structured for multi-instance horizontal scaling:
1. **Socket.IO Redis Adapter**: Replace in-memory socket adapter with `@socket.io/redis-adapter` so events emitted on Node instance A broadcast seamlessly to clients connected to Node instance B.
2. **Distributed Presence**: Replace `PresenceManager`'s in-memory maps with Redis Hash sets (`HSET user:presence <userId> <status>`) and sorted sets for connection heartbeats.
3. **Database Sharding**: MongoDB collections (`messages`, `servers`, `channels`) can be sharded on `serverId` or `channelId` for high-throughput partitioning.
