
# Krikbuzz Live - System Architecture

## 1. Overview

Krikbuzz Live is a full-stack real-time cricket application. It uses React for the user interface, Express for backend APIs, MongoDB for persistent storage and WebSockets for live communication.

## 2. Architecture

```text
             FAN / ADMIN
                  |
                  v
          REACT FRONTEND
             (Vercel)
                  |
          REST API / WebSocket
                  |
                  v
          EXPRESS BACKEND
              (Render)
                  |
       +----------+----------+
       |          |          |
       v          v          v
   MongoDB     Match      AI Services
    Atlas     Simulator    (Gemini)
       |          |
       |          v
       |      WebSocket
       |          |
       +------> Frontend
```

## 3. Frontend

The React application contains:

- Login: fan and admin authentication.
- Dashboard: match overview and scoreboard.
- BallFeed: ball-by-ball updates.
- PredictionPanel: over-run predictions.
- Leaderboard: prediction rankings.
- FanChat: real-time fan communication.
- AskMatch: match-related questions.

## 4. Backend

The Express backend is organized into:

- Routes: define API endpoints.
- Controllers: process requests and responses.
- Models: define MongoDB schemas.
- Middleware: authenticate users and authorize roles.
- Services: simulator, AI commentary and moderation.
- Socket: manage WebSocket connections and broadcasts.

## 5. Database

MongoDB stores:

- User accounts and roles.
- Match information.
- Ball-by-ball records.
- Predictions and scores.
- Fan chat messages.

## 6. Real-Time Communication

The match simulator generates ball events continuously.

Each ball is stored in MongoDB and broadcast through WebSockets. Connected clients receive updates without refreshing the page.

Clients can reconnect and request missed ball events using sequence numbers.

## 7. Authentication and Authorization

Users authenticate using email and password.

Passwords are hashed using bcrypt. JWT tokens are used for authenticated requests.

Fan accounts access normal match features. Admin-only operations require administrator authorization on the backend.

## 8. AI Integration

Gemini is integrated for match commentary and match-related question answering. Chat moderation also uses AI with fallback handling when quota is unavailable.

## 9. Deployment

- React frontend: Vercel
- Express backend: Render
- Database: MongoDB Atlas
- WebSocket endpoint: `/ws`
