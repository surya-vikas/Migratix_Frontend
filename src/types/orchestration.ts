import type {
  Fault,
  VerificationDataset,
  VerificationStatus,
} from "./verification";

export type OrchestrationRequest = {
  pipeline_id?: string;
  retry_limit?: number;
  exercise_fault?: Fault;
  dataset: VerificationDataset;
};

export type RunStatus =
  | "queued"
  | "running"
  | "succeeded"
  | "awaiting_approval"
  | "needs_review"
  | "inconclusive"
  | "failed";

export type RunSummary = {
  id: string;
  pipeline_key: string | null;
  created_at: string;
  status: RunStatus;
};

export type RunStage = {
  name: string;
  status: "running" | "complete" | "blocked" | "failed";
  attempt: number | null;
  message: string | null;
};

export type RunAttempt = {
  number: number;
  candidate: "generated" | "fault_rehearsal" | "corrected";
  migration_id: string | null;
  verification_id: string | null;
  status: string;
  verification_status: VerificationStatus | null;
  confidence: {
    score: number;
    raw_score: number;
    cap_reason: string | null;
    factors: {
      factor: string;
      weight: number;
      observed_fraction: number;
      evidence: string;
    }[];
  } | null;
  suggestions: {
    code: string;
    title: string;
    action: string;
    output: string | null;
    applied_in_attempt: number | null;
  }[];
  message: string | null;
};

export type OrchestrationRun = RunSummary & {
  retry_limit: number;
  request: { dataset: VerificationDataset; exercise_fault: Fault | null };
  stages: RunStage[];
  attempts: RunAttempt[];
  activation: {
    decision: "initial" | "pending" | "approved";
    candidate_id: string;
    previous_id: string | null;
  } | null;
  message: string | null;
};
