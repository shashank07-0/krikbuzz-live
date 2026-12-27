
const Chat = require("../models/Chat");
const Match = require("../models/Match");
const { moderateMessage } = require("../services/moderationService");
const { broadcastChat } = require("../socket/socketHandler");

// In-memory rate limiter: maximum 5 messages per user per match in 10 seconds.
const messageTimestamps = new Map();

const sendChatMessage = async (req, res) => {
  try {
    const { text } = req.body || {};
    const matchId = req.params.id;
    const userId = req.user.id;

    // 1. Validate message
    if (!text || typeof text !== "string" || !text.trim()) {
      return res.status(400).json({
        message: "Message cannot be empty"
      });
    }

    const cleanText = text.trim();

    if (cleanText.length > 500) {
      return res.status(400).json({
        message: "Message cannot exceed 500 characters"
      });
    }

    // 2. Check whether match exists
    const match = await Match.findOne({ matchId });

    if (!match) {
      return res.status(404).json({
        message: "Match not found"
      });
    }

    // 3. Apply rate limit
    const now = Date.now();
    const key = `${matchId}:${userId}`;

    const recentMessages = (
      messageTimestamps.get(key) || []
    ).filter((timestamp) => now - timestamp < 10000);

    if (recentMessages.length >= 5) {
      return res.status(429).json({
        message: "Too many messages. Please wait 10 seconds."
      });
    }

    // 4. AI moderation
    let abusive;

    try {
      abusive = await moderateMessage(cleanText);
    } catch (error) {
      console.error("Moderation service failure:", {
        message: error.message,
        status: error.status,
        code: error.code
      });

      return res.status(503).json({
        message: "Chat moderation temporarily unavailable. Please try again later."
      });
    }

    // 5. Reject abusive messages
    if (abusive) {
      return res.status(422).json({
        message: "Your message violates chat guidelines."
      });
    }

    // 6. Save safe message to MongoDB
    const chat = await Chat.create({
      matchId,
      userId,
      username: req.user.name || "Fan",
      text: cleanText
    });

    // Count only successfully moderated and saved messages.
    recentMessages.push(now);
    messageTimestamps.set(key, recentMessages);

    // 7. Prepare response and WebSocket message
    const message = {
      id: chat._id,
      matchId: chat.matchId,
      userId: chat.userId,
      username: chat.username,
      text: chat.text,
      createdAt: chat.createdAt
    };

    // 8. Broadcast to connected fans
    broadcastChat(message);

    return res.status(201).json({
      message: "Message sent successfully",
      chat: message
    });

  } catch (error) {
    console.error("Chat controller error:", error);

    return res.status(500).json({
      message: "Unable to send chat message"
    });
  }
};

module.exports = { sendChatMessage };
