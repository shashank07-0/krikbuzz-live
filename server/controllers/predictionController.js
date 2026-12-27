
const Prediction = require("../models/Prediction");
const Match = require("../models/Match");
const Ball = require("../models/Ball");

const validBuckets = ["0-5", "6-10", "11+"];

const getBucket = (runs) => {
  if (runs <= 5) return "0-5";
  if (runs <= 10) return "6-10";
  return "11+";
};

const getUpcomingOver = (legalBalls) => {
  if (legalBalls === 0) return 1;
  return Math.floor((legalBalls - 1) / 6) + 2;
};

// Submit prediction
exports.submitPrediction = async (req, res) => {
  try {
    const { innings, over, bucket } = req.body;
    const matchId = req.params.id;

    if (!validBuckets.includes(bucket)) {
      return res.status(400).json({
        message: "Invalid prediction bucket"
      });
    }

    if (
      !Number.isInteger(innings) ||
      !Number.isInteger(over) ||
      innings < 1 ||
      over < 1
    ) {
      return res.status(400).json({
        message: "Invalid innings or over"
      });
    }

    const match = await Match.findOne({ matchId });

    if (!match) {
      return res.status(404).json({
        message: "Match not found"
      });
    }

    if (match.innings !== innings) {
      return res.status(409).json({
        message: "This innings has changed. Refresh your prediction."
      });
    }

    const upcomingOver = getUpcomingOver(match.legalBalls);

    if (over !== upcomingOver) {
      return res.status(409).json({
        message: "Prediction window is closed. Select the upcoming over."
      });
    }

    const prediction = await Prediction.create({
      matchId,
      userId: req.user.id,
      innings,
      over,
      bucket
    });

    return res.status(201).json({
      message: "Prediction submitted successfully",
      prediction
    });

  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        message: "You already predicted this over"
      });
    }

    console.error("Prediction submission error:", error);

    return res.status(500).json({
      message: "Unable to submit prediction"
    });
  }
};

// Score predictions after an over finishes.
exports.scoreOverPredictions = async (matchId, innings, over) => {
  try {
    // Simulator stores over as zero-based.
    // Prediction documents use one-based over numbers.
    const overIndex = over - 1;

    const balls = await Ball.find({
      matchId,
      innings,
      over: overIndex
    })
      .sort({ seq: 1 })
      .lean();

    // Select exactly the first six legal deliveries.
    const completedLegalBalls = balls
      .filter((ball) => ball.legal)
      .slice(0, 6);

    if (completedLegalBalls.length !== 6) {
      console.log(
        `Over ${over} is incomplete. Skipping prediction scoring.`
      );
      return;
    }

    // Include extras from wides and no-balls in this over.
    // Exclude any deliveries beyond the sixth legal ball.
    const lastLegalSeq = completedLegalBalls[5].seq;

    const completedOverBalls = balls.filter(
      (ball) => ball.seq <= lastLegalSeq
    );

    const actualRuns = completedOverBalls.reduce(
      (sum, ball) =>
        sum + (Number(ball.runs) || 0) +
        (Number(ball.extras) || 0),
      0
    );

    const actualBucket = getBucket(actualRuns);

    const predictions = await Prediction.find({
      matchId,
      innings,
      over,
      scored: false
    });

    const bucketIndex = {
      "0-5": 0,
      "6-10": 1,
      "11+": 2
    };

    for (const prediction of predictions) {
      const predictedIndex = bucketIndex[prediction.bucket];
      const actualIndex = bucketIndex[actualBucket];

      let points = 0;

      if (predictedIndex === actualIndex) {
        points = 10;
      } else if (
        Math.abs(predictedIndex - actualIndex) === 1
      ) {
        points = 3;
      }

      prediction.actualRuns = actualRuns;
      prediction.actualBucket = actualBucket;
      prediction.points = points;
      prediction.scored = true;

      await prediction.save();
    }

    console.log(
      `Predictions scored: innings ${innings}, ` +
      `over ${over}, actual runs ${actualRuns}, ` +
      `bucket ${actualBucket}`
    );

  } catch (error) {
    console.error("Prediction scoring error:", error);
    throw error;
  }
};

// Leaderboard
exports.getLeaderboard = async (req, res) => {
  try {
    const leaderboard = await Prediction.aggregate([
      {
        $match: {
          matchId: req.params.id
        }
      },
      {
        $group: {
          _id: "$userId",
          totalPoints: { $sum: "$points" },
          predictions: { $sum: 1 }
        }
      },
      {
        $sort: {
          totalPoints: -1
        }
      },
      {
        $limit: 100
      },
      {
        $lookup: {
          from: "users",
          localField: "_id",
          foreignField: "_id",
          as: "user"
        }
      },
      {
        $unwind: "$user"
      },
      {
        $project: {
          _id: 0,
          userId: "$_id",
          name: "$user.name",
          points: "$totalPoints",
          totalPoints: 1,
          predictions: 1
        }
      }
    ]);

    return res.json({ leaderboard });

  } catch (error) {
    console.error("Leaderboard error:", error);

    return res.status(500).json({
      message: "Unable to fetch leaderboard"
    });
  }
};
