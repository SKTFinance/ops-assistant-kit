#!/usr/bin/env bun
// Task ledger: every task is written down when it arrives and can only be
// closed with proof. Proof is checked, not trusted:
//   commit:<sha>[@<repo-path>]   the commit must exist in that repository
//   file:<path>                  the file must exist and be non-empty
// Storage is one JSON file, so it works on any small server without a database.
//
// Usage:
//   bun ledger.ts add "text of the task"
//   bun ledger.ts list
//   bun ledger.ts close <id> commit:<sha>[@<repo>] | file:<path>
import { existsSync, readFileSync, renameSync, statSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";

export type Task = { id: string; text: string; createdAt: string; closedAt?: string; proof?: string };

const FILE = process.env.LEDGER_FILE ?? "ledger.json";

export function load(file = FILE): Task[] {
  return existsSync(file) ? (JSON.parse(readFileSync(file, "utf8")) as Task[]) : [];
}

// Write to a side file first, then rename: a crash never leaves a half-written ledger.
export function save(tasks: Task[], file = FILE): void {
  const tmp = `${file}.tmp`;
  writeFileSync(tmp, JSON.stringify(tasks, null, 2) + "\n");
  renameSync(tmp, file);
}

export function add(text: string, file = FILE): Task {
  const tasks = load(file);
  const task: Task = { id: Math.random().toString(36).slice(2, 10), text, createdAt: new Date().toISOString() };
  tasks.push(task);
  save(tasks, file);
  return task;
}

/** Returns a description of the verified proof, or throws if it does not hold. */
export function verifyProof(proof: string): string {
  const [kind, ...restParts] = proof.split(":");
  const rest = restParts.join(":");
  if (kind === "file") {
    if (!rest || !existsSync(rest)) throw new Error(`proof file not found: ${rest}`);
    const size = statSync(rest).size;
    if (size === 0) throw new Error(`proof file is empty: ${rest}`);
    return `file ${rest}, ${size} bytes`;
  }
  if (kind === "commit") {
    const [sha, repo = "."] = rest.split("@");
    if (!/^[0-9a-f]{7,40}$/i.test(sha ?? "")) throw new Error(`not a commit id: ${sha}`);
    const r = spawnSync("git", ["-C", repo, "cat-file", "-e", `${sha}^{commit}`]);
    if (r.status !== 0) throw new Error(`commit ${sha} not found in ${repo}`);
    return `commit ${sha} in ${repo}`;
  }
  throw new Error("proof must be commit:<sha>[@<repo>] or file:<path>");
}

export function close(id: string, proof: string, file = FILE): Task {
  const tasks = load(file);
  const task = tasks.find((t) => t.id === id);
  if (!task) throw new Error(`no task with id ${id}`);
  if (task.closedAt) throw new Error(`task ${id} is already closed`);
  task.proof = verifyProof(proof);
  task.closedAt = new Date().toISOString();
  save(tasks, file);
  return task;
}

if (import.meta.main) {
  const [cmd, a, b] = process.argv.slice(2);
  try {
    if (cmd === "add" && a) console.log(`added ${add(a).id}`);
    else if (cmd === "list") for (const t of load()) console.log(`${t.closedAt ? "closed" : "open  "} ${t.id}  ${t.text}${t.proof ? `  [${t.proof}]` : ""}`);
    else if (cmd === "close" && a && b) console.log(`closed ${close(a, b).id}`);
    else { console.error("usage: ledger.ts add <text> | list | close <id> <proof>"); process.exit(2); }
  } catch (e) { console.error(`error: ${(e as Error).message}`); process.exit(1); }
}
