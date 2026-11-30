// Generate Liang hyphenation patterns from the labelled word list, the way patgen does.
//
// Input:  ../build/labels.tsv (train split only)
// Output: ../dist/hyph-cs.pat.txt, one pattern per line, digits as in TeX patterns.
//
// Levels alternate: odd levels add patterns that allow a split, even levels add
// patterns that inhibit one. For each level and pattern length, candidates are
// counted at the positions the current patterns get wrong (good) and at the
// positions they would spoil (bad), and kept when good*gw - bad*bw >= threshold.
// Parameters start from Sojka and Sojka's "correct optimized" set, TUGboat 42:2.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { byCodePoint, DOT, type Patterns, positionsOf, values } from "../src/common";

const ROOT = join(import.meta.dir, "..");
const LABELS = join(ROOT, "build", "labels.tsv");
const OUT = join(ROOT, "dist", "hyph-cs.pat.txt");
const LEFT_MIN = 2;
const RIGHT_MIN = 2;

// level: shortest pattern, longest pattern, good weight, bad weight, threshold
const LEVELS: [number, number, number, number, number][] = [
  [1, 3, 1, 5, 1],
  [1, 3, 1, 5, 1],
  [2, 6, 1, 3, 1],
  [2, 7, 1, 3, 1],
];

type Sample = { d: string; hy: Set<number> };

const data: Sample[] = [];
for (const line of readFileSync(LABELS, "utf8").split("\n")) {
  if (!line) continue;
  const [word, form, , split] = line.split("\t");
  if (split === "train") {
    // positions in d = "." + word + ".": a split before word[i] is position i + 1
    const hy = new Set([...positionsOf(form)].map((i) => i + 1));
    data.push({ d: DOT + word + DOT, hy });
  }
}

const pats: Patterns = new Map();
let maxlen = 1;
LEVELS.forEach(([lo, hi, gw, bw, th], li) => {
  const level = li + 1;
  const odd = level % 2 === 1;
  for (let plen = lo; plen <= hi; plen++) {
    const good = new Map<string, number>();
    const badPositions: [string, number][] = [];
    for (const { d, hy } of data) {
      const vals = values(d, pats, maxlen);
      const n = d.length - 2;
      for (let p = LEFT_MIN + 1; p < n - RIGHT_MIN + 2; p++) {
        const curOdd = vals[p] % 2 === 1;
        const isH = hy.has(p);
        const isGood = odd ? isH && !curOdd : !isH && curOdd;
        const isBad = odd ? !isH && !curOdd : isH && curOdd;
        if (isGood) {
          for (let t = 0; t <= plen; t++) {
            const s = p - t;
            if (s >= 0 && s + plen <= d.length) {
              const key = `${d.slice(s, s + plen)}\u0000${t}`;
              good.set(key, (good.get(key) ?? 0) + 1);
            }
          }
        } else if (isBad) {
          badPositions.push([d, p]);
        }
      }
    }
    const bad = new Map<string, number>();
    for (const [d, p] of badPositions) {
      for (let t = 0; t <= plen; t++) {
        const s = p - t;
        if (s >= 0 && s + plen <= d.length) {
          const key = `${d.slice(s, s + plen)}\u0000${t}`;
          if (good.has(key)) bad.set(key, (bad.get(key) ?? 0) + 1);
        }
      }
    }
    let chosen = 0;
    for (const [key, g] of good) {
      if (g * gw - (bad.get(key) ?? 0) * bw >= th) {
        const [s, ts] = key.split("\u0000");
        const t = Number(ts);
        if (!pats.has(s)) pats.set(s, new Array(s.length + 1).fill(0));
        const v = pats.get(s)!;
        if (v[t] < level) {
          v[t] = level;
          chosen++;
        }
      }
    }
    maxlen = Math.max(maxlen, plen);
    console.log("level", level, "length", plen, "candidates", good.size, "chosen", chosen, "patterns", pats.size);
  }
});

mkdirSync(join(ROOT, "dist"), { recursive: true });
const lines = [...pats.keys()].sort(byCodePoint).map((s) => {
  const v = pats.get(s)!;
  let txt = "";
  for (let k = 0; k < s.length; k++) txt += (v[k] ? String(v[k]) : "") + s[k];
  return txt + (v[s.length] ? String(v[s.length]) : "");
});
// The file must carry its attribution wherever it is copied (CC BY 4.0). `%` lines are
// comments for TeX and for every loader here.
const HEADER = [
  "% hyph-cs: Czech hyphenation patterns, https://github.com/contember/hyph-cs",
  "% Generated from word forms of the Czech National Corpus, labelled by the rules of the",
  "% ÚJČ Internet Language Reference Book. Licence: CC BY 4.0,",
  "% https://creativecommons.org/licenses/by/4.0/",
  "% Contains data from: Český národní korpus: Srovnávací frekvenční seznamy.",
  "% Ústav Českého národního korpusu FF UK, Praha 2016. http://www.korpus.cz",
];
writeFileSync(OUT, HEADER.join("\n") + "\n" + lines.join("\n") + "\n");
console.log("wrote", lines.length, "patterns");
