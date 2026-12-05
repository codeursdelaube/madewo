import "server-only";

import { env } from "@/lib/env";

type InlineImage = { mimeType: string; data: string };

/** Génère une image avec le modèle Gemini configuré (GEMINI_IMAGE_MODEL). */
export async function generateImage(
  prompt: string,
  images: InlineImage[],
  signal?: AbortSignal,
): Promise<{ mimeType: string; bytes: Uint8Array }> {
  const model = env.geminiImageModel();
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
    {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-goog-api-key": env.geminiApiKey(),
      },
      body: JSON.stringify({
        contents: [
          {
            role: "user",
            parts: [
              ...images.map((i) => ({ inlineData: i })),
              { text: prompt },
            ],
          },
        ],
        generationConfig: {
          responseModalities: ["IMAGE"],
          imageConfig: { aspectRatio: "3:4" },
        },
      }),
      signal,
    },
  );
  const json = (await res.json().catch(() => null)) as {
    error?: { message?: string };
    candidates?: {
      content?: { parts?: { inlineData?: InlineImage; text?: string }[] };
      finishReason?: string;
    }[];
    promptFeedback?: { blockReason?: string };
  } | null;
  if (!res.ok || !json)
    throw new Error(
      `Gemini ${res.status} : ${json?.error?.message ?? "réponse invalide"}`,
    );
  if (json.promptFeedback?.blockReason)
    throw new Error(
      `Refusé par le modèle (${json.promptFeedback.blockReason})`,
    );
  const part = json.candidates?.[0]?.content?.parts?.find(
    (p) => p.inlineData?.data,
  );
  if (!part?.inlineData)
    throw new Error(
      `Aucune image renvoyée (${json.candidates?.[0]?.finishReason ?? "inconnu"})`,
    );
  return {
    mimeType: part.inlineData.mimeType,
    bytes: Uint8Array.from(Buffer.from(part.inlineData.data, "base64")),
  };
}
