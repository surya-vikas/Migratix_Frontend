import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import type { PipelineAnalysis } from "../types/pipeline";
import { TaskGraph } from "./TaskGraph";

const analysis: PipelineAnalysis = {
  schema_version: 1,
  valid: true,
  complete: true,
  dag: {
    id: "orders",
    schedule: "@daily",
    schedule_expression: "'@daily'",
    start_date_expression: null,
    catchup: false,
    description: null,
    tags: [],
  },
  tasks: [],
  warnings: [],
  graph: {
    nodes: [
      { id: "extract", group: null, operator: "PythonOperator" },
      { id: "load", group: null, operator: "SparkSubmitOperator" },
    ],
    edges: [{ upstream: "extract", downstream: "load" }],
    execution_order: ["extract", "load"],
    stages: [["extract"], ["load"]],
    cycle: [],
    mermaid: "",
  },
};

test("renders dependency stages and an explicit upstream task", () => {
  const html = renderToStaticMarkup(<TaskGraph graph={analysis.graph} />);
  expect(html).toContain("Stage 2");
  expect(html).toContain("SparkSubmitOperator");
  expect(html).toContain("Depends on");
  expect(html).toContain("extract → load");
});

test("shows a cycle without displaying a topological order", () => {
  const cyclic: PipelineAnalysis = {
    ...analysis,
    valid: false,
    complete: false,
    graph: {
      ...analysis.graph,
      stages: [],
      execution_order: [],
      cycle: ["extract", "load", "extract"],
    },
  };
  const html = renderToStaticMarkup(<TaskGraph graph={cyclic.graph} />);
  expect(html).toContain("Dependency cycle");
  expect(html).not.toContain("Topological order");
  expect(html).not.toContain("Stage 1");
});
