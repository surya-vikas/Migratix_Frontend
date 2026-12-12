import type { JobStatus } from "./workspace";

export type MappingStatus =
  | "supported"
  | "supported_with_warning"
  | "requires_manual_review"
  | "unsupported";

export interface MigrationSummary {
  jobs_api_version: "2.2";
  total_tasks: number;
  migrated_tasks: number;
  unsupported_tasks: number;
  manual_review_tasks: number;
  warnings: {
    code: string;
    message: string;
    task_id: string | null;
    operation_id: string | null;
  }[];
  generated_files: string[];
  dependencies_preserved: boolean;
  dependency_count: number;
  estimated_completeness: number;
  task_keys: Record<string, string>;
  task_statuses: Record<string, MappingStatus>;
  operations: {
    task_id: string;
    operation_id: string;
    operation: string;
    status: MappingStatus;
    message: string | null;
    emitted: boolean;
  }[];
}

export interface MigrationResult {
  id: string;
  pipeline_id: string;
  pipeline_name: string;
  status: JobStatus;
  created_at: string;
  summary: MigrationSummary | null;
  error: string | null;
}
