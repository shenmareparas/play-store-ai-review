import { test, expect, beforeEach, afterEach } from "bun:test";
import {
  loadPackageReviews,
  loadPackageNotes,
  readStoredValue,
  reviewStorageKey,
  saveWorkspaceConfig,
} from "../src/features/workspace/workspace-storage";
const original = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
let values;
beforeEach(() => {
  values = new Map();
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: {
      getItem: (key) => values.get(key) ?? null,
      setItem: (key, value) => values.set(key, value),
    },
  });
});
afterEach(() => {
  if (original) Object.defineProperty(globalThis, "localStorage", original);
  else delete globalThis.localStorage;
});
test("only the original package can migrate legacy reviews and release notes", () => {
  values.set("reviews:owner", "app.one");
  values.set(
    "playstore_ai_reviews",
    JSON.stringify([
      {
        id: "1",
        authorName: "Alex",
        reviewText: "Great",
        reviewDate: "2026-02-01",
        draft: "Thank you",
      },
    ]),
  );
  values.set("playstore_ai_patchnotes:v1", '[{"id":"v1"}]');
  expect(loadPackageReviews("app.one")[0].draft).toBe("Thank you");
  expect(loadPackageNotes("app.one")).toEqual([{ id: "v1" }]);
  expect(loadPackageReviews("app.two")).toEqual([]);
  expect(loadPackageNotes("app.two")).toEqual([]);
  values.set(reviewStorageKey("app.one"), "[]");
  expect(loadPackageReviews("app.one")).toEqual([]);
});
test("copying unassigned reviews requires confirmation and respects existing packages", () => {
  const config = { packageName: "" },
    next = { packageName: " app.test " };
  values.set(reviewStorageKey(""), '[{"id":"source"}]');
  saveWorkspaceConfig(config, next, () => false);
  expect(loadPackageReviews("app.test")).toEqual([]);
  saveWorkspaceConfig(config, next, () => true);
  expect(loadPackageReviews("app.test")).toEqual([{ id: "source" }]);
  values.set(reviewStorageKey("app.test"), '[{"id":"existing"}]');
  saveWorkspaceConfig(config, next, () => {
    throw Error("must not prompt");
  });
  expect(loadPackageReviews("app.test")).toEqual([{ id: "existing" }]);
});
test("invalid stored JSON is recoverable", () => {
  values.set("sample", "{invalid");
  expect(readStoredValue("sample", [])).toEqual([]);
  expect(
    [...values.keys()].some((key) => key.startsWith("sample:invalid:")),
  ).toBeTrue();
});
