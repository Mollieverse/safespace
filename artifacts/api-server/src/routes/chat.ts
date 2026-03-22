import { Router, type IRouter } from "express";
import Anthropic from "@anthropic-ai/sdk";

const router: IRouter = Router();

router.post("/chat", async (req, res) => {
  const { messages, system } = req.body;

  if (!process.env.ANTHROPIC_KEY) {
    res.status(500).json({ error: "ANTHROPIC_KEY environment variable is not set." });
    return;
  }

  const client = new Anthropic({ apiKey: process.env.ANTHROPIC_KEY });

  try {
    const response = await client.messages.create({
      model: "claude-sonnet-4-20250514",
      max_tokens: 300,
      system,
      messages,
    });
    res.json({ content: response.content });
  } catch (err) {
    req.log.error({ err }, "Anthropic API error");
    res.status(500).json({ error: "Failed to get response from Anthropic." });
  }
});

export default router;
