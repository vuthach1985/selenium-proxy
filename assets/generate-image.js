const express = require("express");
const fs = require("fs");
const path = require("path");
const mime = require("mime-types");
const { GoogleGenerativeAI } = require("@google/generative-ai");

const router = express.Router();
const apiKey = process.env.GEMINI_API_KEY;
const genAI = new GoogleGenerativeAI(apiKey);

const model = genAI.getGenerativeModel({
  model: "gemini-2.0-flash-exp-image-generation",
});

const generationConfig = {
  temperature: 1,
  topP: 0.95,
  topK: 40,
  maxOutputTokens: 8192,
  responseModalities: ["image", "text"],
  responseMimeType: "text/plain",
};

router.post("/generate", async (req, res) => {
  const { prompt } = req.body;
  if (!prompt) return res.status(400).json({ error: "Missing prompt." });

  try {
    const chatSession = model.startChat({
      generationConfig,
      history: [],
    });

    const result = await chatSession.sendMessage(prompt);
    const candidates = result.response.candidates;
    const imageUrls = [];

    for (let c = 0; c < candidates.length; c++) {
      for (let p = 0; p < candidates[c].content.parts.length; p++) {
        const part = candidates[c].content.parts[p];
        if (part.inlineData) {
          const ext = mime.extension(part.inlineData.mimeType);
          const filename = `output_${Date.now()}_${c}_${p}.${ext}`;
          const filepath = path.join(__dirname, "../uploads", filename);
          fs.writeFileSync(filepath, Buffer.from(part.inlineData.data, "base64"));
          imageUrls.push(`/uploads/${filename}`);
        }
      }
    }

    res.json({ images: imageUrls });

  } catch (err) {
    console.error("❌ Error:", err);
    res.status(500).json({ error: "Failed to generate image." });
  }
});

module.exports = router;
