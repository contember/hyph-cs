// Measure the generated patterns against the held-out labels and the IJP cluster rules.
//
// Sets compared: ours (dist/hyph-cs.pat.txt), Sojka (MIT, csskhyphen.pat) and, as a
// reference only, the GPL tex-hyphen hyph-cs.tex. Splits use otisk's minima, left 2, right 3.
//
// 1. Held-out: the "test" tenth of the ČNK list, scored against the IJP labels:
//    good = label splits found, bad = splits not in the label, missed = label splits not found.
// 2. Flagged splits on cs_50k: splits right after a vowel before a consonant cluster that
//    the IJP cluster rules alone disallow, weighted by occurrences. The check does not know
//    prefixes, so it also flags correct prefix splits like ne-chci.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { loadPlain, loadTex, marked, type Patterns, pct, positionsOf, splitsOf, VOWELS } from "../src/common";

const ROOT = join(import.meta.dir, "..");
const REF = join(ROOT, "build", "reference");
const LEFT = 2;
const RIGHT = 3;

function runOf(word: string, b: number): string[] {
  const run: string[] = [];
  let i = b;
  while (i < word.length && !VOWELS.has(word[i])) {
    if (word[i] === "c" && word[i + 1] === "h") {
      run.push("ch");
      i += 2;
    } else {
      run.push(word[i]);
      i += 1;
    }
  }
  return run;
}

function flagged(word: string, b: number): boolean {
  if (!VOWELS.has(word[b - 1])) return false;
  const run = runOf(word, b);
  if (run.length < 2) return false;
  const [c1, c2] = run;
  if ("sš".includes(c1) || "rř".includes(c2)) return false;
  if (c2 === "l") return c1 !== "d";
  return true;
}

function heldOut(pats: Patterns, labels: [string, Set<number>][]): [number, number, number] {
  let good = 0;
  let bad = 0;
  let missed = 0;
  let total = 0;
  for (const [word, hy] of labels) {
    const want = new Set([...hy].filter((b) => b >= LEFT && b <= word.length - RIGHT));
    const got = splitsOf(word, pats, LEFT, RIGHT);
    for (const b of got) (want.has(b) ? good++ : bad++);
    for (const b of want) if (!got.has(b)) missed++;
    total += want.size;
  }
  return [pct(good, total), pct(bad, total), pct(missed, total)];
}

const labels: [string, Set<number>][] = readFileSync(join(ROOT, "build", "labels.tsv"), "utf8")
  .split("\n")
  .filter(Boolean)
  .map((l) => l.split("\t"))
  .filter((c) => c[3] === "test")
  .map((c) => [c[0], positionsOf(c[1])]);

const seen = new Set<string>();
const words: [string, number][] = [];
for (const line of readFileSync(join(REF, "cs_50k.txt"), "utf8").split("\n")) {
  const parts = line.trim().split(/\s+/);
  const w = (parts[0] ?? "").toLowerCase();
  if (parts.length === 2 && /^\p{L}+$/u.test(w) && !seen.has(w)) {
    seen.add(w);
    words.push([w, Number(parts[1])]);
  }
}
const occ = words.reduce((a, [, f]) => a + f, 0);

const sets: [string, Patterns][] = [
  ["ours", loadPlain(join(ROOT, "dist", "hyph-cs.pat.txt"))],
  ["sojka", loadPlain(join(REF, "csskhyphen.pat"))],
  ["old-gpl-reference", loadTex(join(REF, "hyph-cs.tex"))],
];

console.log(`held-out words: ${labels.length}, cs_50k words: ${words.length}`);
console.log("columns: name; held-out percent good, bad, missed; cs_50k flagged words, percent of occurrences, total splits");
for (const [name, pats] of sets) {
  const [g, b, m] = heldOut(pats, labels);
  let fw = 0;
  let fo = 0;
  let ns = 0;
  for (const [w, f] of words) {
    const got = splitsOf(w, pats, LEFT, RIGHT);
    ns += got.size;
    if ([...got].some((x) => flagged(w, x))) {
      fw++;
      fo += f;
    }
  }
  console.log(" ", name.padEnd(18), String(g).padStart(6), String(b).padStart(6), String(m).padStart(6), "     ", fw, pct(fo, occ), ns);
}

console.log("sample words: ours, sojka, old reference");
for (const w of ["dobře", "řekla", "mohla", "pozdě", "nechceš", "nechtěl", "situace", "jablko", "předložit",
  "přesně", "taška", "problém", "myslím", "podraz", "rozhodla", "šťastný", "dokumentace",
  "nezlepšila", "československo", "podle", "vezmu", "například", "pohled", "opravdu", "podobě"]) {
  console.log("  ", sets.map(([, p]) => marked(w, splitsOf(w, p, LEFT, RIGHT)).padEnd(20)).join(" "));
}
