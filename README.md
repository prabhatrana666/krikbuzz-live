# 🏏 Krikbuzz Live

### Cricket meets intelligence.

A mobile-first, real-time cricket match centre built with **React, Node.js, Express, MongoDB and WebSockets**. Follow every delivery, track match statistics, predict the next over, compete on leaderboards and interact with AI-powered cricket insights.

<p align="center">
  <a href="https://krikbuzz-live-app.netlify.app/">
    <img src="./docs/images/krikbuzz-homepage.png" alt="Krikbuzz Live homepage – real-time cricket match centre" width="100%">
  </a>
</p>

<p align="center">
  <a href="https://krikbuzz-live-app.netlify.app/"><strong>🚀 Live Demo</strong></a> ·
  <a href="https://github.com/prabhatrana666/krikbuzz-live"><strong>📂 Source Code</strong></a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/React-Frontend-61DAFB?logo=react&logoColor=black" alt="React">
  <img src="https://img.shields.io/badge/Node.js-Backend-339933?logo=nodedotjs&logoColor=white" alt="Node.js">
  <img src="https://img.shields.io/badge/Express.js-API-000000?logo=express&logoColor=white" alt="Express">
  <img src="https://img.shields.io/badge/MongoDB-Database-47A248?logo=mongodb&logoColor=white" alt="MongoDB">
  <img src="https://img.shields.io/badge/WebSocket-Realtime-4B8BBE" alt="WebSocket">
</p>

---

## ✨ Features

| Feature | Description |
|---|---|
| 🔴 Live Match Centre | Real-time scoreboard with runs, wickets, overs and run rate. |
| 🏏 Ball-by-Ball Commentary | Follow every delivery with an automatically updating match feed. |
| ⚡ WebSocket Updates | Live match events with sequenced messages and reconnect replay. |
| 🎯 Over Predictions | Predict the next over's score and earn points. |
| 🏆 Leaderboard | Compete with other fans through prediction scores. |
| 💬 Fan Chat | Real-time match discussion with rate limiting and moderation. |
| 🤖 Ask the Match AI | Ask questions about match statistics using stored match data. |
| 🧠 AI Commentary | Asynchronous commentary generation for deliveries. |
| 🔐 Authentication | JWT-based signup/login and server-enforced fan/admin roles. |
| 🛠️ Admin Controls | Admin-only manual match simulation endpoint. |
| 📱 Responsive UI | Mobile-first interface for desktop, tablet and mobile. |

## 🖥️ Tech Stack

**Frontend**
- React
- Vite
- JavaScript
- CSS
- Native WebSocket client

**Backend**
- Node.js
- Express.js
- Native WebSocket (`ws`)
- JWT authentication
- REST API

**Database & Infrastructure**
- MongoDB
- Mongoose
- Redis (optional scale-out foundation)
- Docker Compose

**AI Integration**
- Google Gemini API
- Deterministic fallback for supported AI functionality

## 🏗️ Architecture

```text
              ┌─────────────────────┐
              │    React Frontend   │
              │   Mobile-first UI   │
              └──────────┬──────────┘
                         │
              ┌──────────┴──────────┐
              │                     │
         REST API              WebSocket
              │                     │
              ▼                     ▼
       ┌───────────────────────────────┐
       │       Express + Node.js       │
       │                               │
       │ Authentication & Authorization│
       │ Match & Prediction APIs       │
       │ Chat & AI Integration         │
       │ Live Match Simulator          │
       └───────────────┬───────────────┘
                       │
               ┌───────┴────────┐
               │                │
               ▼                ▼
          ┌─────────┐      ┌─────────┐
          │ MongoDB │      │ Gemini  │
          │ Storage │      │   API   │
          └─────────┘      └─────────┘
```

## 📁 Project Structure

```text
krikbuzz-live-project/
│
├── server/
│   ├── src/
│   │   ├── index.js
│   │   ├── models.js
│   │   ├── engine.js
│   │   └── ai.js
│   ├── .env.example
│   ├── package.json
│   └── TESTING.md
│
├── client/
│   ├── src/
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── style.css
│   ├── .env.example
│   ├── index.html
│   └── package.json
│
├── docs/
│   └── images/
│       └── krikbuzz-homepage.png
│
├── docker-compose.yml
└── README.md
```

## ⚙️ Getting Started

### Prerequisites

Install the following before running the project:

- [Node.js 20+](https://nodejs.org/)
- [MongoDB Community Server](https://www.mongodb.com/try/download/community) 7+
- [Git](https://git-scm.com/)
- [Docker Desktop](https://www.docker.com/products/docker-desktop/) (optional)
- [Google AI Studio API key](https://aistudio.google.com/apikey) (optional)

### 1. Clone the repository

```bash
git clone https://github.com/prabhatrana666/krikbuzz-live
cd krikbuzz-live-project
```

### 2. Start MongoDB and Redis (Optional Docker setup)

From the project root:

```bash
docker compose up -d
```

If you already have MongoDB installed locally, ensure its service is running instead.

### 3. Configure the backend

```bash
cd server
npm install
```

Create a `.env` file using `.env.example`:

```env
PORT=4000
MONGO_URI=mongodb://127.0.0.1:27017/krikbuzz
JWT_SECRET=YOUR_LONG_RANDOM_SECRET
CLIENT_ORIGIN=http://localhost:5173

ADMIN_EMAIL=admin@krikbuzz.local
ADMIN_PASSWORD=YOUR_STRONG_ADMIN_PASSWORD

GEMINI_API_KEY=
GEMINI_MODEL=gemini-2.0-flash

SIMULATOR_INTERVAL_MS=2500
```

Add your Gemini API key if you want to enable the configured Gemini integration.

Start the backend:

```bash
npm run dev
```

Backend API:

```text
http://localhost:4000
```

### 4. Configure the frontend

Open another terminal:

```bash
cd client
npm install
```

Create `.env` from `.env.example` and configure the frontend API URL if required by the application.

Start the frontend:

```bash
npm run dev
```

Open:

```text
http://localhost:5173
```

## 🔌 API Documentation

Base URL:

```text
http://localhost:4000
```

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/health` | Backend health check |
| POST | `/api/auth/signup` | Register a fan account |
| POST | `/api/auth/login` | Authenticate a user |
| GET | `/api/matches` | Get available matches |
| GET | `/api/matches/:id/balls?since=:seq` | Retrieve deliveries |
| POST | `/api/matches/:id/predictions` | Submit an over prediction |
| GET | `/api/matches/:id/leaderboard` | Get prediction leaderboard |
| POST | `/api/matches/:id/chat` | Send a chat message |
| POST | `/api/matches/:id/ask` | Ask a match-related AI question |
| POST | `/api/matches/:id/simulate` | Manually simulate a delivery (admin only) |

### WebSocket

Connect to:

```text
ws://localhost:4000/ws?matchId=demo&since=0
```

Example event:

```json
{
  "type": "ball",
  "seq": 1
}
```

The `since` parameter supports replaying missed deliveries after reconnecting.

## 🎯 Prediction System

Fans can predict the total runs scored in an over.

- One prediction per fan per over.
- Predictions lock when the over starts.
- Exact prediction: **10 points**.
- Adjacent prediction: **3 points**.
- Predictions are scored when the over is completed.

## 🔐 Security

- JWT-based authentication.
- Server-side fan/admin role enforcement.
- Admin-only simulation endpoint.
- Chat rate limit: 5 messages per 10 seconds.
- Chat moderation hook.
- Environment variables for secrets and API keys.
- Data-grounded Ask the Match responses.

**Security note:** Never commit `.env` files, API keys, database credentials or JWT secrets to GitHub.

## 📈 Scalability & Engineering Considerations

The current implementation is designed as a local demonstration and development foundation.

For large-scale production deployment:

- Deploy multiple stateless API and WebSocket instances.
- Use Redis Pub/Sub or a durable event stream for cross-instance event distribution.
- Retain MongoDB as the persistent replay source.
- Implement sticky WebSocket routing where required.
- Add Redis-based distributed rate limiting.
- Introduce WebSocket backpressure and event batching.
- Add database indexing, monitoring and automated backups.
- Perform concurrent-user and load testing.

Redis Pub/Sub alone does not provide durable event replay.

## 🧪 Testing

Test the following before deployment:

- User signup and login.
- Fan/admin authorization.
- Live delivery generation.
- Score and over calculations.
- WebSocket reconnect and event ordering.
- Prediction locking and scoring.
- Chat rate limiting and moderation.
- AI commentary persistence.
- Ask the Match accuracy and refusal for unsupported statistics.
- Mobile and desktop responsiveness.

See [`server/TESTING.md`](./server/TESTING.md) for additional testing instructions.

## 🚀 Future Improvements

- Progressive Web App (PWA).
- Push notifications for match events.
- Offline match-feed support.
- Voice-based Ask the Match.
- AI-generated innings summaries.
- Multi-match support.
- Advanced cricket analytics.
- Scalable Redis-based event distribution.

## 👨‍💻 Developer

**Prabhat Rana**

Full Stack Developer | MERN Stack | React | Node.js | MongoDB

- Portfolio: https://prabhatrana.online
- GitHub: https://github.com/prabhatrana666
- LinkedIn: https://www.linkedin.com/in/prabhat-rana/
- Email: prabhatrana.dev@gmail.com

## 📄 License

This project is developed as a full-stack cricket application demonstration. Add a suitable open-source license before distributing it publicly.

---

<p align="center">
  <strong>🏏 Krikbuzz Live — Built for the Love of Cricket.</strong>
  <br>
  Follow every ball. Predict every over. Experience the game intelligently.
</p>