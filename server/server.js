
require("dotenv").config();

const express = require("express");
const cors = require("cors");
const http = require("http");

const connectDB = require("./config/db");
const Match = require("./models/Match");

const authRoutes = require("./routes/authRoutes");
const matchRoutes = require("./routes/matchRoutes");
const chatRoutes = require("./routes/chatRoutes");
const askRoutes = require("./routes/askRoutes");
const predictionRoutes = require("./routes/predictionRoutes");

const {
  initializeSocket
} = require("./socket/socketHandler");

const {
  startSimulator
} = require("./services/matchSimulator");

const app = express();

// Middleware MUST be registered before routes
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Health check
app.get("/api/health", (req, res) => {
  res.json({ status: "ok" });
});

// API routes
app.use("/api/auth", authRoutes);
app.use("/api/matches", matchRoutes);
app.use("/api/matches", predictionRoutes);
app.use("/api/matches", chatRoutes);
app.use("/api/matches", askRoutes);

// HTTP and WebSocket server
const httpServer = http.createServer(app);

initializeSocket(httpServer);

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  await connectDB();

  // Create demo match if it doesn't exist
  await Match.findOneAndUpdate(
    { matchId: "demo" },
    {
      $setOnInsert: {
        matchId: "demo",
        teamA: "India",
        teamB: "Australia",
        innings: 1,
        runs: 0,
        wickets: 0,
        legalBalls: 0,
        lastSeq: 0,
        status: "live"
      }
    },
    {
      upsert: true,
      returnDocument: "after"
    }
  );

  httpServer.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
    startSimulator();
  });
};

startServer().catch((error) => {
  console.error("Server startup failed:", error);
  process.exit(1);
});
