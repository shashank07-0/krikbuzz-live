const express = require("express");
const router = express.Router();

const { sendChatMessage } = require("../controllers/chatController");
const { protect } = require("../middleware/authMiddleware");

router.post("/:id/chat", protect, sendChatMessage);

module.exports = router;