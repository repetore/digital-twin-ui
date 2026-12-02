// Типы по контракту api/openapi.yaml.

export type DraftStatus = "pending" | "sending" | "sent" | "rejected";
export type ReplyKind = "answer" | "later" | "yourself" | "not_me";

export interface Source {
  n: number;
  doc: string;
  section?: string;
  score?: number;
  snippet?: string;
}

export interface Reply {
  kind: ReplyKind;
  text: string;
  sources?: Source[];
  prob?: number;
}

export interface Draft {
  id: string;
  kind: "reply" | "standup";
  question?: string;
  text: string;
  sources?: Source[];
  status: DraftStatus;
  created_at: string;
  sent_at?: string;
}

export interface Health {
  status: "ok";
  model?: string;
}

export interface EvalCase {
  question: string;
  kind: string;
  answer: string;
  ok: boolean;
  problems: string[];
}

export interface EvalResult {
  passed: number;
  total: number;
  cases: EvalCase[];
}

export interface Redaction {
  source: string;
  rule: string;
}
