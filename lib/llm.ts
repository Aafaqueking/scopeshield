import { GEMINI_SCHEMA, ModelOutputSchema, type ModelOutput } from "./schema";
import { JSON_SHAPE_HINT, SYSTEM_PROMPT } from "./prompt";

const wrap = (t: string) => `<client_request>\n${t}\n</client_request>`;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

function parseJson(raw: string): unknown {
  const cleaned = raw.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
  return JSON.parse(cleaned);
}

async function callGemini(text: string): Promise<string> {
  const key = process.env.GEMINI_API_KEY;
  const model = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
  for (let attempt = 0; attempt < 2; attempt++) {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key ?? "" },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
        contents: [{ role: "user", parts: [{ text: wrap(text) }] }],
        generationConfig: {
          temperature: 0,
          responseMimeType: "application/json",
          responseSchema: GEMINI_SCHEMA,
        },
      }),
      signal: AbortSignal.timeout(25000),
    });
    if (res.status === 429 || res.status >= 500) {
      if (attempt === 0) {
        await sleep(1500);
        continue;
      }
      throw new Error(`Gemini ${res.status}`);
    }
    if (!res.ok) throw new Error(`Gemini ${res.status}: ${(await res.text()).slice(0, 300)}`);
    const j = (await res.json()) as {
      candidates?: { content?: { parts?: { text?: string }[] } }[];
    };
    const raw = j.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("");
    if (!raw) throw new Error("Gemini returned no text");
    return raw;
  }
  throw new Error("Gemini failed");
}

async function callGroq(text: string): Promise<string> {
  const model = process.env.GROQ_MODEL || "llama-3.3-70b-versatile";
  const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${process.env.GROQ_API_KEY ?? ""}`,
    },
    body: JSON.stringify({
      model,
      temperature: 0,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: `${SYSTEM_PROMPT}\n\n${JSON_SHAPE_HINT}` },
        { role: "user", content: wrap(text) },
      ],
    }),
    signal: AbortSignal.timeout(25000),
  });
  if (!res.ok) throw new Error(`Groq ${res.status}: ${(await res.text()).slice(0, 300)}`);
  const j = (await res.json()) as { choices?: { message?: { content?: string } }[] };
  const raw = j.choices?.[0]?.message?.content;
  if (!raw) throw new Error("Groq returned no text");
  return raw;
}

export async function callModel(text: string): Promise<{ data: ModelOutput; provider: string }> {
  const providers: { name: string; run: (t: string) => Promise<string> }[] = [];
  if (process.env.GEMINI_API_KEY) providers.push({ name: "gemini", run: callGemini });
  if (process.env.GROQ_API_KEY) providers.push({ name: "groq", run: callGroq });
  if (providers.length === 0) throw new Error("No AI provider key is configured on the server.");

  const errors: string[] = [];
  for (const p of providers) {
    try {
      const parsed = ModelOutputSchema.safeParse(parseJson(await p.run(text)));
      if (parsed.success) return { data: parsed.data, provider: p.name };
      errors.push(`${p.name}: output did not match the schema`);
    } catch (e) {
      errors.push(`${p.name}: ${e instanceof Error ? e.message : String(e)}`);
    }
  }
  throw new Error(errors.join(" | "));
}
