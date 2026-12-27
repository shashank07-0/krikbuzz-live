
let geminiClientPromise;
let geminiQuotaExceeded = false;
let quotaWarningShown = false;

const getGeminiClient = async () => {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error("Gemini API key is missing");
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

// Detect Gemini quota errors
const isQuotaError = (error) => {
  return (
    error.status === 429 ||
    error.code === 429 ||
    error.message?.includes("RESOURCE_EXHAUSTED") ||
    error.message?.toLowerCase().includes("quota")
  );
};

// Local fallback moderation
const localModeration = (message) => {
  const text = message.toLowerCase().trim();

  // Threats and encouragement of violence
  const threatPatterns = [
    /\b(i will|i'll|we will|we'll)\s+(kill|hurt|attack|beat|murder)\b/,
    /\b(go and|should)\s+(kill|attack|hurt|murder)\b/,
    /\b(death threat|kill you|hurt you|beat you up)\b/
  ];

  // Targeted personal harassment
  const harassmentPatterns = [
    /\b(you are|you're|ur)\s+(a\s+)?(worthless|pathetic|disgusting)\b/,
    /\b(shut your mouth|nobody likes you|you deserve to die)\b/
  ];

  return [...threatPatterns, ...harassmentPatterns].some(
    (pattern) => pattern.test(text)
  );
};

const moderateMessage = async (message) => {
  if (!message || typeof message !== "string") {
    throw new Error("Invalid message for moderation");
  }

  // Once quota is exhausted, don't keep calling Gemini.
  if (geminiQuotaExceeded) {
    return localModeration(message);
  }

  try {
    const ai = await getGeminiClient();

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash-lite",

      contents: `
You are an AI moderation classifier for a cricket fan application.

Classify the following message as abusive or safe.

ABUSIVE:
- Targeted harassment or personal attacks
- Threats or encouragement of violence
- Hateful slurs or attacks against protected groups
- Severe sexual harassment

SAFE:
- Ordinary cricket banter
- Criticism of players
- Team rivalry
- Harmless slang

Return only JSON with an "abusive" boolean field.

User message:
${JSON.stringify(message)}
      `,

      config: {
        temperature: 0,
        responseMimeType: "application/json",
        responseSchema: {
          type: "OBJECT",
          properties: {
            abusive: {
              type: "BOOLEAN"
            }
          },
          required: ["abusive"]
        }
      }
    });

    const content = response.text;

    if (!content) {
      throw new Error("Gemini returned an empty moderation response");
    }

    const result = JSON.parse(content);

    if (typeof result.abusive !== "boolean") {
      throw new Error("Invalid moderation response");
    }

    return result.abusive;

  } catch (error) {
    console.error("Gemini moderation error:", {
      message: error.message,
      status: error.status,
      code: error.code
    });

    if (isQuotaError(error)) {
      geminiQuotaExceeded = true;

      if (!quotaWarningShown) {
        console.warn(
          "Gemini moderation quota exhausted. Switching to local moderation."
        );

        quotaWarningShown = true;
      }

      return localModeration(message);
    }

    // Fail closed for unexpected AI errors.
    throw error;
  }
};

module.exports = { moderateMessage };
