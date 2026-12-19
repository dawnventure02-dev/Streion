import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, test } from "vitest";
import { Button } from "./Button";
import { Field } from "./Field";
import { FilterChips } from "./FilterChips";

describe("Button", () => {
  test("renders a button that does not submit forms by default", () => {
    render(<Button>Notify me</Button>);
    expect(screen.getByRole("button", { name: "Notify me" }).getAttribute("type")).toBe("button");
  });

  test("renders a link when given an href", () => {
    render(<Button href="/events">Join a run</Button>);
    expect(screen.getByRole("link", { name: "Join a run" }).getAttribute("href")).toBe("/events");
  });

  test("a disabled link is announced as disabled and leaves the tab order", () => {
    render(
      <Button href="/events" disabled>
        Sold out
      </Button>,
    );
    const link = screen.getByRole("link", { name: "Sold out" });
    expect(link.getAttribute("aria-disabled")).toBe("true");
    expect(link.getAttribute("tabindex")).toBe("-1");
  });
});

describe("Field", () => {
  test("the label names the input", () => {
    render(<Field label="Email" type="email" />);
    expect(screen.getByLabelText("Email").tagName).toBe("INPUT");
  });

  test("an error marks the input invalid and is read with it", () => {
    render(<Field label="Password" error="That password doesn’t match this account." />);
    const input = screen.getByLabelText("Password");
    expect(input.getAttribute("aria-invalid")).toBe("true");
    const message = screen.getByText("That password doesn’t match this account.");
    expect(input.getAttribute("aria-describedby")).toBe(message.id);
  });
});

describe("FilterChips", () => {
  const options = [
    { value: "all", label: "All events" },
    { value: "upcoming", label: "Upcoming" },
    { value: "past", label: "Past" },
  ];

  test("single mode with a catch-all switches between chips", () => {
    render(<FilterChips label="Event status" mode="single" allValue="all" defaultValue={["all"]} options={options} />);
    const all = screen.getByRole("button", { name: "All events" });
    const upcoming = screen.getByRole("button", { name: "Upcoming" });

    fireEvent.click(upcoming);
    expect(upcoming.getAttribute("aria-pressed")).toBe("true");
    expect(all.getAttribute("aria-pressed")).toBe("false");

    fireEvent.click(upcoming);
    expect(all.getAttribute("aria-pressed")).toBe("true");
  });

  test("reports the new selection to onChange", () => {
    const seen: string[][] = [];
    render(<FilterChips label="Distance" options={options.slice(1)} onChange={(next) => seen.push(next)} />);
    fireEvent.click(screen.getByRole("button", { name: "Past" }));
    expect(seen).toEqual([["past"]]);
  });
});
