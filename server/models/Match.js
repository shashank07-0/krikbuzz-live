
const mongoose = require("mongoose");

const matchSchema = new mongoose.Schema(
  {
    matchId: {
      type: String,
      required: true,
      unique: true
    },

    teamA: {
      type: String,
      default: "India"
    },

    teamB: {
      type: String,
      default: "Australia"
    },

    innings: {
      type: Number,
      default: 1
    },

    runs: {
      type: Number,
      default: 0
    },

    wickets: {
      type: Number,
      default: 0
    },

    legalBalls: {
      type: Number,
      default: 0
    },

    lastSeq: {
      type: Number,
      default: 0
    },

    status: {
      type: String,
      default: "live"
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model("Match", matchSchema);
