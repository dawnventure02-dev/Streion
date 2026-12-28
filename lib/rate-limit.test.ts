// @vitest-environment node
import { expect, test } from "vitest";
import { createLocalDb } from "@/db/local";
import * as schema from "@/db/schema";
import type { Db } from "@/db/seed";
import { countTry } from "./rate-limit";

test("allows up to the limit, then again after the window", async () => {
  const db = (await createLocalDb({ withSeed: false })).db as unknown as Db;
  const now = new Date("2027-01-01T10:00:00Z");
  const tries = await Promise.all(Array.from({ length: 5 }, () => countTry(db, "login:a@example.com", 3, 15, now)));
  expect(tries.filter(Boolean)).toHaveLength(3);
  expect(await countTry(db, "login:b@example.com", 3, 15, now)).toBe(true);
  expect(await countTry(db, "login:a@example.com", 3, 15, new Date("2027-01-01T10:14:59Z"))).toBe(false);
  expect(await countTry(db, "login:a@example.com", 3, 15, new Date("2027-01-01T10:15:00Z"))).toBe(true);
  const keys = (await db.select().from(schema.rateLimits)).map((r) => r.key).join();
  expect(keys).not.toContain("example.com");
}, 30_000);
