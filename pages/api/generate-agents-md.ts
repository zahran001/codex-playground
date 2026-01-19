import type { NextApiRequest, NextApiResponse } from "next";

type SuccessResponse = {
  agentsMd: string;
};

type ErrorResponse = {
  error: string;
};

const OPENAI_API_URL = "https://api.openai.com/v1/responses";
const MODEL = "gpt-5-nano";

function extractOutputText(payload: unknown): string {
  if (!payload || typeof payload !== "object") {
    return "";
  }

  const maybeOutputText = (payload as { output_text?: unknown }).output_text;
  if (typeof maybeOutputText === "string" && maybeOutputText.trim()) {
    return maybeOutputText.trim();
  }

  const output = (payload as { output?: unknown }).output;
  if (!Array.isArray(output)) {
    return "";
  }

  const parts: string[] = [];
  for (const item of output) {
    const content = (item as { content?: unknown }).content;
    if (!Array.isArray(content)) {
      continue;
    }
    for (const chunk of content) {
      const type = (chunk as { type?: unknown }).type;
      const text = (chunk as { text?: unknown }).text;
      if (type === "output_text" && typeof text === "string") {
        parts.push(text);
      }
    }
  }

  return parts.join("\n").trim();
}

function extractRefusal(payload: unknown): string {
  if (!payload || typeof payload !== "object") {
    return "";
  }

  const output = (payload as { output?: unknown }).output;
  if (!Array.isArray(output)) {
    return "";
  }

  for (const item of output) {
    const content = (item as { content?: unknown }).content;
    if (!Array.isArray(content)) {
      continue;
    }
    for (const chunk of content) {
      const type = (chunk as { type?: unknown }).type;
      const refusal = (chunk as { refusal?: unknown }).refusal;
      if (type === "refusal" && typeof refusal === "string" && refusal.trim()) {
        return refusal.trim();
      }
    }
  }

  return "";
}

function extractErrorMessage(payload: unknown): string {
  if (!payload || typeof payload !== "object") {
    return "";
  }

  const error = (payload as { error?: unknown }).error;
  if (!error || typeof error !== "object") {
    return "";
  }

  const message = (error as { message?: unknown }).message;
  if (typeof message === "string" && message.trim()) {
    return message.trim();
  }

  return "";
}

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<SuccessResponse | ErrorResponse>
) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed" });
  }

  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: "Missing OPENAI_API_KEY" });
  }

  const prompt = typeof req.body?.prompt === "string" ? req.body.prompt : "";
  if (!prompt || prompt.trim().length < 8) {
    return res.status(400).json({ error: "Prompt is too short" });
  }

  const instructions =
    "You generate concise AGENTS.md files for software repositories. " +
    "Return only Markdown for an AGENTS.md file, with clear headings and " +
    "bullet lists. Include sections for project overview, setup/build, " +
    "tests, code style, and any gotchas or workflows mentioned. " +
    "Do not wrap the output in code fences.";

  try {
    const response = await fetch(OPENAI_API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: MODEL,
        instructions,
        input: prompt.trim(),
      }),
    });

    const payload = (await response.json()) as unknown;

    if (!response.ok) {
      const message = extractErrorMessage(payload);
      return res.status(response.status).json({
        error: message || "OpenAI request failed",
      });
    }

    const outputText = extractOutputText(payload);
    if (!outputText) {
      const refusal = extractRefusal(payload);
      if (refusal) {
        return res.status(403).json({ error: refusal });
      }
      return res.status(502).json({ error: "No output text returned" });
    }

    return res.status(200).json({ agentsMd: outputText });
  } catch (error) {
    console.error("OpenAI generation failed", error);
    return res.status(500).json({ error: "Failed to generate AGENTS.md" });
  }
}
