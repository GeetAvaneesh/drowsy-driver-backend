const axios = require("axios");

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;

/**
 * Generate Structured AI Assessment (Method B)
 * Backend calculates metrics.
 * AI only analyzes provided structured data.
 */
async function generateDriverAssessment(driver, metrics) {
  try {
    const prompt = `
You are a professional fleet safety analyst.

You will be given structured driver safety metrics.

You MUST return a STRICT JSON object only (no markdown, no explanation outside JSON).

Driver Info:
Name: ${driver.name}
Employee ID: ${driver.employeeId}

Metrics:
Total Sessions: ${metrics.totalSessions}
Total Yawns: ${metrics.totalYawns}
Total Alarms: ${metrics.totalAlarms}
Total Drowsy Seconds: ${metrics.totalDrowsySeconds}
Risk Score: ${metrics.riskScore}
Risk Category: ${metrics.riskCategory}

Return JSON in this exact format:

{
  "score": number,
  "rating": "Excellent | Good | Moderate | Risky | Critical",
  "summary": "2-3 sentence professional overview",
  "strengths": ["point1", "point2"],
  "improvements": ["point1", "point2"],
  "verdict": "short final evaluation sentence"
}

Rules:
- score MUST equal the Risk Score provided above
- Do not invent new numbers
- Use professional tone
- Return only valid JSON
`;

    const response = await axios.post(
      `https://generativelanguage.googleapis.com/v1/models/gemini-2.5-flash:generateContent?key=${GEMINI_API_KEY}`,
      {
        contents: [
          {
            parts: [{ text: prompt }],
          },
        ],
      }
    );

    const rawText =
      response.data.candidates?.[0]?.content?.parts?.[0]?.text;

    if (!rawText) {
      throw new Error("Empty AI response");
    }

    // Clean possible markdown formatting
    const cleaned = rawText
      .replace(/```json/g, "")
      .replace(/```/g, "")
      .trim();

    return JSON.parse(cleaned);
  } catch (error) {
    console.error(
      "[aiAssessment.service] AI Report Error:",
      error.response?.data || error.message
    );
    throw new Error("AI generation failed");
  }
}

module.exports = generateDriverAssessment;
