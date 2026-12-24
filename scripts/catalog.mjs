#!/usr/bin/env node
/**
 * Search, sync, and install components from the 940+ item remocn.dev registry.
 *
 * Usage:
 *   pnpm catalog search <query>      # search local docs/remocn-index.tsv
 *   pnpm catalog add <name>          # install component via shadcn from remocn.dev
 *   pnpm catalog sync                # refresh docs/remocn-index.tsv from remocn.dev
 */

import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const INDEX_PATH = path.join(ROOT, "docs/remocn-index.tsv");
const REGISTRY_URL = "https://remocn.dev/r/registry.json";

const [cmd, ...rest] = process.argv.slice(2);

async function sync() {
  const res = await fetch(REGISTRY_URL);
  if (!res.ok) throw new Error(`HTTP ${res.status} fetching ${REGISTRY_URL}`);
  const data = await res.json();
  const lines = (data.items ?? []).map((it) => {
    const desc = String(it.description ?? "").replace(/[\r\n\t]+/g, " ").trim();
    return `${it.name}\t${it.type ?? "registry:component"}\t${desc}`;
  });
  fs.mkdirSync(path.dirname(INDEX_PATH), { recursive: true });
  fs.writeFileSync(INDEX_PATH, lines.join("\n") + "\n", "utf8");
  console.log(`Synced ${lines.length} remocn.dev items -> ${path.relative(ROOT, INDEX_PATH)}`);
}

function search(terms) {
  if (!fs.existsSync(INDEX_PATH)) {
    console.error("Index missing. Run: pnpm catalog sync");
    process.exit(1);
  }
  const needles = terms.map((t) => t.toLowerCase()).filter(Boolean);
  const lines = fs.readFileSync(INDEX_PATH, "utf8").split("\n").filter(Boolean);
  const hits = lines.filter((line) => {
    const lower = line.toLowerCase();
    return needles.every((n) => lower.includes(n));
  });
  console.log(`Matches (${hits.length} / ${lines.length}):`);
  for (const h of hits.slice(0, 40)) {
    const [name, , desc] = h.split("\t");
    console.log(`  ${name.padEnd(32)} ${desc}`);
  }
  if (hits.length > 40) {
    console.log(`  ... and ${hits.length - 40} more (narrow your query)`);
  }
}

function add(names) {
  if (names.length === 0) {
    console.error("Usage: pnpm catalog add <component-name> [more...]");
    process.exit(1);
  }
  const urls = names.map((n) =>
    n.startsWith("http") ? n : `https://remocn.dev/r/${n}.json`,
  );
  execFileSync("pnpm", ["dlx", "shadcn@latest", "add", ...urls], {
    cwd: ROOT,
    stdio: "inherit",
  });
}

if (cmd === "sync") {
  await sync();
} else if (cmd === "search") {
  search(rest);
} else if (cmd === "add") {
  add(rest);
} else {
  console.log("Usage:\n  pnpm catalog search <query>\n  pnpm catalog add <name>\n  pnpm catalog sync");
  process.exit(cmd ? 1 : 0);
}
