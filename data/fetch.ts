// Download the inputs that are not committed, pinned by URL and sha256, into build/reference/.
//
// - the ČNK SYN2015 word-form list (CC BY 4.0): the training source, read by prep.ts
// - Sojka's csskhyphen.pat (MIT): comparison baseline in eval
// - tex-hyphen hyph-cs.tex (GPL-2.0+): evaluation reference only, never a label source
// - hermitdave cs_50k (OpenSubtitles 2018 frequencies): an independent evaluation list
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const DIR = join(import.meta.dir, "..", "build", "reference");

const FILES: { name: string; url: string; sha256: string }[] = [
  {
    name: "syn2015_word_utf8.zip",
    url: "https://wiki.korpus.cz/lib/exe/fetch.php/seznamy:syn2015_word_utf8.zip",
    sha256: "e785d24bdbcc11ff18875a650fb3c323ab67c071acd339efc29da39e42cb8411",
  },
  {
    name: "csskhyphen.pat",
    url: "https://raw.githubusercontent.com/ondrejsojka/cshyphen/b61ec9a7e0144169533f007e7f76dfd5006e55a2/csskhyphen.pat",
    sha256: "01cf88dfbb287bb591dcf5583a635e1223f98286e9ee631636c2601173af54da",
  },
  {
    name: "hyph-cs.tex",
    url: "https://raw.githubusercontent.com/hyphenation/tex-hyphen/5684c0f51c0b81133db2efbe60a408b4155a3ff5/hyph-utf8/tex/generic/hyph-utf8/patterns/tex/hyph-cs.tex",
    sha256: "37b16173109c9c1a34d04c87eeb4ea8206d55e636c380dbcd72e912b4ca5033a",
  },
  {
    name: "cs_50k.txt",
    url: "https://raw.githubusercontent.com/hermitdave/FrequencyWords/525f9b560de45753a5ea01069454e72e9aa541c6/content/2018/cs/cs_50k.txt",
    sha256: "1fb0576ef07cf5a543789d394cde1168573fc9e7adf427fd143249fd5547458d",
  },
];

const sha = (b: Uint8Array) => createHash("sha256").update(b).digest("hex");

mkdirSync(DIR, { recursive: true });
for (const f of FILES) {
  const path = join(DIR, f.name);
  if (existsSync(path) && sha(readFileSync(path)) === f.sha256) {
    console.log("ok      ", f.name);
  } else {
    const res = await fetch(f.url);
    if (!res.ok) throw new Error(`${f.url}: HTTP ${res.status}`);
    const body = new Uint8Array(await res.arrayBuffer());
    const got = sha(body);
    if (got !== f.sha256) throw new Error(`${f.name}: sha256 ${got}, expected ${f.sha256}`);
    writeFileSync(path, body);
    console.log("fetched ", f.name);
  }
}
const unzip = Bun.spawnSync(["unzip", "-o", "-q", join(DIR, "syn2015_word_utf8.zip"), "-d", DIR]);
if (unzip.exitCode !== 0) throw new Error("unzip failed: " + unzip.stderr.toString());
console.log("unpacked syn2015_word_utf8.tsv");
