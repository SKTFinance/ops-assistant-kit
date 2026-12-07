import { expect, test } from "bun:test";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { add, close, load } from "./ledger";

const dir = () => mkdtempSync(join(tmpdir(), "ledger-"));

test("a task cannot be closed without valid proof", () => {
  const file = join(dir(), "l.json");
  const t = add("ship the fix", file);
  expect(() => close(t.id, "file:/does/not/exist", file)).toThrow();
  expect(() => close(t.id, "done", file)).toThrow();
  expect(load(file)[0].closedAt).toBeUndefined();
});

test("an empty file is not proof", () => {
  const d = dir(); const file = join(d, "l.json"); const empty = join(d, "empty.txt");
  writeFileSync(empty, "");
  const t = add("write the report", file);
  expect(() => close(t.id, `file:${empty}`, file)).toThrow();
});

test("a real file closes the task and the proof is recorded", () => {
  const d = dir(); const file = join(d, "l.json"); const report = join(d, "report.md");
  writeFileSync(report, "result\n");
  const t = add("write the report", file);
  const closed = close(t.id, `file:${report}`, file);
  expect(closed.closedAt).toBeDefined();
  expect(load(file)[0].proof).toContain("report.md");
  expect(() => close(t.id, `file:${report}`, file)).toThrow();
});

test("a commit id that does not exist is rejected", () => {
  const file = join(dir(), "l.json");
  const t = add("merge the branch", file);
  expect(() => close(t.id, "commit:0000000000000000000000000000000000000000", file)).toThrow();
});
