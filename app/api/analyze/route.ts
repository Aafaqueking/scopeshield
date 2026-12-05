import { NextResponse } from "next/server";
import { callModel } from "@/lib/llm";
import { verify } from "@/lib/verify";
import { allow } from "@/lib/ratelimit";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (!allow(ip)) {
    return NextResponse.json(
      { error: "Too many requests. Wait one minute and try again." },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "The request was not valid." }, { status: 400 });
  }
  const raw = (body as { request_text?: unknown })?.request_text;
  const text = typeof raw === "string" ? raw.trim() : "";
  if (text.length < 20) {
    return NextResponse.json(
      { error: "Paste the full client message (at least 20 characters)." },
      { status: 400 }
    );
  }
  if (text.length > 12000) {
    return NextResponse.json(
      { error: "That message is over 12,000 characters. Paste a shorter one." },
      { status: 400 }
    );
  }

  try {
    const { data, provider } = await callModel(text);
    return NextResponse.json(verify(text, data, provider));
  } catch (e) {
    console.error("analyze failed:", e);
    return NextResponse.json(
      { error: "The AI service is busy or unavailable. Wait a minute and try again." },
      { status: 502 }
    );
  }
}
