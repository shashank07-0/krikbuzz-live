
const { processBallCommentary } = require("./aiService");

const {
  scoreOverPredictions
} = require("../controllers/predictionController");

const Match = require("../models/Match");
const Ball = require("../models/Ball");
const { broadcastBall } = require("../socket/socketHandler");

const MATCH_ID = "demo";
const BALL_INTERVAL = 2500;

const outcomes = [
  { runs: 0, wicket: false, weight: 25 },
  { runs: 1, wicket: false, weight: 30 },
  { runs: 2, wicket: false, weight: 12 },
  { runs: 3, wicket: false, weight: 3 },
  { runs: 4, wicket: false, weight: 18 },
  { runs: 6, wicket: false, weight: 8 },
  { runs: 0, wicket: true, weight: 4 }
];

const generateOutcome = () => {
  const totalWeight = outcomes.reduce((sum, item) => sum + item.weight, 0);
  let random = Math.random() * totalWeight;

  for (const item of outcomes) {
    random -= item.weight;
    if (random <= 0) return item;
  }

  return outcomes[0];
};

let simulatorStarted = false;
let simulationBusy = false;

const simulateBall = async () => {
  if (simulationBusy) {
    return {
      simulated: false,
      reason: "Simulation already in progress"
    };
  }

  simulationBusy = true;

  try {
    const match = await Match.findOne({ matchId: MATCH_ID });

    if (!match) {
      return {
        simulated: false,
        reason: "Demo match not found"
      };
    }

    // Recover sequence from persisted balls.
    const latestBall = await Ball.findOne({ matchId: MATCH_ID })
      .sort({ seq: -1 })
      .select("seq")
      .lean();

    const latestSeq = latestBall?.seq || 0;

    if (match.lastSeq < latestSeq) {
      console.warn(
        `Correcting lastSeq from ${match.lastSeq} to ${latestSeq}`
      );
      match.lastSeq = latestSeq;
    }

    // Start next innings.
    if (match.wickets >= 10 || match.legalBalls >= 120) {
      match.runs = 0;
      match.wickets = 0;
      match.legalBalls = 0;
      match.innings = match.innings >= 2 ? 1 : match.innings + 1;
    }

    const outcome = generateOutcome();
    const extraRoll = Math.random();

    let extraType = "none";
    let extras = 0;
    let legal = true;

    if (extraRoll < 0.04) {
      extraType = "wide";
      extras = 1;
      legal = false;
    } else if (extraRoll < 0.07) {
      extraType = "no-ball";
      extras = 1;
      legal = false;
    }

    const runs = legal ? outcome.runs : 0;
    const isWicket = legal && Boolean(outcome.wicket);

    const nextSeq = latestSeq + 1;
    const currentLegalBall = match.legalBalls;

    const ball = {
      matchId: MATCH_ID,
      seq: nextSeq,
      innings: match.innings,
      over: Math.floor(currentLegalBall / 6),
      ball: (currentLegalBall % 6) + 1,
      runs,
      extras,
      extraType,
      legal,
      isWicket,
      wicketType: isWicket ? "bowled" : null,
      commentary: ""
    };

    // Save ball.
    await Ball.create(ball);

    // Update scoreboard.
    match.runs += runs + extras;

    if (isWicket) match.wickets += 1;
    if (legal) match.legalBalls += 1;

    match.lastSeq = nextSeq;
    await match.save();

    // Broadcast live update.
    broadcastBall(ball);

    // AI commentary must not block simulation.
    Promise.resolve(processBallCommentary(ball)).catch((error) => {
      console.error("AI commentary error:", error.message);
    });

    // Score completed over.
    if (legal && match.legalBalls % 6 === 0) {
      const completedOver = Math.floor(match.legalBalls / 6);

      Promise.resolve(
        scoreOverPredictions(MATCH_ID, match.innings, completedOver)
      ).catch((error) => {
        console.error("Prediction scoring error:", error.message);
      });
    }

    console.log(
      `Ball #${nextSeq}: Innings ${match.innings}, ` +
      `${match.runs}/${match.wickets}, ` +
      `Overs ${Math.floor(match.legalBalls / 6)}.${match.legalBalls % 6}`
    );

    return {
      simulated: true,
      ball
    };

  } catch (error) {
    console.error("Simulator error:", error);

    return {
      simulated: false,
      reason: "Simulation failed"
    };

  } finally {
    simulationBusy = false;
  }
};

const startSimulator = () => {
  if (simulatorStarted) return;

  simulatorStarted = true;

  console.log("Cricket simulator started");

  simulateBall();
  setInterval(simulateBall, BALL_INTERVAL);
};

module.exports = {
  startSimulator,
  simulateBall
};
