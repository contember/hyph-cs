// The hyphenation rules of the ÚJČ Internet Language Reference Book, as code.
//
// Rules: https://prirucka.ujc.cas.cz/?id=135 (Dělení slov). Every permissible split is
// returned, in the handbook's own notation: ta-š-ka marks both ta|ška and taš|ka. The
// minima a typesetter applies (otisk: 2 before, 3 after) are not applied here.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { DIPHTHONGS, isVowel } from "./common";

const DATA = join(import.meta.dir, "..", "data");

/** Units: ch, diphthongs, single letters. */
function phonemes(seg: string): string[] {
  const out: string[] = [];
  let i = 0;
  while (i < seg.length) {
    const two = seg.slice(i, i + 2);
    if (two === "ch" || DIPHTHONGS.includes(two)) {
      out.push(two);
      i += 2;
    } else {
      out.push(seg[i]);
      i += 1;
    }
  }
  return out;
}

/** Syllable nuclei: vowels, and r or l after a consonant and before a consonant or the end. */
function nuclei(units: string[]): number[] {
  const idx: number[] = [];
  units.forEach((u, i) => {
    if (isVowel(u)) {
      idx.push(i);
    } else if ("rl".includes(u) && i > 0 && !isVowel(units[i - 1])) {
      if (i + 1 >= units.length || !isVowel(units[i + 1])) idx.push(i);
    }
  });
  return idx;
}

const SUFFIX_ONSETS = ["stv", "sk", "šť", "ck", "čt"];

/** Allowed split offsets in a consonant run between two nuclei; 0 is before the run. */
function clusterSplits(run: string[]): number[] {
  const n = run.length;
  if (n <= 1) return [0];
  const [c1, c2] = run;
  if (n === 2) {
    // A doubled consonant splits only between its halves: vyš-ší, pod-dů-stoj-ník.
    if (c1 === c2) return [1];
    const allowed = [1];
    if ("sš".includes(c1)) allowed.push(0);
    else if ("rř".includes(c2)) allowed.push(0);
    else if (c2 === "l" && c1 === "d") allowed.push(0);
    return allowed.sort((a, b) => a - b);
  }
  // three or more: respect a morpheme boundary when one is recognisable
  for (let k = 1; k < n; k++) {
    const right = run.slice(k).join("");
    if (SUFFIX_ONSETS.some((s) => right.startsWith(s))) return [k];
  }
  if (run[n - 1] === "n") return [n - 1];
  const allowed: number[] = [];
  for (let k = 1; k < n; k++) allowed.push(k);
  if ("sš".includes(c1)) allowed.unshift(0);
  return allowed;
}

/** Split offsets, in characters, inside one segment with no prefix boundary. */
function segmentSplits(seg: string): number[] {
  const units = phonemes(seg);
  const nuc = nuclei(units);
  const pos = new Set<number>();
  for (let i = 0; i + 1 < nuc.length; i++) {
    const [a, b] = [nuc[i], nuc[i + 1]];
    // Two vowels side by side are not split (review round 1, hyph-cs#2): si-tua-ce, teo-rie,
    // mi-lio-nů. A prefix boundary between them still splits, in plainSplits: na-opak.
    if (b === a + 1) continue;
    for (const k of clusterSplits(units.slice(a + 1, b))) {
      pos.add(units.slice(0, a + 1 + k).join("").length);
    }
  }
  let out = [...pos].sort((x, y) => x - y);
  const opensWithVowel = units.length > 0 && isVowel(units[0]) && !DIPHTHONGS.includes(units[0]);
  if (opensWithVowel) {
    // A lone vowel opening a segment is not split off: Af-ri-ka, na-opak.
    out = out.filter((p) => p !== 1);
    // Two-syllable words whose first syllable is that lone vowel are not divided at all:
    // oběd, Ivan, éter, Ústí. The first syllable is the lone vowel when one consonant
    // follows, or a cluster that opens a syllable whole (s or š first: Ú-stí, o-strov).
    // A consonant before r or ř splits off with the vowel instead: ob-ří, ot-rok, Od-ra.
    if (nuc.length === 2 && nuc[0] === 0) {
      const run = units.slice(1, nuc[1]);
      const loneFirst = run.length <= 1 || "sš".includes(run[0]);
      if (loneFirst) out = [];
    }
  }
  return out;
}

function loadList(path: string): string[] {
  if (!existsSync(path)) return [];
  return readFileSync(path, "utf8")
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith("#"));
}

export type Context = {
  freq: Map<string, number>;
  stems: Map<string, number>;
  prefixes: string[];
  /** Exact words that only look prefixed. */
  stop: Set<string>;
  /** Word starts (lines ending in `*` in prefix-stop.txt) that only look prefixed: rozum*. */
  stopStarts: string[];
  oneLetter: string[];
};

function isStopped(rest: string, ctx: Context): boolean {
  return ctx.stop.has(rest) || ctx.stopStarts.some((s) => rest.startsWith(s));
}

/** Context from the word list: frequencies, stems, and the curated lists in data/. */
export function makeContext(freq: Map<string, number>): Context {
  const stems = new Map<string, number>();
  for (const w of freq.keys()) stems.set(w.slice(0, 4), (stems.get(w.slice(0, 4)) ?? 0) + 1);
  const stopLines = loadList(join(DATA, "prefix-stop.txt"));
  return {
    freq,
    stems,
    prefixes: loadList(join(DATA, "prefixes.txt")).sort((a, b) => b.length - a.length),
    stop: new Set(stopLines.filter((l) => !l.endsWith("*"))),
    stopStarts: stopLines.filter((l) => l.endsWith("*")).map((l) => l.slice(0, -1)),
    oneLetter: loadList(join(DATA, "one-letter-prefix.txt")),
  };
}

/** Remainders rarer than this are not trusted as words (subtitle and OCR noise: šší). */
const MIN_REMAINDER_FREQ = 100;
/** A remainder that starts with a vowel must be a word this frequent, at least four letters:
 * po-užití, but not pod-obná, nad-ace, ob-avu. */
const MIN_VOWEL_REMAINDER_FREQ = 1000;

/** How well `r` stands as the part after a prefix: its frequency as a word form, or 1 for a
 * stem shared by at least three word forms (kladní next to klad, kladný), else 0. */
function remainderScore(r: string, ctx: Context): number {
  if (r.length < 3) return 0;
  const f = ctx.freq.get(r) ?? 0;
  if (isVowel(r[0])) return r.length >= 4 && f >= MIN_VOWEL_REMAINDER_FREQ ? f : 0;
  if (f >= MIN_REMAINDER_FREQ) return f;
  return r.length >= 4 && (ctx.stems.get(r.slice(0, 4)) ?? 0) >= 3 ? 1 : 0;
}

/** Peel syllabic multi-letter prefixes whose remainder is a word or a known stem. */
function splitPrefixes(word: string, ctx: Context): string[] {
  const parts: string[] = [];
  let rest = word;
  let peeled = true;
  while (peeled) {
    peeled = false;
    if (!isStopped(rest, ctx)) {
      const options = ctx.prefixes
        .map((p) => ({ p, score: rest.startsWith(p) ? remainderScore(rest.slice(p.length), ctx) : 0 }))
        .filter((o) => o.score > 0);
      // Prefer a remainder that starts with a consonant (po + době, not pod + obě), then the
      // more frequent remainder (ne + jste, not nej + ste), then the longer prefix.
      const cons = options.filter((o) => !isVowel(rest[o.p.length]));
      const pool = (cons.length ? cons : options).sort((a, b) => b.score - a.score || b.p.length - a.p.length);
      const pick = pool[0]?.p;
      if (pick !== undefined) {
        parts.push(pick);
        rest = rest.slice(pick.length);
        peeled = true;
      }
    }
  }
  parts.push(rest);
  return parts;
}

/** Splits of a word with no one-letter prefix. */
function plainSplits(word: string, ctx: Context): number[] {
  const parts = splitPrefixes(word, ctx);
  const pos = new Set<number>();
  let offset = 0;
  parts.forEach((part, i) => {
    for (const p of segmentSplits(part)) pos.add(offset + p);
    offset += part.length;
    if (i < parts.length - 1) pos.add(offset);
  });
  return [...pos].filter((p) => p > 0 && p < word.length).sort((a, b) => a - b);
}

/** Every permissible split in `word`, as offsets before word[i]. */
export function hyphenate(word: string, ctx: Context): number[] {
  // IJP: a one-letter syllabic prefix is not split off, and nothing splits inside the
  // consonants after it (úspěch, uspět, obra-na, oprav-du). Which words carry one is a
  // curated list (data/one-letter-prefix.txt): guessing it from the word list split
  // ústecký and ostatní wrongly. Multi-letter prefixes after it still count: upro-střed.
  const one = ctx.oneLetter.some((s) => word.startsWith(s)) && !isVowel(word[1]);
  if (one) {
    let firstVowel = 1;
    while (firstVowel < word.length && !isVowel(word[firstVowel])) firstVowel++;
    return plainSplits(word.slice(1), ctx)
      .map((p) => p + 1)
      .filter((p) => p > firstVowel);
  }
  return plainSplits(word, ctx);
}
