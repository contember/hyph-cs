// The labeller against the handbook's own examples and the words earlier review rounds fixed.
// Expected forms mark every permissible split, as the handbook does; no minima are applied.
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { marked } from "../src/common";
import { hyphenate, makeContext } from "../src/rules";

const rows = readFileSync(join(import.meta.dir, "..", "data", "forms.tsv"), "utf8")
  .split("\n")
  .filter(Boolean)
  .map((l) => l.split("\t"));
const ctx = makeContext(new Map(rows.map((r) => [r[0], Number(r[1])] as [string, number])));
const h = (w: string) => marked(w, hyphenate(w, ctx));

function cases(list: [string, string][]) {
  for (const [word, want] of list) {
    test(want, () => expect(h(word)).toBe(want));
  }
}

describe("handbook examples, prirucka.ujc.cas.cz/?id=135", () => {
  cases([
    ["podraz", "pod-raz"],
    ["úspěch", "úspěch"],
    ["uspět", "uspět"],
    ["obrana", "obra-na"],
    ["ochránce", "ochrán-ce"],
    ["účtovat", "úč-to-vat"],
    ["zúrodnit", "zú-rod-nit"],
    ["oběd", "oběd"],
    ["ivan", "ivan"],
    ["éter", "éter"],
    ["ústí", "ústí"],
    ["afrika", "af-ri-ka"],
    ["astronaut", "as-t-ro-naut"],
    ["ústecký", "ús-tec-ký"],
    ["otrok", "ot-rok"],
    ["obří", "ob-ří"],
    ["odra", "od-ra"],
    ["taška", "ta-š-ka"],
    ["láska", "lá-s-ka"],
    ["sestra", "se-s-t-ra"],
    ["doktor", "dok-tor"],
    ["chodba", "chod-ba"],
    ["cihla", "cih-la"],
    ["berla", "ber-la"],
    ["zebra", "ze-b-ra"],
    ["šťastný", "šťast-ný"],
    ["vlastnit", "vlast-nit"],
    ["centrum", "cen-t-rum"],
    ["moskva", "mo-s-k-va"],
    ["mužstvo", "muž-stvo"],
  ]);
});

describe("prefixes", () => {
  cases([
    ["nechceš", "ne-chceš"],
    ["nejste", "ne-jste"],
    ["předložit", "před-lo-žit"],
    ["například", "na-pří-klad"],
    ["základní", "zá-klad-ní"],
    ["pohled", "po-hled"],
    ["prostředí", "pro-stře-dí"],
    ["nikdy", "ni-kdy"],
    ["zeptal", "ze-ptal"],
    ["podobě", "po-do-bě"],
    ["nadále", "na-dá-le"],
    ["naopak", "na-opak"],
    ["zadní", "zad-ní"],
    ["odebere", "ode-be-re"],
    ["použití", "po-uži-tí"],
  ]);
  // Known gap: the remainder "ustále" never occurs on its own in the ČNK list, so nothing
  // tells the rules that neustále is ne + ustále; it comes out neu-s-tá-le.
  test.todo("ne-us-tá-le");
});

describe("review round 1 of the TypeScript port", () => {
  cases([
    ["podobná", "po-dob-ná"],
    ["nadace", "na-da-ce"],
    ["obavu", "oba-vu"],
    ["uprostřed", "upro-střed"],
    ["opravdu", "oprav-du"],
    ["ovšem", "ovšem"],
    ["vyšší", "vyš-ší"],
    ["ostatní", "os-tat-ní"],
    ["ostrava", "os-t-ra-va"],
    ["ústava", "ús-ta-va"],
    ["ostrov", "ostrov"],
  ]);
});

describe("review round 2 of the TypeScript port", () => {
  cases([
    // rozum: a prefix no longer felt (IJP 2.1f), one reading for the whole family
    ["rozum", "ro-zum"],
    ["rozumí", "ro-zu-mí"],
    ["rozumět", "ro-zu-mět"],
    ["rozumím", "ro-zu-mím"],
    ["rozuměl", "ro-zu-měl"],
    // obal = o + bal, not ob + alena
    ["obalena", "oba-le-na"],
  ]);
  // Known gaps, handbook 2.1f: prefixes no longer felt may split either way, and each of
  // these misses one of the two splits (we give prob-lém, dip-lom, nad-še-ný). Rules review
  // round 1 (hyph-cs#2) chose not to add them as exceptions.
  test.todo("pro-b-lém");
  test.todo("di-p-lom");
  test.todo("na-d-še-ný");
});

describe("rules review round 1, hyph-cs#2", () => {
  cases([
    // 0: two vowels side by side are not split, a prefix boundary still is
    ["situace", "si-tua-ce"],
    ["milionů", "mi-lio-nů"],
    ["sociální", "so-ciál-ní"],
    ["teorie", "teo-rie"],
    ["materiálu", "ma-te-riá-lu"],
    ["naopak", "na-opak"],
    // 1: after a syllabic prefix, before ch and j
    ["nechtěl", "ne-chtěl"],
    ["nejsou", "ne-jsou"],
    // 2: consonant + l follows the handbook, only before l
    ["řekla", "řek-la"],
    ["mohla", "moh-la"],
  ]);
});
