
const mongoose = require("mongoose");

const chatSchema = new mongoose.Schema(
  {
    matchId: {
      type: String,
      required: true,
      index: true
    },

    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },

    username: {
      type: String,
      required: true
    },

    text: {
      type: String,
      required: true,
      maxlength: 500
    },

    createdAt: {
      type: Date,
      default: Date.now
    }
  }
);

chatSchema.index({ matchId: 1, createdAt: -1 });

module.exports = mongoose.model("Chat", chatSchema);
