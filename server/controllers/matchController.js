
const Match = require("../models/Match");
const Ball = require("../models/Ball");

// Get all matches
exports.getMatches = async (req, res) => {
  try {
    const matches = await Match.find().lean();

    res.json({ matches });
  } catch (error) {
    res.status(500).json({
      message: "Unable to fetch matches"
    });
  }
};

// Get balls after a sequence number
exports.getBalls = async (req, res) => {
  try {
    const since = Math.max(
      0,
      Number(req.query.since) || 0
    );

    const balls = await Ball.find({
      matchId: req.params.id,
      seq: { $gt: since }
    })
      .sort({ seq: 1 })
      .lean();

    res.json({ balls });

  } catch (error) {
    res.status(500).json({
      message: "Unable to fetch balls"
    });
  }
};
