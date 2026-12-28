import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, expect, test } from "vitest";
import { CookieNotice } from "./CookieNotice";

const script = () => document.querySelector("script[data-streion-analytics]");
beforeEach(() => {
  cleanup();
  localStorage.clear();
  script()?.remove();
});

test("nothing is counted, or asked, while analytics are off", () => {
  render(<CookieNotice enabled={false} />);
  expect(screen.queryByText(/May we count/)).toBeNull();
  expect(script()).toBeNull();
});

test("counting starts only after Allow", () => {
  render(<CookieNotice enabled />);
  expect(script()).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Allow" }));
  expect(script()).not.toBeNull();
  expect(screen.queryByText(/May we count/)).toBeNull();
});

test("No thanks is remembered", () => {
  render(<CookieNotice enabled />);
  fireEvent.click(screen.getByRole("button", { name: "No thanks" }));
  cleanup();
  render(<CookieNotice enabled />);
  expect(screen.queryByText(/May we count/)).toBeNull();
  expect(script()).toBeNull();
});
