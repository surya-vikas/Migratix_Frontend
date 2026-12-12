import type { Diagnostic } from "./pipeline";

export interface SourceReference {
  file: string;
  line: number | null;
  column: number | null;
  end_line: number | null;
  end_column: number | null;
}

interface DataType {
  kind: string;
  precision: number | null;
  scale: number | null;
  source_name: string | null;
}

interface SourceArguments {
  positional: string[];
  keywords: Record<string, string>;
  unpacked: string[];
}

interface InputPort {
  kind: "dataset" | "expression" | "inline_expression" | "unresolved_dataset";
  ref: string | null;
  text: string | null;
}

export interface IROperation {
  id: string;
  kind: string;
  variant: string;
  inputs: InputPort[];
  output: {
    kind: "dataset" | "expression";
    ref: string;
    data_type: DataType | null;
  };
  source: SourceReference;
  source_callable: string | null;
  expression: string;
  arguments: SourceArguments;
}

export interface IRDataset {
  id: string;
  role: "input" | "intermediate" | "output";
  shape: "table" | "grouped";
  format: "csv" | "json" | "parquet" | "delta" | "memory";
  paths: string[];
  path_expression: string | null;
  options: Record<string, string>;
  fields:
    { name: string; data_type: DataType; nullable: boolean | null }[] | null;
  source: SourceReference;
}

export interface WorkflowIR {
  ir_version: "1.0";
  pipeline: {
    id: string;
    description: string | null;
    tags: string[];
    schedule: string | number | null;
    schedule_expression: string | null;
    start_date_expression: string | null;
    catchup: boolean | null;
    source: SourceReference;
    configuration: SourceArguments | null;
  };
  tasks: {
    id: string;
    group: string | null;
    execution: {
      kind: "transform" | "command" | "control" | "opaque";
      source_operator: string;
      source_arguments: SourceArguments;
      source_options: SourceArguments | null;
      retry_limit: number | null;
      priority: number | null;
      queue: string | null;
      timeout_expression: string | null;
    };
    source: SourceReference;
    operations: IROperation[];
  }[];
  dependencies: { upstream: string; downstream: string }[];
  datasets: IRDataset[];
  issues: (Omit<Diagnostic, "file" | "line"> & {
    source: SourceReference;
    expression: string | null;
  })[];
}
