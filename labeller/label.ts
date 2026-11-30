// Hyphenate Czech word forms by the rules of the ÚJČ Internet Language Reference Book.
//
// Rules: https://prirucka.ujc.cas.cz/?id=135 (Dělení slov). Every permissible split
// is marked, in the handbook's own notation: ta-š-ka marks both ta|ška and taš|ka.
//
// Input:  ../data/forms.tsv
// Output: ../build/labels.tsv (word, hyphenated form, frequency, split)
//
// Known gaps, left for the review rounds: compounds, foreign words, the vowel
// hiatus policy, false prefixes beyond the stop list.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { DIPHTHONGS, isVowel, marked } from "../src/common";

const ROOT = join(import.meta.dir, "..");
const FORMS = join(ROOT, "data", "forms.tsv");
const PREFIXES = join(ROOT, "data", "prefixes.txt");
const STOP = join(ROOT, "data", "prefix-stop.txt");
const OUT = join(ROOT, "build", "labels.tsv");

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
    for (const k of clusterSplits(units.slice(a + 1, b))) {
      pos.add(units.slice(0, a + 1 + k).join("").length);
    }
  }
  return [...pos].sort((x, y) => x - y);
}

function loadList(path: string): string[] {
  if (!existsSync(path)) return [];
  return readFileSync(path, "utf8")
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith("#"));
}

/** Remainders rarer than this are not trusted as words (subtitle and OCR noise: šší). */
const MIN_REMAINDER_FREQ = 100;

/** How well `r` stands as the part after a prefix: its frequency as a word form, or 1 when
 * it shares its first four letters with at least three word forms (an inflected or derived
 * stem: kladní next to klad), else 0. */
function remainderScore(r: string, freq: Map<string, number>, stems: Map<string, number>): number {
  if (r.length < 3) return 0;
  const f = freq.get(r) ?? 0;
  if (f >= MIN_REMAINDER_FREQ) return f;
  return r.length >= 4 && (stems.get(r.slice(0, 4)) ?? 0) >= 3 ? 1 : 0;
}

/** Peel syllabic multi-letter prefixes whose remainder is a word or a known stem. */
function splitPrefixes(word: string, prefixes: string[], freq: Map<string, number>, stems: Map<string, number>, stop: Set<string>): string[] {
  const parts: string[] = [];
  let rest = word;
  let peeled = true;
  while (peeled) {
    peeled = false;
    if (!stop.has(rest)) {
      const options = prefixes
        .map((p) => ({ p, score: rest.startsWith(p) ? remainderScore(rest.slice(p.length), freq, stems) : 0 }))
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

/** IJP: a one-letter prefix is not split off, and nothing splits inside the consonants
 * after it (o + pravdu gives oprav-du). Index of the first vowel after it, or 0. */
function oneLetterPrefixEnd(word: string, freq: Map<string, number>, stems: Map<string, number>): number {
  if (word.length > 3 && "ouú".includes(word[0]) && !isVowel(word[1]) && remainderScore(word.slice(1), freq, stems) > 0) {
    let i = 1;
    while (i < word.length && !isVowel(word[i])) i++;
    return i;
  }
  return 0;
}

export function hyphenate(word: string, prefixes: string[], freq: Map<string, number>, stems: Map<string, number>, stop: Set<string>): number[] {
  // A one-letter prefix before a vowel-initial multi-letter prefix wins: o + bočí, not ob + očí.
  if (oneLetterPrefixEnd(word, freq, stems) > 0) {
    const inner = segmentSplits(word);
    const guard = oneLetterPrefixEnd(word, freq, stems);
    const viaPrefix = splitPrefixes(word, prefixes, freq, stems, stop);
    if (viaPrefix.length === 1 || isVowel(viaPrefix[1][0])) {
      return inner.filter((p) => p > guard && p < word.length);
    }
  }
  const parts = splitPrefixes(word, prefixes, freq, stems, stop);
  const pos = new Set<number>();
  let offset = 0;
  parts.forEach((part, i) => {
    let inner = segmentSplits(part);
    // IJP: a lone vowel opening a segment is not split off: oběd, na-opak.
    if (part && isVowel(part[0]) && !DIPHTHONGS.includes(part.slice(0, 2))) inner = inner.filter((p) => p !== 1);
    for (const p of inner) pos.add(offset + p);
    offset += part.length;
    if (i < parts.length - 1) pos.add(offset);
  });
  return [...pos].filter((p) => p > 0 && p < word.length).sort((a, b) => a - b);
}

const rows = readFileSync(FORMS, "utf8").split("\n").filter(Boolean).map((l) => l.split("\t"));
const freq = new Map(rows.map((r) => [r[0], Number(r[1])] as [string, number]));
const prefixes = loadList(PREFIXES).sort((a, b) => b.length - a.length);
const stop = new Set(loadList(STOP));
const stems = new Map<string, number>();
for (const w of freq.keys()) stems.set(w.slice(0, 4), (stems.get(w.slice(0, 4)) ?? 0) + 1);
mkdirSync(join(ROOT, "build"), { recursive: true });
writeFileSync(OUT, rows.map(([w, f, s]) => `${w}\t${marked(w, hyphenate(w, prefixes, freq, stems, stop))}\t${f}\t${s}\n`).join(""));
console.log("labelled", rows.length);
const SAMPLE = ["nejste", "obočí", "zeptal", "vyšší", "podobě", "nadále", "opravdu", "obrana", "ovšem", "nechceš",
  "podraz", "předložit", "použití", "neustále", "například", "základní", "pohled", "prostředí", "nikdy", "zadní",
  "otrok", "oběd", "naopak", "dobře", "řekla", "situace"];
console.log(SAMPLE.map((w) => marked(w, hyphenate(w, prefixes, freq, stems, stop))).join("  "));
