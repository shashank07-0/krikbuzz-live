
const express = require("express");
const router = express.Router();

const {
  getMatches,
  getBalls
} = require("../controllers/matchController");

const {
  protect,
  adminOnly
} = require("../middleware/authMiddleware");

const {
  simulateBall
} = require("../services/matchSimulator");

router.get("/", getMatches);
router.get("/:id/balls", getBalls);

// Admin-only manual simulation
router.post("/:id/simulate", protect, adminOnly, async (req, res) => {
  try {
    if (req.params.id !== "demo") {
      return res.status(404).json({
        message: "Match not found"
      });
    }

    const result = await simulateBall();

    if (!result || !result.simulated) {
      return res.status(409).json({
        message: result?.reason || "Simulation could not be started"
      });
    }

    return res.status(200).json({
      message: "Ball simulated successfully",
      ball: result.ball
    });
  } catch (error) {
    console.error("Manual simulation error:", error);

    return res.status(500).json({
      message: "Unable to simulate ball"
    });
  }
});

module.exports = router;
