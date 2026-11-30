// Turn the ČNK SYN2015 word-form list into the package's word list.
//
// Input:  ../build/reference/syn2015_word_utf8.tsv (rank, form, frequency, …), CC BY 4.0,
//         downloaded by fetch.ts
// Output: forms.tsv: lowercase form, summed frequency, split; Czech letters only.
// The split is "test" for 1 in 10 words, chosen by a hash of the word, so the
// held-out set is stable across runs.
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { byCodePoint } from "../src/common";

const SRC = join(import.meta.dir, "..", "build", "reference", "syn2015_word_utf8.tsv");
const OUT = join(import.meta.dir, "forms.tsv");
const LETTERS = new Set("aábcčdďeéěfghiíjklmnňoópqrřsštťuúůvwxyýzž");

export function splitOf(word: string): string {
  const h = createHash("sha1").update(word, "utf8").digest();
  return h[0] % 10 === 0 ? "test" : "train";
}

const freq = new Map<string, number>();
for (const line of readFileSync(SRC, "utf8").split("\n")) {
  const cols = line.split("\t");
  if (cols.length >= 3) {
    const w = cols[1].toLowerCase();
    if ([...w].length >= 2 && [...w].every((c) => LETTERS.has(c))) {
      freq.set(w, (freq.get(w) ?? 0) + Number(cols[2]));
    }
  }
}
const rows = [...freq.entries()].sort((a, b) => b[1] - a[1] || byCodePoint(a[0], b[0]));
writeFileSync(OUT, rows.map(([w, f]) => `${w}\t${f}\t${splitOf(w)}\n`).join(""));
console.log("forms", rows.length, "test", rows.filter(([w]) => splitOf(w) === "test").length);
