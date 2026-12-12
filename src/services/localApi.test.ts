import { expect, test } from "vitest";
import { localApiOrigin } from "./localApi";

test("accepts local workspace origins and rejects destinations outside them", () => {
  expect(localApiOrigin("http://127.0.0.1:8000/")).toBe(
    "http://127.0.0.1:8000",
  );
  expect(localApiOrigin("http://localhost:8000")).toBe("http://localhost:8000");
  expect(() => localApiOrigin("https://external.example")).toThrow();
  expect(() => localApiOrigin("http://localhost:8000/api")).toThrow();
  expect(() => localApiOrigin("http://sample@localhost:8000")).toThrow();
});
