import { CircleCheck } from "lucide-react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";

test("React renders the smoke-check icon", () => {
  expect(renderToStaticMarkup(<CircleCheck aria-hidden="true" />)).toContain(
    "<svg",
  );
});
