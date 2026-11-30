// Shared pieces: Czech letter classes and Liang pattern matching.
import { readFileSync } from "node:fs";

export const VOWELS = new Set("aáeéěiíoóuúůyý");
export const DIPHTHONGS = ["ou", "au", "eu"];
export const HY = "-";
export const DOT = ".";

export function isVowel(u: string): boolean {
  return DIPHTHONGS.includes(u) || VOWELS.has(u);
}

/** A TeX pattern like `.a4da` as its letters and the values between them. */
export function parsePattern(p: string): [string, number[]] {
  const letters: string[] = [];
  const values: number[] = [0];
  for (const ch of p) {
    if (ch >= "0" && ch <= "9") {
      values[values.length - 1] = Number(ch);
    } else {
      letters.push(ch);
      values.push(0);
    }
  }
  return [letters.join(""), values];
}

export type Patterns = Map<string, number[]>;

/** One pattern per line; `%` lines are comments. */
export function loadPlain(path: string): Patterns {
  const pats: Patterns = new Map();
  for (const raw of readFileSync(path, "utf8").split("\n")) {
    const line = raw.trim();
    if (line && !line.startsWith("%")) {
      const [k, v] = parsePattern(line);
      pats.set(k, v);
    }
  }
  return pats;
}

/** The `\patterns{…}` block of a hyph-utf8 `.tex` file. */
export function loadTex(path: string): Patterns {
  const pats: Patterns = new Map();
  let inPatterns = false;
  for (const raw of readFileSync(path, "utf8").split("\n")) {
    const line = raw.split("%")[0].trim();
    if (line.startsWith("\\patterns")) {
      inPatterns = true;
    } else if (line.startsWith("\\") || line === "}") {
      inPatterns = false;
    } else if (inPatterns) {
      for (const tok of line.split(/\s+/).filter(Boolean)) {
        const [k, v] = parsePattern(tok);
        pats.set(k, v);
      }
    }
  }
  return pats;
}

/** Liang values for `.word.`; vals[p] sits before d[p]. */
export function values(d: string, pats: Patterns, maxlen: number): number[] {
  const vals = new Array(d.length + 1).fill(0);
  for (let i = 0; i < d.length; i++) {
    const end = Math.min(d.length, i + maxlen);
    for (let j = i + 1; j <= end; j++) {
      const v = pats.get(d.slice(i, j));
      if (v) {
        for (let k = 0; k < v.length; k++) {
          if (v[k] > vals[i + k]) vals[i + k] = v[k];
        }
      }
    }
  }
  return vals;
}

/** Split offsets in `word` (a split before word[b]) within the minima. */
export function splitsOf(word: string, pats: Patterns, left: number, right: number): Set<number> {
  const vals = values(DOT + word + DOT, pats, 10);
  const out = new Set<number>();
  for (let b = left; b <= word.length - right; b++) {
    if (vals[b + 1] % 2 === 1) out.add(b);
  }
  return out;
}

export function marked(word: string, pos: Iterable<number>): string {
  const parts: string[] = [];
  let last = 0;
  for (const p of [...pos].sort((a, b) => a - b)) {
    parts.push(word.slice(last, p));
    last = p;
  }
  parts.push(word.slice(last));
  return parts.join(HY);
}

/** Split positions from a hyphenated form like `do-b-ře`. */
export function positionsOf(markedForm: string): Set<number> {
  const out = new Set<number>();
  let i = 0;
  for (const ch of markedForm) {
    if (ch === HY) out.add(i);
    else i++;
  }
  return out;
}

export function pct(part: number, whole: number): number {
  return whole ? Math.round((part * 10000) / whole) / 100 : 0;
}

export function byCodePoint(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}
