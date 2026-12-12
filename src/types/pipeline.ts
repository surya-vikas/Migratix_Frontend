export interface PipelineRecord {
  id: string;
  filename: string;
  scripts: string[];
  created_at: string;
  parsed_at: string | null;
}

export interface Diagnostic {
  code: string;
  message: string;
  severity: "warning" | "error";
  file: string;
  line: number | null;
  task_id: string | null;
}

export interface DataLocation {
  format: string | null;
  paths: string[];
  path_expression: string | null;
  options: Record<string, string>;
}

interface GraphNode {
  id: string;
  operator: string;
  group: string | null;
}

interface Operation {
  name: string;
  expression: string;
  file: string;
  line: number;
  parameters: {
    positional: string[];
    keywords: Record<string, string>;
    unpacked: string[];
  };
}

interface Transformation {
  file: string;
  callable: string | null;
  operations: Operation[];
}

export interface PipelineTask extends GraphNode {
  supported: boolean;
  inputs: DataLocation[];
  outputs: DataLocation[];
  transformations: Transformation[];
}

export interface PipelineAnalysis {
  schema_version: number;
  valid: boolean;
  complete: boolean;
  dag: {
    id: string | null;
    schedule: string | number | null;
    schedule_expression: string | null;
    start_date_expression: string | null;
    catchup: boolean | null;
    description: string | null;
    tags: string[];
  };
  tasks: PipelineTask[];
  graph: {
    nodes: GraphNode[];
    edges: { upstream: string; downstream: string }[];
    execution_order: string[];
    stages: string[][];
    cycle: string[];
    mermaid: string;
  };
  warnings: Diagnostic[];
}

export interface PipelineDetail extends PipelineRecord {
  analysis: PipelineAnalysis | null;
}
