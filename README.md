
# Krikbuzz Live 🏏

A real-time cricket experience platform built with React, Node.js, Express and MongoDB.

## Features

- Live cricket scoreboard with automatic updates.
- Ball-by-ball match feed.
- Real-time updates using WebSockets.
- Fan and Admin authentication.
- Match predictions and points leaderboard.
- Live fan chat with moderation.
- AI-powered match commentary and Ask the Match.

## Tech Stack

**Frontend:** React, Vite, CSS, Axios  
**Backend:** Node.js, Express.js  
**Database:** MongoDB Atlas, Mongoose  
**Real-time:** WebSocket (ws)  
**AI:** Google Gemini  
**Deployment:** Vercel and Render

## Project Structure

```text
krikbuzz-live/
├── client/
│   └── src/
│       ├── components/
│       ├── pages/
│       └── services/
├── server/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── services/
│   └── socket/
├── README.md
└── ARCHITECTURE.md
```

## Run Locally

### Backend

```bash
cd server
npm install
npm run dev
```

Configure the required environment variables in `server/.env`.

### Frontend

```bash
cd client
npm install
npm run dev
```

## Deployment

- Frontend: https://krikbuzz-live-peach-seven.vercel.app
- Backend: https://krikbuzz-live-lqmy.onrender.com

## Author

Developed as a full-stack real-time cricket platform project.
