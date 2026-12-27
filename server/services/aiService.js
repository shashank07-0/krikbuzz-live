
const { GoogleGenAI } = require("@google/genai");
const Ball = require("../models/Ball");
const Match = require("../models/Match");
const { broadcastCommentary } = require("../socket/socketHandler");

let geminiClient;
let geminiQuotaExceeded = false;
let quotaWarningShown = false;

const getGeminiClient = () => {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error("Gemini API key is missing.");
  }

  if (!geminiClient) {
    geminiClient = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY
    });
  }

  return geminiClient;
};

// Detect exhausted Gemini quota
const isQuotaError = (error) => {
  return (
    error.status === 429 ||
    error.code === 429 ||
    error.message?.includes("RESOURCE_EXHAUSTED") ||
    error.message?.includes("quota")
  );
};

// Generate AI commentary
const generateCommentary = async (ball) => {
  if (geminiQuotaExceeded) {
    throw new Error("Gemini daily quota exhausted.");
  }

  const match = await Match.findOne({
    matchId: ball.matchId
  }).lean();

  if (!match) {
    throw new Error("Match not found.");
  }

  const prompt = `
You are a professional cricket commentator for Krikbuzz Live.

Write one short, exciting and natural commentary sentence
for this delivery.

Use only the supplied information.
Do not invent player names or events.

Match: ${match.teamA} vs ${match.teamB}
Innings: ${ball.innings}
Over: ${ball.over + 1}.${ball.ball}
Runs: ${ball.runs}
Extras: ${ball.extras}
Wicket: ${ball.isWicket}
Wicket type: ${ball.wicketType || "None"}
Extra type: ${ball.extraType || "None"}

Return only the commentary sentence.
`;

  const ai = getGeminiClient();

  const response = await ai.models.generateContent({
    model: "gemini-3.5-flash-lite",
    contents: prompt,
    config: {
      temperature: 0.6
    }
  });

  const commentary = response.text?.trim();

  if (!commentary) {
    throw new Error("Gemini returned empty commentary.");
  }

  return commentary.replace(/^["']|["']$/g, "");
};

// Local fallback commentary
const generateFallbackCommentary = (ball) => {
  if (ball.isWicket) {
    return "WICKET! A crucial breakthrough for the bowling side!";
  }

  if (ball.extraType === "wide") {
    return "Wide ball! An extra run added to the batting side.";
  }

  if (ball.extraType === "no-ball") {
    return "No ball! An extra run and another opportunity for the batting side.";
  }

  if (ball.runs === 6) {
    return "SIX! What a powerful hit, clearing the boundary!";
  }

  if (ball.runs === 4) {
    return "FOUR! Beautifully timed and racing to the boundary!";
  }

  if (ball.runs === 3) {
    return "Three runs taken! Excellent running between the wickets.";
  }

  if (ball.runs === 2) {
    return "Pushed into the gap for two comfortable runs.";
  }

  if (ball.runs === 1) {
    return "A quick single! The batting side keeps the scoreboard moving.";
  }

  return "Dot ball! The bowler keeps the scoring under control.";
};

// Process every delivery
const processBallCommentary = async (ball) => {
  let commentary;

  try {
    commentary = await generateCommentary(ball);

    console.log(
      `AI Commentary for ball ${ball.seq}: ${commentary}`
    );

  } catch (error) {
    if (isQuotaError(error)) {
      geminiQuotaExceeded = true;

      if (!quotaWarningShown) {
        console.warn(
          "Gemini daily quota exhausted. Switching to fallback commentary until the server restarts."
        );

        quotaWarningShown = true;
      }
    } else if (!geminiQuotaExceeded) {
      console.error(
        `Gemini commentary failed for ball ${ball.seq}:`,
        error.message
      );
    }

    commentary = generateFallbackCommentary(ball);

    console.log(`Fallback commentary for ball ${ball.seq}`);
  }

  try {
    const result = await Ball.updateOne(
      {
        matchId: ball.matchId,
        seq: ball.seq
      },
      {
        $set: { commentary }
      }
    );

    if (result.matchedCount === 0) {
      throw new Error("Ball record not found.");
    }

    broadcastCommentary({
      matchId: ball.matchId,
      seq: ball.seq,
      commentary
    });

    return commentary;

  } catch (error) {
    console.error(
      `Unable to save commentary for ball ${ball.seq}:`,
      error.message
    );

    throw error;
  }
};

module.exports = {
  generateCommentary,
  processBallCommentary
};
