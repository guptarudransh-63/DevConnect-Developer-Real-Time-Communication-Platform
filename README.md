# DevConnect — Full-Stack Real-Time Communication Platform

DevConnect is a Discord-inspired, production-grade real-time communication platform built for developer communities, engineering teams, and collaborative groups.

Built with **Node.js, Express, MongoDB, Socket.IO, React, Vite, and Tailwind CSS**.

---

## ✨ Features

- **Reliable Messaging Engine**:
  - Client-generated `clientMsgId` with idempotency guarantees (duplicate retry protection).
  - Monotonically increasing atomic sequence numbers (`seq: 1, 2, 3...`) per channel.
  - Stable cursor-based pagination (`beforeSeq`, `afterSeq`).
  - Strict persistence acknowledgments (`message:acknowledged` / socket ack callbacks).
  - Reconnect recovery protocol (`message:recover` streams missed messages after drops).
  - Unread message tracking, read receipt cursors, and visual unread divider.
- **Server & Community Management**:
  - Create and customize servers with icons, descriptions, and privacy toggles.
  - Channels & categories (Text channels, voice placeholders).
  - Atomic invitation redemption (`/join/DEVCONNECT` with usage limits and expiry).
  - Role management with colors and hierarchical permissions.
- **Centralized Precedence Authorization Engine**:
  - Platform Admin $\to$ Server Owner $\to$ Server Administrator $\to$ Channel Member/Role Overrides $\to$ Server Roles $\to$ `@everyone` $\to$ Resource Ownership.
- **Direct Messaging (1-to-1 DMs)**:
  - Private conversations with composite unique participant index.
  - End-to-end participant verification on REST and Socket.IO.
- **Presence & Ephemeral State**:
  - Live statuses: `online`, `idle`, `dnd`, `offline`.
  - Multi-tab presence tracking: closing one browser tab does not mark user offline while another tab remains open.
  - Throttled and auto-expiring ephemeral typing indicators ("Alice is typing...").
- **Rich Messaging Interactions**:
  - Inline replies with branch preview.
  - Emoji reactions with live user counters.
  - Soft deletion (preserves sequence order and reply references).
  - Message editing with `(edited)` tags.
  - Pinned messages drawer with jump-to-message.
  - File and image attachment uploads with MIME-type allowlists and size limits.
- **Permission-Scoped Search**:
  - Live query search across channels and DMs with keyword highlighting.
  - Strict authorization checks preventing unauthorized message leakage.
- **In-App Notification Center**:
  - Real-time notifications for mentions, DMs, replies, and server events.
  - Unread notification count badge and mark-all-read.
- **Swagger / OpenAPI Documentation**:
  - Interactive API docs available at `http://localhost:5001/api/v1/docs`.

---

## 🛠️ Technology Stack

| Layer | Technology |
|---|---|
| **Frontend** | React 18, Vite, Tailwind CSS, Lucide React, Zustand, Axios, date-fns |
| **Backend** | Node.js, Express.js (ES Modules), Socket.IO, Helmet, Cookie-Parser, Multer |
| **Database** | MongoDB with Mongoose ODM |
| **Authentication** | JWT stored in secure HttpOnly cookies, bcryptjs password hashing |
| **Validation** | Zod schemas across all request bodies and query parameters |
| **Testing** | Jest, Supertest, Socket.IO Client (Integration Test Suite) |
| **API Docs** | Swagger UI (`swagger-ui-express` & `swagger-jsdoc`) |

---

## 🚀 Quick Start Guide

### 1. Prerequisites
- **Node.js** v18+ and **npm**
- **MongoDB** running locally on port 27017 (e.g. `mongodb://127.0.0.1:27017/devconnect`)

### 2. Installation
Install dependencies for both backend and frontend:
```bash
# Backend dependencies
cd backend && npm install

# Frontend dependencies
cd ../frontend && npm install
```

### 3. Seed Demo Data
Populate the database with demo users, the "DevConnect Community" server, channels, and sample messages:
```bash
npm run seed
```

### 4. Run the Application
Start the backend server and frontend development server in two terminal windows:

**Terminal 1 (Backend - Port 5001):**
```bash
npm run dev:backend
```

**Terminal 2 (Frontend - Port 5173):**
```bash
npm run dev:frontend
```

Open your browser to:
**`http://localhost:5173`**

Interactive API Docs:
**`http://localhost:5001/api/v1/docs`**

---

## 👥 Seeded Demo Accounts

All demo accounts use password: **`Password123!`**

| Name | Email | Role | Features to Test |
|---|---|---|---|
| **Alice Developer** | `alice@devconnect.local` | Server Owner | Server management, roles, channel creation, invite links |
| **Bob Engineer** | `bob@devconnect.local` | Core Contributor | Chatting, pinning messages, file uploads, reactions |
| **Charlie DevOps** | `charlie@devconnect.local` | Developer | Real-time messaging, typing indicators, idle presence |
| **David Junior** | `david@devconnect.local` | Developer | Direct messaging with Alice, search, notifications |
| **Alex Admin** | `admin@devconnect.local` | Platform Admin | Global administrative override across all servers |

> 💡 **Tip**: The login screen includes **Instant 1-Click Demo Login** buttons for all demo users. You can also open an incognito window to simulate two users chatting in real time!

---

## 🧪 Running Automated Tests

Run the full Jest & Supertest integration suite (covers authentication, permissions precedence, reliable messaging idempotency, socket persistence acknowledgments, and reconnect recovery):

```bash
npm test
```

Expected output:
```
Test Suites: 5 passed, 5 total
Tests:       22 passed, 22 total
```

---

## 📂 Project Structure

```
.
├── backend/
│   ├── src/
│   │   ├── config/          # Database, Environment, Swagger configuration
│   │   ├── constants/       # Permissions constants & default role bits
│   │   ├── controllers/     # Express route controllers
│   │   ├── middleware/      # Auth, Zod validation, Multer uploads, Error handling
│   │   ├── models/          # Mongoose models (User, Server, Channel, Message, etc.)
│   │   ├── routes/          # REST API v1 routes (/api/v1/*)
│   │   ├── scripts/         # Seed script with demo accounts and community
│   │   ├── services/        # Reliable messaging engine, Permissions, Presence, Search
│   │   ├── sockets/         # Socket.IO event handlers and recovery protocol
│   │   ├── app.js           # Express app setup and middleware
│   │   └── server.js        # Server bootstrapping (HTTP + Socket.IO)
│   ├── tests/               # Automated integration test suite
│   ├── uploads/             # Local attachment storage
│   ├── .env.example
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── api/             # Axios client with credentials
│   │   ├── components/      # UI components (Chat, Layout, Modals, Common)
│   │   ├── socket/          # Resilient Socket.IO client
│   │   ├── stores/          # Zustand stores (Auth, Server, Message, Presence, UI)
│   │   ├── App.jsx          # Root application component
│   │   ├── index.css        # Tailwind directives and custom Discord scrollbars
│   │   └── main.jsx         # DOM mount
│   ├── index.html
│   ├── tailwind.config.js
│   ├── vite.config.js
│   └── package.json
├── ARCHITECTURE.md          # Technical design & reliable messaging engine doc
├── README.md
└── package.json             # Root runner scripts
```
