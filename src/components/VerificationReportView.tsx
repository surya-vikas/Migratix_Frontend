import { useState } from "react";
import type {
  Fault,
  OutputComparison,
  VerificationReport,
  VerificationStatus,
} from "../types/verification";

export const faultLabels: Record<Fault, string> = {
  filter_operator: "Incorrect filter operator",
  missing_transformation: "Missing filter",
  join_condition: "Incorrect join condition",
  aggregation: "Changed aggregation",
  type_conversion: "Incorrect type conversion",
  missing_column: "Missing output column",
  null_handling: "Incorrect null handling",
};

export const verificationLabels: Record<VerificationStatus, [string, string]> =
  {
    equivalent_for_tested_input: [
      "Equivalent for tested input",
      "status-equivalent",
    ],
    not_equivalent: ["Not equivalent", "status-failed"],
    inconclusive: ["Inconclusive", "status-review"],
    execution_failed: ["Execution failed", "status-failed"],
  };

export function VerificationStatusBadge({
  status,
}: {
  status: VerificationStatus;
}) {
  const [label, tone] = verificationLabels[status];
  return (
    <span className={`status-badge ${tone}`}>
      <span />
      {label}
    </span>
  );
}

function OutputSchema({ name, schema }: { name: string; schema: unknown }) {
  if (schema === null)
    return (
      <div>
        <h4>{name}</h4>
        <p>Schema unavailable</p>
      </div>
    );
  const fields =
    typeof schema === "object" &&
    schema &&
    "fields" in schema &&
    Array.isArray(schema.fields)
      ? schema.fields
      : null;
  return (
    <div>
      <h4>{name}</h4>
      {fields ? (
        <div
          className="table-container"
          tabIndex={0}
          role="region"
          aria-label={`${name} schema columns`}
        >
          <table className="jobs-table schema-table">
            <thead>
              <tr>
                <th scope="col">Column</th>
                <th scope="col">Type</th>
                <th scope="col">Nullable</th>
              </tr>
            </thead>
            <tbody>
              {fields.map((field, index) => (
                <tr key={index}>
                  <td>{field.name}</td>
                  <td>
                    <code>
                      {typeof field.type === "string"
                        ? field.type
                        : JSON.stringify(field.type)}
                    </code>
                  </td>
                  <td>
                    {field.nullable === true
                      ? "Yes"
                      : field.nullable === false
                        ? "No"
                        : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <pre>
          <code>{JSON.stringify(schema, null, 2)}</code>
        </pre>
      )}
    </div>
  );
}

function OutputDetails({ output }: { output: OutputComparison }) {
  return (
    <section className="verification-output">
      <div className="ir-toolbar">
        <h3>{output.output}</h3>
        <VerificationStatusBadge status={output.status} />
      </div>
      <dl className="verification-counts">
        <div>
          <dt>Source rows</dt>
          <dd>{output.source_rows ?? "—"}</dd>
        </div>
        <div>
          <dt>Target rows</dt>
          <dd>{output.target_rows ?? "—"}</dd>
        </div>
        <div>
          <dt>Source-only rows</dt>
          <dd>{output.source_only_rows ?? "—"}</dd>
        </div>
        <div>
          <dt>Target-only rows</dt>
          <dd>{output.target_only_rows ?? "—"}</dd>
        </div>
        <div>
          <dt>Duplicate differences</dt>
          <dd>{output.duplicate_multiplicity_differences ?? "—"}</dd>
        </div>
      </dl>
      {output.strategy && (
        <p className="analysis-note">
          <strong>Comparison</strong>{" "}
          {output.strategy === "exact"
            ? "Exact in-memory multiset"
            : "Partitioned full-row multiset"}
        </p>
      )}
      {output.differences.length > 0 && (
        <ul className="verification-differences">
          {output.differences.map((item, index) => (
            <li key={index}>
              <div>
                <span>{item.category.replaceAll("_", " ")}</span>
                {item.column && <code>{item.column}</code>}
              </div>
              <strong>{item.message}</strong>
              <dl>
                <div>
                  <dt>Source</dt>
                  <dd>
                    <code>{JSON.stringify(item.source)}</code>
                  </dd>
                </div>
                <div>
                  <dt>Target</dt>
                  <dd>
                    <code>{JSON.stringify(item.target)}</code>
                  </dd>
                </div>
              </dl>
            </li>
          ))}
        </ul>
      )}
      {output.row_samples.length > 0 && (
        <div
          className="table-container verification-samples"
          tabIndex={0}
          role="region"
          aria-label="Mismatched row samples"
        >
          <table className="jobs-table">
            <thead>
              <tr>
                <th scope="col">Sample row</th>
                <th scope="col">Source occurrences</th>
                <th scope="col">Target occurrences</th>
              </tr>
            </thead>
            <tbody>
              {output.row_samples.map((item, index) => (
                <tr key={index}>
                  <td>
                    <code>{JSON.stringify(item.row)}</code>
                  </td>
                  <td>{item.source_count}</td>
                  <td>{item.target_count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <details className="transformation">
        <summary>
          <strong>Schema comparison</strong>
        </summary>
        <div className="verification-traces">
          <OutputSchema name="Source" schema={output.source_schema} />
          <OutputSchema name="Target" schema={output.target_schema} />
        </div>
      </details>
      <details className="transformation">
        <summary>
          <strong>Source and target operations</strong>
        </summary>
        <div className="verification-traces">
          {(
            [
              ["Source", output.source_operations],
              ["Target", output.target_operations],
            ] as const
          ).map(([name, trace]) => (
            <div key={name}>
              <h4>{name}</h4>
              <ul>
                {trace.map((item, index) => (
                  <li key={index}>
                    <strong>{item.operation.replaceAll("_", " ")}</strong>
                    <small>
                      {item.file}
                      {item.line === null ? "" : `:${item.line}`}
                    </small>
                    <pre>
                      <code>{item.expression}</code>
                    </pre>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </details>
    </section>
  );
}

export function VerificationReportView({
  report,
}: {
  report: VerificationReport;
}) {
  const [index, setIndex] = useState(0);
  const item = report.cases[index];
  const experiment = report.experiment;

  return (
    <section className="panel" aria-labelledby="verification-report-title">
      <div className="panel-heading">
        <div>
          <h2 id="verification-report-title">
            {experiment ? "Fault-detection experiment" : "Comparison report"}
          </h2>
          <p>
            {report.pipeline}
            {report.spark_version && ` · Spark ${report.spark_version}`}
          </p>
        </div>
        {experiment ? (
          <span className="verification-fixture-count">
            {experiment.fixture_expectations_met}/{experiment.cases} fixture
            expectations met
          </span>
        ) : (
          <VerificationStatusBadge status={report.status} />
        )}
      </div>
      <div className="analysis-section verification-report">
        {report.message && (
          <p className="notice analysis-error" role="status">
            {report.message}
          </p>
        )}
        {experiment && (
          <>
            <dl className="verification-counts">
              <div>
                <dt>Detected faults</dt>
                <dd>{experiment.true_positives}</dd>
              </div>
              <div>
                <dt>Correct baselines</dt>
                <dd>{experiment.true_negatives}</dd>
              </div>
              <div>
                <dt>False alarms</dt>
                <dd>{experiment.false_positives}</dd>
              </div>
              <div>
                <dt>Masked faults</dt>
                <dd>{experiment.false_negatives}</dd>
              </div>
            </dl>
            <p className="analysis-note">
              Fault-detection accuracy:{" "}
              {experiment.accuracy === null
                ? "—"
                : `${(100 * experiment.accuracy).toFixed(1)}%`}{" "}
              · {experiment.decided} of {experiment.cases} outcomes decided
            </p>
            <label className="filter-label">
              Inspect case
              <select
                value={index}
                onChange={(event) => setIndex(Number(event.target.value))}
              >
                {report.cases.map((entry, position) => (
                  <option key={entry.id} value={position}>
                    {entry.dataset === "public"
                      ? "NOAA precipitation"
                      : entry.dataset}{" "}
                    · {entry.fault ? faultLabels[entry.fault] : "Baseline"}
                  </option>
                ))}
              </select>
            </label>
          </>
        )}
        {item && (
          <>
            <div className="ir-toolbar">
              <p className="analysis-note">
                <strong>
                  {item.fault ? faultLabels[item.fault] : "Baseline"}
                </strong>{" "}
                ·{" "}
                {item.dataset === "public"
                  ? "NOAA precipitation"
                  : item.dataset}{" "}
                input · {item.duration_seconds.toFixed(2)} s
              </p>
              <VerificationStatusBadge status={item.status} />
            </div>
            {item.message && (
              <p className="notice analysis-error" role="status">
                {item.message}
              </p>
            )}
            {item.outputs.map((output) => (
              <OutputDetails key={output.output} output={output} />
            ))}
            {Object.keys(item.input_fingerprints).length > 0 && (
              <details className="transformation">
                <summary>
                  <strong>Input fingerprints</strong>
                </summary>
                <ul className="transformation-content">
                  {Object.entries(item.input_fingerprints).map(
                    ([name, hash]) => (
                      <li key={name} className="analysis-note">
                        <strong>{name}</strong> <code>{hash}</code>
                      </li>
                    ),
                  )}
                </ul>
              </details>
            )}
          </>
        )}
        <section className="verification-limitations">
          <h3>Verification limitations</h3>
          <p>
            These results apply to the tested fixtures. Input coverage limits
            what the comparison can detect.
          </p>
          <p>
            Execution evidence comes from local PySpark. Databricks runtime
            behavior requires its own validation.
          </p>
          {report.rules && (
            <p>
              Column order{" "}
              {report.rules.column_order_matters ? "is checked" : "is ignored"}.
              Row order{" "}
              {report.rules.require_row_order ? "is required" : "is ignored"}{" "}
              for this comparison. Nullability{" "}
              {report.rules.check_nullability ? "is checked" : "is ignored"}.
            </p>
          )}
        </section>
      </div>
    </section>
  );
}
