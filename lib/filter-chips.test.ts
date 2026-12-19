import { describe, expect, test } from "vitest";
import { nextSelection } from "./filter-chips";

describe("nextSelection: multi mode", () => {
  const multi = { mode: "multi" } as const;
  const multiAll = { mode: "multi", allValue: "all" } as const;

  test("toggles a chip on and off", () => {
    expect(nextSelection([], "run", multi)).toEqual(["run"]);
    expect(nextSelection(["run"], "walk", multi)).toEqual(["run", "walk"]);
    expect(nextSelection(["run", "walk"], "run", multi)).toEqual(["walk"]);
  });

  test("can end with nothing selected when there is no catch-all", () => {
    expect(nextSelection(["run"], "run", multi)).toEqual([]);
  });

  test("a specific chip replaces the catch-all", () => {
    expect(nextSelection(["all"], "10", multiAll)).toEqual(["10"]);
  });

  test("the catch-all clears every other chip", () => {
    expect(nextSelection(["5", "21"], "all", multiAll)).toEqual(["all"]);
  });

  test("turning off the last specific chip falls back to the catch-all", () => {
    expect(nextSelection(["21"], "21", multiAll)).toEqual(["all"]);
  });

  test("does not mutate the current selection", () => {
    const current = Object.freeze(["run"]);
    nextSelection(current, "walk", multi);
    expect(current).toEqual(["run"]);
  });
});

describe("nextSelection: single mode", () => {
  const single = { mode: "single" } as const;
  const singleAll = { mode: "single", allValue: "all" } as const;

  test("switches to the clicked chip", () => {
    expect(nextSelection(["all"], "upcoming", singleAll)).toEqual(["upcoming"]);
    expect(nextSelection(["upcoming"], "past", singleAll)).toEqual(["past"]);
  });

  test("clicking the chip that is on returns to the catch-all", () => {
    expect(nextSelection(["past"], "past", singleAll)).toEqual(["all"]);
  });

  test("without a catch-all, the chip that is on stays on, like a tab", () => {
    expect(nextSelection(["registered"], "registered", single)).toEqual(["registered"]);
  });
});
