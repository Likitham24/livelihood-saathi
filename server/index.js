
const express = require("express");
const cors = require("cors");
const OpenAI = require("openai");
require("dotenv").config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

app.get("/", (req, res) => {
  res.json({
    message: "Livelihood Saathi AI server is running!",
  });
});

app.post("/api/chat", async (req, res) => {
  try {
    const { message, language, occupation } = req.body;

    if (!message || !message.trim()) {
      return res.status(400).json({
        error: "Please provide a message.",
      });
    }

    const response = await openai.responses.create({
     model: "gpt-6-luna",
      instructions: `You are Livelihood Saathi, a helpful assistant for people across India.

Help farmers, street vendors, daily wage workers, SHG members, fishermen, artisans, and shop owners.

The user's preferred language is ${language || "English"}.
The user's occupation is ${occupation || "Not specified"}.

Use simple, respectful language. Give practical, easy-to-follow answers.
Ask a follow-up question when important details are missing.
Never invent government schemes, eligibility rules, prices, or official information.
For medical, legal, financial, farming, and safety-related matters, be careful about uncertainty and recommend trusted local experts or official sources when appropriate.

Respond in the user's preferred language.`,
      input: message,
    });

    res.json({
      answer: response.output_text,
    });
  } catch (error) {
    console.error("AI request failed:", error.message);

    res.status(500).json({
      error: "Sorry, I could not process your request. Please try again.",
    });
  }
});

app.listen(PORT, () => {
  console.log(`Livelihood Saathi AI server running on port ${PORT}`);
});
