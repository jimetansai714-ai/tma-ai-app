import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

// Increase JSON payload limits for base64 file uploads
app.use(express.json({ limit: "100mb" }));
app.use(express.urlencoded({ limit: "100mb", extended: true }));

// Helper to get Gemini client
function getGeminiClient(customApiKey?: string) {
  const apiKey = customApiKey?.trim() || process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("Gemini API Key is not configured. Please set it in Settings.");
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

// 1. Video/Media analysis endpoint
app.post("/api/analyze-video", async (req, res) => {
  try {
    const { videoData, mimeType, fileName, customApiKey } = req.body;
    const ai = getGeminiClient(customApiKey);

    let contentParts: any[] = [];

    if (videoData && mimeType) {
      contentParts.push({
        inlineData: {
          mimeType,
          data: videoData,
        },
      });
    }

    contentParts.push({
      text: "Analyze the audio/media track and extract two distinct elements:\n" +
            "1. A clean Myanmar translation .srt subtitle track with exact timings.\n" +
            "2. A full theatrical, dramatic behind-the-scenes narrator voiceover script (ဇာတ်လမ်းတစ်ခုလုံးကို နောက်ကွယ်ကနေ ခံစားချက်အပြည့်ဖြင့် အသံထွက် ရှင်းပြပေးနေသည့် နောက်ခံစကားပြော ဇာတ်ညွှန်းအရှည်) for video voiceovers. Do NOT write a brief summary or short recap. Create a complete, highly engaging, scene-by-scene theatrical description that explains the entire video story/drama from a narrator's point of view with deep emotions.\n\n" +
            "CRITICAL REQUIREMENT: Do NOT include ANY headings (e.g. 'ဇာတ်ကွက် ၁:', 'အပိုင်း ၁:', 'နိဒါန်း:'), section titles, labels, bracketed cues (e.g. '[နက်ရှိုင်းသောအသံ]', '(စိုးရိမ်တုန်လှုပ်နေသော လေသံ)'), or parenthetical instructions. The script must contain ONLY the spoken words in beautiful, expressive Myanmar language, written as continuous storytelling paragraphs, so that it can be played directly by a voice synthesizer without reading brackets, metadata, or scene headers. Make it highly engaging, flow naturally like a professional film narrator, and capture every detail of the video to give the feeling of watching a real movie.\n" +
            "Return them in a synchronized JSON model."
    });

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: { parts: contentParts },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            myanmarSrt: {
              type: Type.STRING,
              description: "Myanmar language SRT subtitle content with timestamps, e.g. 1\n00:00:01,000 --> 00:00:04,000\n..."
            },
            storyRecap: {
              type: Type.STRING,
              description: "A full-length dramatic narrator script in rich, theatrical Myanmar language. It must be written strictly as continuous, expressive spoken paragraphs with absolutely NO titles, NO scene headers, NO brackets, and NO stage directions."
            }
          },
          required: ["myanmarSrt", "storyRecap"]
        }
      }
    });

    const resultText = response.text;
    if (!resultText) {
      throw new Error("No response received from Gemini API");
    }

    const data = JSON.parse(resultText);
    res.json(data);
  } catch (error: any) {
    console.error("Analysis Error:", error);
    res.status(500).json({ error: error.message || "Failed to analyze video" });
  }
});

// 2. TTS Voice Generation Endpoint
app.post("/api/generate-tts", async (req, res) => {
  try {
    const { text, voiceName, tone, customApiKey } = req.body;
    if (!text) {
      return res.status(400).json({ error: "Text is required for TTS" });
    }

    const ai = getGeminiClient(customApiKey);

    // Clean text dynamically: strip bracketed text/stage directions like [နက်ရှိုင်းသောအသံ], (စိုးရိမ်သောလေသံ)
    // and labels like "ဇာတ်ကွက် ၁:", "ခေါင်းစဉ် -" so that they are NOT read out loud by the voice synthesizer
    let cleanedText = text
      .replace(/\[[^\]]*\]/g, "")
      .replace(/\([^)]*\)/g, "")
      .replace(/\{[^}]*\}/g, "")
      .replace(/【[^】]*】/g, "")
      .replace(/（[^）]*）/g, "")
      .replace(/［[^］]*］/g, "");

    // Filter out line headers (e.g. "ဇာတ်ကွက် ၁ - ", "ခေါင်းစဉ်:", markdown "#", etc.)
    const lines = cleanedText.split("\n");
    const filteredLines = lines.map(line => {
      const trimmed = line.trim();
      if (trimmed.startsWith("#")) {
        return ""; // Skip markdown headers completely
      }
      const labelRegex = /^(ဇာတ်ကွက်|အပိုင်း|ခေါင်းစဉ်|နိဒါန်း|နိဂုံး|Scene|Part|Title|Act|Introduction|Conclusion|Narrator|Narrator's Voice|နောက်ခံစကားပြောသူ)\s*\d*[\s:-]*/i;
      if (labelRegex.test(trimmed)) {
        return trimmed.replace(labelRegex, "").trim();
      }
      return trimmed;
    });
    cleanedText = filteredLines.filter(l => l.trim().length > 0).join("\n");

    if (!cleanedText.trim()) {
      cleanedText = text; // Fallback to raw text if somehow empty
    }

    // Formulate a dynamic prompt based on the selected tone
    let voiceInstruction = "Speak this narration script with a professional voiceover tone.";
    
    if (tone === "literal") {
      voiceInstruction = "Speak this narration script exactly as written in a clear, natural, and standard narration voice. Do not add theatrical flair, just read the text precisely.";
    } else if (tone === "dramatic") {
      voiceInstruction = "Speak this narration script in an intensely dramatic, theatrical, and suspenseful voiceover style. Use theatrical pauses, deep emotional resonance, and a thrilling storytelling cadence to match a drama/horror/thriller story.";
    } else if (tone === "excited") {
      voiceInstruction = "Speak this narration script in an extremely excited, upbeat, energetic, and high-energy voiceover style. Speak fast, enthusiastically, and matching the vibrant vibes of active TikTok or Reels creators.";
    } else if (tone === "calm") {
      voiceInstruction = "Speak this narration script in a very calm, gentle, peaceful, soft, and soothing voiceover style. Use a slower, relaxed storytelling tempo suitable for a cozy travel vlog.";
    } else if (tone === "mystery") {
      voiceInstruction = "Speak this narration script in a mysterious, whispering, dark, and sci-fi narrative tone. Convey secrecy and suspense.";
    }

    // Call the Gemini TTS model: gemini-3.1-flash-tts-preview
    const response = await ai.models.generateContent({
      model: "gemini-3.1-flash-tts-preview",
      contents: [{ parts: [{ text: `${voiceInstruction}\n\nScript to speak:\n${cleanedText}` }] }],
      config: {
        responseModalities: ["AUDIO"],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: voiceName || "Zephyr" }, // Puck, Charon, Kore, Fenrir, Zephyr
          },
        },
      },
    });

    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (!base64Audio) {
      throw new Error("Gemini TTS did not return audio data. Speech synthesis is not supported for this language/text or key.");
    }

    res.json({ audio: base64Audio });
  } catch (error: any) {
    console.error("TTS Error:", error);
    res.status(500).json({ error: error.message || "Failed to generate AI speech" });
  }
});

// Vite middleware for development or serving compiled files in production
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*all", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on port ${PORT}`);
  });
}

startServer();
