// @vitest-environment node
import { expect, test } from "vitest";
import { zip } from "./zip";

test("the directory points at each file", async () => {
  async function* files() {
    yield { name: "my-data.json", data: Buffer.from("{}") };
    yield { name: "proofs/1.jpg", data: Buffer.from("abc") };
  }
  const parts: Buffer[] = [];
  for await (const part of zip(files())) parts.push(part);
  const all = Buffer.concat(parts);
  const end = all.subarray(-22);
  expect(end.readUInt16LE(10)).toBe(2);
  let at = end.readUInt32LE(16);
  for (const [name, text] of [["my-data.json", "{}"], ["proofs/1.jpg", "abc"]]) {
    expect(all.readUInt32LE(at)).toBe(0x02014b50);
    const nameLength = all.readUInt16LE(at + 28);
    expect(all.toString("utf8", at + 46, at + 46 + nameLength)).toBe(name);
    const start = all.readUInt32LE(at + 42);
    expect(all.readUInt32LE(start)).toBe(0x04034b50);
    expect(all.toString("utf8", start + 30 + nameLength, start + 30 + nameLength + text.length)).toBe(text);
    at += 46 + nameLength;
  }
});
