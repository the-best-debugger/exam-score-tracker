const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json({ limit: "1mb" }));

function computeFinalScore(subject) {
  const caScores = Array.isArray(subject.caScores) ? subject.caScores : [];
  const retakeScores = Array.isArray(subject.retakeScores) ? subject.retakeScores : [];

  const bestRetake = retakeScores.length > 0 ? Math.max(...retakeScores) : 0;
  const bestCA = [...caScores, bestRetake].sort((a, b) => b - a).slice(0, 5);

  const total = bestCA.reduce((sum, score) => sum + score, 0);
  const average = bestCA.length === 0 ? 0 : Number((total / bestCA.length).toFixed(2));

  return {
    subjectName: subject.subjectName,
    bestFiveScores: bestCA,
    average,
  };
}

async function generateSemesterInsights(semesters) {
  const apiKey = process.env.OPENROUTER_API_KEY;

  if (!apiKey) {
    throw new Error("OPENROUTER_API_KEY is missing in backend environment variables.");
  }

  const computed = semesters.map((semester) => {
    const subjects = semester.subjects.map((subject) => computeFinalScore(subject));
    const semesterAverage =
      subjects.length === 0
        ? 0
        : Number(
            (
              subjects.reduce((sum, subject) => sum + subject.average, 0) /
              subjects.length
            ).toFixed(2)
          );

    return {
      semesterName: semester.semesterName,
      semesterAverage,
      subjects,
    };
  });

  const prompt = `You are an academic performance coach.
Given semester score data where each subject has final average based on the best five scores (including retake attempts), produce:
1) A concise performance summary per semester
2) 3 practical action items to improve weak subjects
3) 2 retake recommendations if useful
4) A 2-line motivational note

Return plain text only with clear headings.

Data:
${JSON.stringify(computed, null, 2)}`;

  const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
      "HTTP-Referer": "https://exam-score-tracker.local",
      "X-Title": "Exam Score Tracker",
    },
    body: JSON.stringify({
      model: "openai/gpt-4o-mini",
      messages: [
        {
          role: "system",
          content:
            "You provide clear and actionable academic insights based on marks and trends.",
        },
        {
          role: "user",
          content: prompt,
        },
      ],
      temperature: 0.4,
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`OpenRouter request failed: ${response.status} ${errorText}`);
  }

  const data = await response.json();
  return {
    computed,
    insights: data.choices?.[0]?.message?.content || "No insights generated.",
  };
}

app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.post("/api/analyze", async (req, res) => {
  try {
    const { semesters } = req.body;

    if (!Array.isArray(semesters) || semesters.length === 0) {
      return res.status(400).json({
        error: "Please provide at least one semester with subjects.",
      });
    }

    const hasInvalid = semesters.some(
      (semester) =>
        !semester.semesterName ||
        !Array.isArray(semester.subjects) ||
        semester.subjects.length === 0
    );

    if (hasInvalid) {
      return res.status(400).json({
        error: "Each semester must include a name and at least one subject.",
      });
    }

    const result = await generateSemesterInsights(semesters);
    return res.json(result);
  } catch (error) {
    return res.status(500).json({
      error: error.message || "Something went wrong while generating insights.",
    });
  }
});

app.listen(PORT, () => {
  console.log(`Backend running on port ${PORT}`);
});
