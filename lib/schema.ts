import { z } from "zod";

export const ModelOutputSchema = z.object({
  is_project_request: z.boolean(),
  project_summary: z.string(),
  requirements: z.array(
    z.object({
      requirement: z.string(),
      status: z.enum(["confirmed", "unclear", "missing"]),
      original_quote: z.string(),
      explanation: z.string(),
    })
  ),
  deliverables: z.array(z.object({ item: z.string(), based_on: z.string() })),
  client_questions: z.array(
    z.object({
      question: z.string(),
      priority: z.enum(["high", "medium", "low"]),
      reason: z.string(),
    })
  ),
  vague_terms: z.array(z.string()),
});
export type ModelOutput = z.infer<typeof ModelOutputSchema>;

// JSON schema sent to Gemini so it can only answer in this shape.
export const GEMINI_SCHEMA = {
  type: "object",
  properties: {
    is_project_request: { type: "boolean" },
    project_summary: { type: "string" },
    requirements: {
      type: "array",
      items: {
        type: "object",
        properties: {
          requirement: { type: "string" },
          status: { type: "string", enum: ["confirmed", "unclear", "missing"] },
          original_quote: { type: "string" },
          explanation: { type: "string" },
        },
        required: ["requirement", "status", "original_quote", "explanation"],
      },
    },
    deliverables: {
      type: "array",
      items: {
        type: "object",
        properties: { item: { type: "string" }, based_on: { type: "string" } },
        required: ["item", "based_on"],
      },
    },
    client_questions: {
      type: "array",
      items: {
        type: "object",
        properties: {
          question: { type: "string" },
          priority: { type: "string", enum: ["high", "medium", "low"] },
          reason: { type: "string" },
        },
        required: ["question", "priority", "reason"],
      },
    },
    vague_terms: { type: "array", items: { type: "string" } },
  },
  required: [
    "is_project_request",
    "project_summary",
    "requirements",
    "deliverables",
    "client_questions",
    "vague_terms",
  ],
};
