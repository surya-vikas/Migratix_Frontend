import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import type { MigrationJob } from "../types/workspace";
import { JobsTable } from "./JobsTable";

test("displays persisted verification independently of artifact generation", () => {
  const migration: MigrationJob = {
    id: "stored-job",
    pipeline_name: "regional_sales",
    created_at: "2026-12-07T00:00:00Z",
    source: "Apache Airflow + PySpark",
    target: "Databricks Workflows + PySpark",
    status: "succeeded",
    requires_review: false,
    verification_status: "not_equivalent",
    verification_id: "stored-comparison",
  };
  const html = renderToStaticMarkup(
    <JobsTable
      items={[
        migration,
        {
          ...migration,
          id: "blocked-job",
          requires_review: true,
          verification_status: null,
          verification_id: null,
        },
      ]}
    />,
  );
  expect(html).toContain("Package generated");
  expect(html).toContain("Not equivalent");
  expect(html).toContain("Needs mapping review");
  expect(html).toContain("No result");
  expect(html).toContain("#/verification?report=stored-comparison");
  expect(html).toContain("#/reports?migration=stored-job");
});
