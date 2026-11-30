// Material for a review round: where our splits differ from Sojka's, grouped by rule,
// most frequent words first. Writes build/review.md.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { loadPlain, marked, pct, splitsOf, VOWELS } from "../src/common";

const ROOT = join(import.meta.dir, "..");
const LEFT = 2;
const RIGHT = 3;
const ours = loadPlain(join(ROOT, "dist", "hyph-cs.pat.txt"));
const sojka = loadPlain(join(ROOT, "build", "reference", "csskhyphen.pat"));
const prefixes = new Set(
  readFileSync(join(ROOT, "data", "prefixes.txt"), "utf8").split("\n").map((l) => l.trim()).filter((l) => l && !l.startsWith("#")),
);
const rows: [string, number][] = readFileSync(join(ROOT, "build", "labels.tsv"), "utf8")
  .split("\n")
  .filter(Boolean)
  .map((l) => l.split("\t"))
  .map((c) => [c[0], Number(c[2])]);
const words = new Set(rows.map(([w]) => w));
const total = rows.reduce((a, [, f]) => a + f, 0);

const TITLES: Record<string, string> = {
  hiatus: "Dvě samohlásky vedle sebe",
  prefix: "Dělení za předponou",
  cons_l: "Souhláska + l",
  three: "Tři a více souhlásek",
  other: "Ostatní",
};

function kind(word: string, b: number): string {
  if (VOWELS.has(word[b - 1]) && VOWELS.has(word[b])) return "hiatus";
  if (prefixes.has(word.slice(0, b)) && words.has(word.slice(b))) return "prefix";
  let i = b;
  while (i > 0 && !VOWELS.has(word[i - 1])) i--;
  let j = b;
  while (j < word.length && !VOWELS.has(word[j])) j++;
  const cluster = word.slice(i, j);
  if (cluster.slice(1).includes("l") && !"sšd".includes(cluster[0])) return "cons_l";
  if (cluster.length >= 3) return "three";
  return "other";
}

const groups = new Map<string, [number, string, string, string][]>();
for (const [w, f] of rows) {
  const a = splitsOf(w, ours, LEFT, RIGHT);
  const b = splitsOf(w, sojka, LEFT, RIGHT);
  const diff = [...a].filter((x) => !b.has(x)).concat([...b].filter((x) => !a.has(x)));
  if (diff.length) {
    const kinds = new Set(diff.map((x) => kind(w, x)));
    const k = kinds.has("hiatus") ? "hiatus" : [...kinds].sort()[0];
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k)!.push([f, w, marked(w, a), marked(w, b)]);
  }
}

const out: string[] = [];
for (const k of ["hiatus", "prefix", "cons_l", "three", "other"]) {
  const items = (groups.get(k) ?? []).sort((x, y) => y[0] - x[0]);
  const occ = items.reduce((a, [f]) => a + f, 0);
  out.push(`## ${TITLES[k]}: ${items.length} slov, ${pct(occ, total)} % výskytů`, "");
  for (const [, , a, b] of items.slice(0, 12)) out.push(`- ${a}  vs Sojka  ${b}`);
  out.push("");
}
writeFileSync(join(ROOT, "build", "review.md"), out.join("\n"));
console.log(Object.fromEntries([...groups].map(([k, v]) => [k, v.length])));
