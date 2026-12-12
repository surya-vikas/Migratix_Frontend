import type {
  DashboardOverview,
  ExamplePipeline,
  JobList,
  JobStatus,
  ProjectStatus,
  Workspace,
} from "../types/workspace";
import type { PipelineDetail, PipelineRecord } from "../types/pipeline";
import type { WorkflowIR } from "../types/ir";
import type { MigrationResult } from "../types/migration";
import type { MigrationReport } from "../types/reporting";
import type {
  OrchestrationRequest,
  OrchestrationRun,
  RunSummary,
} from "../types/orchestration";
import type {
  VerificationReport,
  VerificationRequest,
  VerificationSummary,
} from "../types/verification";
import { localApiOrigin } from "./localApi";

const configuredOrigin = import.meta.env.VITE_API_BASE_URL;
const base = configuredOrigin ? localApiOrigin(configuredOrigin) : "";

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  headers.set("Accept", "application/json");
  const response = await fetch(`${base}${path}`, {
    ...init,
    headers,
  });
  if (!response.ok) {
    const json = await response.json().catch(() => null);
    const message = json?.error?.message;
    throw new Error(
      typeof message === "string"
        ? message
        : `The workspace API returned HTTP ${response.status}.`,
    );
  }
  return response.json() as Promise<T>;
}

function get<T>(path: string, signal: AbortSignal): Promise<T> {
  return request(path, { signal });
}

export async function loadWorkspace(signal: AbortSignal): Promise<Workspace> {
  const [health, status, examples] = await Promise.all([
    get<Workspace["health"]>("/health", signal),
    get<ProjectStatus>("/api/v1/status", signal),
    get<ExamplePipeline[]>("/api/v1/examples", signal),
  ]);
  return { health, status, examples };
}

export function loadJobs(
  signal: AbortSignal,
  offset: number,
  status: JobStatus | "",
): Promise<JobList> {
  const query = new URLSearchParams({ limit: "10", offset: String(offset) });
  if (status) query.set("status", status);
  return get<JobList>(`/api/v1/migration-jobs?${query}`, signal);
}

export function loadOverview(signal: AbortSignal) {
  return get<DashboardOverview>("/api/v1/overview", signal);
}

export function getMigrationReport(id: string, signal: AbortSignal) {
  return get<MigrationReport>(
    `/api/v1/migration-jobs/${encodeURIComponent(id)}/report`,
    signal,
  );
}

export function migrationReportUrl(id: string) {
  return `${base}/api/v1/migration-jobs/${encodeURIComponent(id)}/report/download`;
}

export function getMigration(id: string, signal: AbortSignal) {
  return get<MigrationResult>(
    `/api/v1/migration-jobs/${encodeURIComponent(id)}`,
    signal,
  );
}

export function loadPipelines(signal: AbortSignal): Promise<PipelineRecord[]> {
  return get<PipelineRecord[]>("/api/v1/pipelines", signal);
}

export function loadWorkflowIR(
  id: string,
  signal: AbortSignal,
): Promise<WorkflowIR> {
  return get<WorkflowIR>(
    `/api/v1/pipelines/${encodeURIComponent(id)}/ir`,
    signal,
  );
}

export function getPipeline(id: string): Promise<PipelineDetail> {
  return request<PipelineDetail>(`/api/v1/pipelines/${encodeURIComponent(id)}`);
}

export function uploadPipeline(
  dag: File,
  scripts: File[],
): Promise<PipelineRecord> {
  const body = new FormData();
  body.set("dag", dag);
  for (const script of scripts) body.append("scripts", script);
  return request<PipelineRecord>("/api/v1/pipelines", { method: "POST", body });
}

export function parsePipeline(id: string): Promise<PipelineDetail> {
  return request<PipelineDetail>(
    `/api/v1/pipelines/${encodeURIComponent(id)}/parse`,
    { method: "POST" },
  );
}

export function analyzeExample(id: string): Promise<PipelineDetail> {
  return request<PipelineDetail>(
    `/api/v1/examples/${encodeURIComponent(id)}/analyze`,
    { method: "POST" },
  );
}

export function startMigration(pipelineId: string): Promise<MigrationResult> {
  return request<MigrationResult>("/api/v1/migration-jobs", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ pipeline_id: pipelineId }),
  });
}

export function startVerification(
  input: VerificationRequest,
): Promise<VerificationReport> {
  return request<VerificationReport>("/api/v1/verifications", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
}

export function listVerifications(
  signal: AbortSignal,
): Promise<VerificationSummary[]> {
  return get<VerificationSummary[]>("/api/v1/verifications", signal);
}

export function getVerification(
  id: string,
  signal?: AbortSignal,
): Promise<VerificationReport> {
  return request<VerificationReport>(
    `/api/v1/verifications/${encodeURIComponent(id)}`,
    { signal },
  );
}

export function verificationReportUrl(id: string): string {
  return `${base}/api/v1/verifications/${encodeURIComponent(id)}/report`;
}

export function migrationArtifactUrl(
  id: string,
  suffix: "artifacts" | "configuration",
): string {
  return `${base}/api/v1/migration-jobs/${encodeURIComponent(id)}/${suffix}`;
}

const orchestrationPath = "/api/v1/orchestrations";

export function startOrchestration(input: OrchestrationRequest) {
  return request<OrchestrationRun>(orchestrationPath, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
}

export function listOrchestrations(signal: AbortSignal) {
  return get<RunSummary[]>(orchestrationPath, signal);
}

export function getOrchestration(id: string, signal?: AbortSignal) {
  return request<OrchestrationRun>(
    `${orchestrationPath}/${encodeURIComponent(id)}`,
    { signal },
  );
}

export function approveOrchestration(id: string, previousId: string) {
  return request<OrchestrationRun>(
    `${orchestrationPath}/${encodeURIComponent(id)}/approve`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ expected_active_migration_id: previousId }),
    },
  );
}

export function orchestrationReportUrl(id: string) {
  return `${base}${orchestrationPath}/${encodeURIComponent(id)}/report`;
}
