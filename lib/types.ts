export type Status = "confirmed" | "unclear" | "missing";
export type Priority = "high" | "medium" | "low";
export type Span = [number, number];

export interface Requirement {
  requirement: string;
  status: Status;
  original_quote: string;
  explanation: string;
  span: Span | null;
}
export interface Deliverable {
  item: string;
  based_on: string;
}
export interface ClientQuestion {
  question: string;
  priority: Priority;
  reason: string;
}
export interface AnalysisResult {
  source_text: string;
  is_project_request: boolean;
  project_summary: string;
  requirements: Requirement[];
  deliverables: Deliverable[];
  client_questions: ClientQuestion[];
  vague_spans: { term: string; span: Span }[];
  check: { quotes_total: number; quotes_verified: number; downgraded: number };
  provider: string;
}
export type WithId<T> = T & { id: number };
