import type { MigrationResult } from "./migration";
import type { Diagnostic } from "./pipeline";
import type { OrchestrationRun, RunAttempt, RunStage } from "./orchestration";
import type { VerificationReport } from "./verification";

export interface MigrationReport {
  migration: MigrationResult;
  source_platform: string;
  target_platform: string;
  pipeline: {
    id: string;
    dag_id: string | null;
    filename: string;
    scripts: string[];
    created_at: string;
    parsed_at: string | null;
    schedule: string | number | null;
    task_count: number | null;
  } | null;
  source_diagnostics: Diagnostic[];
  artifacts: {
    filename: string;
    download_url: string;
    archive_member: string | null;
  }[];
  execution: {
    status: "not_run" | "completed" | "inconclusive" | "failed";
    engine: string | null;
    runtime_version: string | null;
    recorded_cases: number;
    duration_seconds: number | null;
  };
  verification: VerificationReport | null;
  confidence: RunAttempt["confidence"];
  recommendations: RunAttempt["suggestions"];
  errors: string[];
  limitations: string[];
  orchestration_id: string | null;
  orchestration_attempt: number | null;
  stages: RunStage[];
  activation: OrchestrationRun["activation"];
}
