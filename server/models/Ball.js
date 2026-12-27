
const mongoose = require("mongoose");

const ballSchema = new mongoose.Schema(
  {
    matchId: {
      type: String,
      required: true
    },

    seq: {
      type: Number,
      required: true
    },

    innings: {
      type: Number,
      default: 1
    },

    over: {
      type: Number,
      required: true
    },

    ball: {
      type: Number,
      required: true
    },

    runs: {
      type: Number,
      default: 0
    },

    extras: {
      type: Number,
      default: 0
    },

    extraType: {
      type: String,
      enum: ["none", "wide", "no-ball", "bye", "leg-bye"],
      default: "none"
    },

    isWicket: {
      type: Boolean,
      default: false
    },

    wicketType: {
      type: String,
      default: null
    },

    legal: {
      type: Boolean,
      default: true
    },

    commentary: {
      type: String,
      default: ""
    }
  },
  { timestamps: true }
);

ballSchema.index(
  { matchId: 1, seq: 1 },
  { unique: true }
);

module.exports = mongoose.model("Ball", ballSchema);
