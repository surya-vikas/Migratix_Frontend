import type { VerificationStatus } from "./verification";

export const jobStatuses = [
  "queued",
  "running",
  "succeeded",
  "failed",
] as const;
export type JobStatus = (typeof jobStatuses)[number];
export interface MigrationJob {
  id: string;
  pipeline_name: string;
  status: JobStatus;
  created_at: string;
  source: string;
  target: string;
  requires_review: boolean;
  verification_status: VerificationStatus | null;
  verification_id: string | null;
}

export interface DashboardOverview {
  total_pipelines: number;
  total_migration_jobs: number;
  successful_migrations: number;
  failed_migrations: number;
  verification_success_rate: number | null;
  verification_counts: Record<VerificationStatus, number>;
  recent_jobs: MigrationJob[];
}

export interface JobList {
  items: MigrationJob[];
  total: number;
  limit: number;
  offset: number;
}

export interface ExamplePipeline {
  id: string;
  name: string;
  description: string;
  file_name: string;
  tags: string[];
  scripts: string[];
}

export interface ProjectStatus {
  name: string;
  version: string;
  environment: string;
  phase: number;
  source: string;
  target: string;
  example_count: number;
  migration_job_count: number;
  migration_available: boolean;
  verification_available: boolean;
}

export interface Workspace {
  health: { status: "ok"; database: "ready" };
  status: ProjectStatus;
  examples: ExamplePipeline[];
}
