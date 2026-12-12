import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import type { VerificationReport } from "../types/verification";
import { VerificationReportView } from "./VerificationReportView";

test("shows row differences at equal output counts and keeps the scope explicit", () => {
  const report: VerificationReport = {
    id: "synthetic-report",
    created_at: "2026-12-07T00:00:00Z",
    pipeline: "regional_sales",
    status: "not_equivalent",
    request: { mode: "case", dataset: "edge", fault: "aggregation" },
    spark_version: "4.1.1",
    experiment: null,
    message: null,
    cases: [
      {
        id: "edge-aggregation",
        dataset: "edge",
        fault: "aggregation",
        expected_on_fixture: "not_equivalent",
        status: "not_equivalent",
        duration_seconds: 1.2,
        input_fingerprints: {},
        message: null,
        outputs: [
          {
            output: "regional_sales",
            status: "not_equivalent",
            strategy: "exact",
            source_rows: 3,
            target_rows: 3,
            source_schema: {},
            target_schema: {},
            source_only_rows: 1,
            target_only_rows: 1,
            duplicate_multiplicity_differences: 0,
            differences: [
              {
                category: "row_values",
                message: "Full-row multisets differ.",
                column: null,
                source: 1,
                target: 1,
              },
            ],
            row_samples: [
              { row: ["east", 28.75], source_count: 1, target_count: 0 },
            ],
            source_operations: [
              {
                operation: "aggregate",
                file: "source.py",
                line: 6,
                expression: "sum(amount)",
              },
            ],
            target_operations: [
              {
                operation: "aggregate",
                file: "target.py",
                line: 9,
                expression: "max(amount)",
              },
            ],
          },
        ],
      },
    ],
  };
  const html = renderToStaticMarkup(<VerificationReportView report={report} />);
  expect(html).toContain("Full-row multisets differ.");
  expect(html).toContain("28.75");
  expect(html).toContain("target.py:9");
  expect(html).toContain("apply to the tested fixtures");
});
