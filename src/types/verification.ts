export type VerificationStatus =
  | "equivalent_for_tested_input"
  | "not_equivalent"
  | "inconclusive"
  | "execution_failed";

export type VerificationDataset = "edge" | "nominal" | "public";

export type Fault =
  | "filter_operator"
  | "missing_transformation"
  | "join_condition"
  | "aggregation"
  | "type_conversion"
  | "missing_column"
  | "null_handling";

export interface VerificationRequest {
  mode: "case" | "suite";
  dataset?: VerificationDataset;
  fault?: Fault | null;
  migration_job_id?: string;
  strategy?: "auto" | "exact" | "partitioned";
}

export interface VerificationSummary {
  id: string;
  created_at: string;
  pipeline: string;
  status: VerificationStatus;
  request: VerificationRequest;
  candidate_migration_job_id?: string | null;
  verified_migration_job_id?: string | null;
}

interface Trace {
  operation: string;
  file: string;
  line: number | null;
  expression: string | null;
}

export interface OutputComparison {
  output: string;
  status: VerificationStatus;
  strategy: "exact" | "partitioned" | null;
  source_rows: number | null;
  target_rows: number | null;
  source_schema: unknown;
  target_schema: unknown;
  source_only_rows: number | null;
  target_only_rows: number | null;
  duplicate_multiplicity_differences: number | null;
  differences: {
    category: string;
    message: string;
    column: string | null;
    source: unknown;
    target: unknown;
  }[];
  row_samples: { row: unknown[]; source_count: number; target_count: number }[];
  source_operations: Trace[];
  target_operations: Trace[];
}

export interface VerificationCase {
  id: string;
  dataset: VerificationDataset;
  fault: Fault | null;
  expected_on_fixture: VerificationStatus;
  status: VerificationStatus;
  duration_seconds: number;
  input_fingerprints: Record<string, string>;
  outputs: OutputComparison[];
  message: string | null;
}

export interface VerificationReport extends VerificationSummary {
  rules?: {
    column_order_matters: boolean;
    require_row_order: boolean;
    check_nullability: boolean;
  };
  spark_version: string | null;
  cases: VerificationCase[];
  experiment: {
    cases: number;
    decided: number;
    fixture_expectations_met: number;
    true_positives: number;
    true_negatives: number;
    false_positives: number;
    false_negatives: number;
    accuracy: number | null;
    recall: number | null;
    precision: number | null;
  } | null;
  message: string | null;
}
