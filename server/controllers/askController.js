
const Match = require("../models/Match");
const Ball = require("../models/Ball");

let geminiClientPromise;

const getGeminiClient = async () => {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error("Gemini API key is missing.");
  }

  if (!geminiClientPromise) {
    geminiClientPromise = import("@google/genai").then(
      ({ GoogleGenAI }) =>
        new GoogleGenAI({
          apiKey: process.env.GEMINI_API_KEY
        })
    );
  }

  return geminiClientPromise;
};

exports.askMatch = async (req, res) => {
  try {
    const question = req.body?.question?.trim();
    const matchId = req.params.id;

    if (!question || typeof question !== "string") {
      return res.status(400).json({
        message: "Please enter a question."
      });
    }

    if (question.length > 500) {
      return res.status(400).json({
        message: "Question cannot exceed 500 characters."
      });
    }

    const match = await Match.findOne({ matchId }).lean();

    if (!match) {
      return res.status(404).json({
        message: "Match not found."
      });
    }

    const q = question.toLowerCase();

    const overs =
      `${Math.floor(match.legalBalls / 6)}.${match.legalBalls % 6}`;

    const runRate =
      match.legalBalls > 0
        ? ((match.runs / match.legalBalls) * 6).toFixed(2)
        : "0.00";

    // 1. Exact score from MongoDB
    if (
      /\b(score|total runs|how many runs|current runs|team score)\b/.test(q)
    ) {
      return res.json({
        answer: `${match.teamA}: ${match.runs}/${match.wickets} in ${overs} overs.`
      });
    }

    // 2. Exact wickets from MongoDB
    if (
      /\b(wicket|wickets|out|outs|dismissal|dismissals)\b/.test(q)
    ) {
      return res.json({
        answer: `${match.wickets} wicket(s) have fallen.`
      });
    }

    // 3. Exact overs and deliveries
    if (
      /\b(over|overs|deliveries|balls bowled)\b/.test(q)
    ) {
      return res.json({
        answer: `${match.legalBalls} legal deliveries have been bowled (${overs} overs).`
      });
    }

    // 4. Exact run rate
    if (
      /\b(run rate|scoring rate)\b/.test(q)
    ) {
      return res.json({
        answer: `The current run rate is ${runRate} runs per over.`
      });
    }

    // Fetch recent stored deliveries for other questions
    const balls = await Ball.find({ matchId })
      .sort({ seq: -1 })
      .limit(60)
      .lean();

    balls.reverse();

    // 5. Last ball - use actual stored delivery
    if (
      /\b(last ball|latest ball|previous ball|recent ball)\b/.test(q)
    ) {
      const lastBall = await Ball.findOne({ matchId })
        .sort({ seq: -1 })
        .lean();

      if (!lastBall) {
        return res.json({
          answer: "No deliveries have been recorded yet."
        });
      }

      return res.json({
        answer:
          lastBall.commentary ||
          `The latest delivery scored ${lastBall.runs + lastBall.extras} run(s).`
      });
    }

    // 6. Last completed/current over
    if (/\b(last over|previous over)\b/.test(q)) {
      const latestBall = await Ball.findOne({ matchId })
        .sort({ seq: -1 })
        .lean();

      if (!latestBall) {
        return res.json({
          answer: "No deliveries have been recorded yet."
        });
      }

      const overNumber = latestBall.over;

      const overBalls = await Ball.find({
        matchId,
        innings: latestBall.innings,
        over: overNumber
      }).sort({ seq: 1 }).lean();

      const overRuns = overBalls.reduce(
        (total, ball) => total + ball.runs + ball.extras,
        0
      );

      const wickets = overBalls.filter(
        ball => ball.isWicket
      ).length;

      return res.json({
        answer: `Over ${overNumber + 1}: ${overRuns} run(s) scored and ${wickets} wicket(s) lost across ${overBalls.length} deliveries.`
      });
    }

    // 7. Gemini for other match-related questions
    const matchData = {
      teamA: match.teamA,
      teamB: match.teamB,
      innings: match.innings,
      runs: match.runs,
      wickets: match.wickets,
      legalBalls: match.legalBalls,
      overs,
      runRate,
      status: match.status,
      recentDeliveries: balls.map(ball => ({
        seq: ball.seq,
        innings: ball.innings,
        over: ball.over,
        ball: ball.ball,
        runs: ball.runs,
        extras: ball.extras,
        isWicket: ball.isWicket,
        commentary: ball.commentary
      }))
    };

    const prompt = `
You are Krikbuzz Live's cricket assistant.

Answer using ONLY the supplied match data.

Rules:
- Never invent player names or statistics.
- Never invent events or match information.
- Do not use outside information.
- If the data is insufficient, say:
"I don't have enough stored match data to answer that question."
- Keep answers short and clear.

Match data:
${JSON.stringify(matchData)}

User question:
${question}

Answer:
`;

    const ai = await getGeminiClient();

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash-lite",
      contents: prompt,
      config: {
        temperature: 0.2
      }
    });

    const answer = response.text?.trim();

    if (!answer) {
      throw new Error("Gemini returned an empty answer.");
    }

    return res.json({ answer });

  } catch (error) {
    console.error("Ask Match error:", error.message);

    return res.status(503).json({
      message: "AI match assistant is temporarily unavailable."
    });
  }
};
