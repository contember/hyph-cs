// Label the word list: every form hyphenated by the IJP rules in src/rules.ts.
//
// Input:  ../data/forms.tsv
// Output: ../build/labels.tsv (word, hyphenated form, frequency, split)
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { marked } from "../src/common";
import { hyphenate, makeContext } from "../src/rules";

const ROOT = join(import.meta.dir, "..");
const rows = readFileSync(join(ROOT, "data", "forms.tsv"), "utf8").split("\n").filter(Boolean).map((l) => l.split("\t"));
const ctx = makeContext(new Map(rows.map((r) => [r[0], Number(r[1])] as [string, number])));
mkdirSync(join(ROOT, "build"), { recursive: true });
writeFileSync(
  join(ROOT, "build", "labels.tsv"),
  rows.map(([w, f, s]) => `${w}\t${marked(w, hyphenate(w, ctx))}\t${f}\t${s}\n`).join(""),
);
console.log("labelled", rows.length);
