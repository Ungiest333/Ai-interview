import express from "express";
import { GoogleGenAI } from "@google/genai";
import Interview from "../models/Interview.js";
import { protect } from "../middleware/auth.js";

const router = express.Router();

// Initialize Gemini
const getAIInstance = () => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not defined in environment variables");
  }
  return new GoogleGenAI({ apiKey });
};

// @desc    Generate an interview question using Gemini
// @route   POST /api/interviews/generate
// @access  Private
router.post("/generate", protect, async (req, res, next) => {
  const { topic } = req.body;
  if (!topic) {
    return res.status(400).json({ error: "Topic is required" });
  }

  try {
    const ai = getAIInstance();
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: `Give me one realistic technical interview question on the topic: ${topic}. Provide only the question text, with no headers, introductions, or markdown blocks. Keep it concise.`,
    });

    res.json({ question: response.text.trim() });
  } catch (error) {
    next(error);
  }
});

// @desc    Submit user answer, get evaluation feedback, and save to DB
// @route   POST /api/interviews/submit
// @access  Private
router.post("/submit", protect, async (req, res, next) => {
  const { topic, question, userAnswer } = req.body;

  if (!topic || !question) {
    return res.status(400).json({ error: "Topic and question are required" });
  }

  try {
    const ai = getAIInstance();
    const prompt = `
      You are an expert interviewer. Evaluate the user's answer to the technical question below.

      Topic: ${topic}
      Question: ${question}
      User's Answer: ${userAnswer || "No answer provided"}

      Analyze the user's answer for correctness, completeness, and clarity.
      Provide constructive feedback and a rating/score out of 10.
      
      You must respond ONLY with a raw JSON object matching this schema. Do not include markdown code block formatting (such as \`\`\`json) in your response, just return the raw string so it can be parsed using JSON.parse().
      
      Schema:
      {
        "rating": <number between 0 and 10 representing overall score>,
        "feedback": "<detailed feedback string, highlighting what is correct, what is missing, and what the ideal answer/code snippet would look like>"
      }
    `;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
    });

    let rating = 0;
    let feedback = "Could not parse AI response.";

    try {
      // Clean up potential markdown wrapper from response text
      let cleanedText = response.text.trim();
      if (cleanedText.startsWith("```json")) {
        cleanedText = cleanedText.substring(7);
      }
      if (cleanedText.endsWith("```")) {
        cleanedText = cleanedText.substring(0, cleanedText.length - 3);
      }
      cleanedText = cleanedText.trim();

      const parsed = JSON.parse(cleanedText);
      rating = typeof parsed.rating === "number" ? parsed.rating : Number(parsed.rating) || 0;
      feedback = parsed.feedback || cleanedText;
    } catch (parseError) {
      console.error("Error parsing Gemini JSON response:", parseError, "Raw response:", response.text);
      feedback = response.text; // fallback
      // Try to extract rating using regex if json parsing fails
      const ratingMatch = response.text.match(/"rating"\s*:\s*(\d+(\.\d+)?)/) || response.text.match(/rating.*(\b[0-9]|10)\b/i);
      if (ratingMatch) {
        rating = Number(ratingMatch[1]) || 5;
      } else {
        rating = 5; // default fallback
      }
    }

    // Save to database
    const newInterview = await Interview.create({
      userId: req.user._id,
      topic,
      question,
      userAnswer: userAnswer || "",
      feedback,
      rating,
    });

    res.status(201).json(newInterview);
  } catch (error) {
    next(error);
  }
});

// @desc    Get all interview history for user
// @route   GET /api/interviews
// @access  Private
router.get("/", protect, async (req, res, next) => {
  try {
    const interviews = await Interview.find({ userId: req.user._id }).sort({ createdAt: -1 });
    res.json(interviews);
  } catch (error) {
    next(error);
  }
});

// @desc    Update editable fields of an interview (e.g. notes)
// @route   PUT /api/interviews/:id
// @access  Private
router.put("/:id", protect, async (req, res, next) => {
  const { notes, rating } = req.body;

  try {
    const interview = await Interview.findOne({ _id: req.params.id, userId: req.user._id });

    if (!interview) {
      return res.status(404).json({ error: "Interview record not found" });
    }

    if (notes !== undefined) interview.notes = notes;
    if (rating !== undefined) interview.rating = rating;

    const updatedInterview = await interview.save();
    res.json(updatedInterview);
  } catch (error) {
    next(error);
  }
});

// @desc    Delete an interview history item
// @route   DELETE /api/interviews/:id
// @access  Private
router.delete("/:id", protect, async (req, res, next) => {
  try {
    const interview = await Interview.findOneAndDelete({ _id: req.params.id, userId: req.user._id });

    if (!interview) {
      return res.status(404).json({ error: "Interview record not found" });
    }

    res.json({ message: "Interview history item removed" });
  } catch (error) {
    next(error);
  }
});

export default router;
