
const WebSocket = require("ws");
const Ball = require("../models/Ball");

const clients = new Map();

const sendMessage = (ws, data) => {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(data));
  }
};

const sendBall = (ws, ball) => {
  sendMessage(ws, {
    type: "ball",
    ...ball
  });
};

const initializeSocket = (httpServer) => {
  const wss = new WebSocket.Server({
    server: httpServer,
    path: "/ws"
  });

  wss.on("connection", (ws, request) => {
    const url = new URL(request.url, "http://localhost");

    const matchId = url.searchParams.get("matchId") || "demo";
    const since = Math.max(
      0,
      Number(url.searchParams.get("since")) || 0
    );

    const client = {
      matchId,
      replaying: true,
      pending: []
    };

    clients.set(ws, client);

    console.log(`WebSocket connected: ${matchId}, since=${since}`);

    ws.on("close", () => {
      clients.delete(ws);
      console.log(`WebSocket disconnected: ${matchId}`);
    });

    ws.on("error", (error) => {
      console.error("WebSocket error:", error.message);
      clients.delete(ws);
    });

    // Replay missed balls
    (async () => {
      try {
        const missedBalls = await Ball.find({
          matchId,
          seq: { $gt: since }
        })
          .sort({ seq: 1 })
          .lean();

        if (ws.readyState !== WebSocket.OPEN) return;

        let lastSeq = since;

        for (const ball of missedBalls) {
          if (ball.seq > lastSeq) {
            sendBall(ws, ball);
            lastSeq = ball.seq;
          }
        }

        // Deliver balls received while replay was running
        client.pending.sort((a, b) => a.seq - b.seq);

        for (const ball of client.pending) {
          if (ball.seq > lastSeq) {
            sendBall(ws, ball);
            lastSeq = ball.seq;
          }
        }

        client.pending = [];
        client.replaying = false;

        console.log(`WebSocket replay completed: ${matchId}`);

      } catch (error) {
        console.error("WebSocket replay error:", error.message);

        if (ws.readyState === WebSocket.OPEN) {
          ws.close(1011, "Replay failed");
        }
      }
    })();
  });

  console.log("Native WebSocket server ready at /ws");

  return wss;
};

const broadcastBall = (ball) => {
  for (const [ws, client] of clients.entries()) {
    if (client.matchId !== ball.matchId) continue;

    if (client.replaying) {
      client.pending.push(ball);
    } else {
      sendBall(ws, ball);
    }
  }
};

const broadcastChat = (message) => {
  for (const [ws, client] of clients.entries()) {
    if (client.matchId === message.matchId) {
      sendMessage(ws, {
        type: "chat",
        ...message
      });
    }
  }
};

const broadcastCommentary = (data) => {
  for (const [ws, client] of clients.entries()) {
    if (client.matchId === data.matchId) {
      sendMessage(ws, {
        type: "commentary",
        seq: data.seq,
        commentary: data.commentary
      });
    }
  }
};

module.exports = {
  initializeSocket,
  broadcastBall,
  broadcastChat,
  broadcastCommentary
};
