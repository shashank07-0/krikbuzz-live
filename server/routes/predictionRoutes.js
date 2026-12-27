
const express = require("express");

const router = express.Router();

const {
  submitPrediction,
  getLeaderboard
} = require("../controllers/predictionController");

const { protect } = require("../middleware/authMiddleware");

router.post(
  "/:id/predictions",
  protect,
  submitPrediction
);

router.get(
  "/:id/leaderboard",
  getLeaderboard
);

module.exports = router;
