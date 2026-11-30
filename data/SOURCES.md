# Data sources

## ČNK comparative frequency lists, SYN2015 word forms

- Page: https://wiki.korpus.cz/doku.php/seznamy:srovnavaci_seznamy
- File: `https://wiki.korpus.cz/lib/exe/fetch.php/seznamy:syn2015_word_utf8.zip`
  - sha256 `e785d24bdbcc11ff18875a650fb3c323ab67c071acd339efc29da39e42cb8411`
  - contains `syn2015_word_utf8.tsv`, dated 2016-09-14, 334,833 lines
- Content: word forms with frequency ≥ 10, at least one letter and no digits, from the SYN v4 subcorpus
  matching SYN2015. Frequencies are normalised to 100 M words.
- Licence: CC BY 4.0 International. The page states "Toto dílo podléhá licenci Creative Commons CC BY 4.0
  International" directly under the download table. The archive itself has no licence file.
- Attribution, as the page asks: Český národní korpus: Srovnávací frekvenční seznamy. Ústav Českého národního
  korpusu FF UK, Praha 2016. Dostupné z WWW: http://www.korpus.cz
- Licence checked 2026-11-30.

## Not used, and why

| source | licence | reason |
|---|---|---|
| csTenTen word lists (Sketch Engine), as in cshyphen | CC BY-NC-SA 3.0 | non-commercial |
| MorfFlex CZ 2.0 / 2.1 (ÚFAL) | CC BY-NC-SA 4.0 | non-commercial |
| LibreOffice cs_CZ Hunspell and hyphenation | GPL | copyleft |
| tex-hyphen hyph-cs.tex (Ševeček) | GPL-2.0+ | copyleft; used only as an evaluation reference, never as a label source |

## Evaluation-only inputs (downloaded by `fetch.ts`, never redistributed, never label sources)

| file | source, pinned | licence |
|---|---|---|
| `csskhyphen.pat` | ondrejsojka/cshyphen @ b61ec9a7 | MIT |
| `hyph-cs.tex` | hyphenation/tex-hyphen @ 5684c0f5 | GPL-2.0+ |
| `cs_50k.txt` | hermitdave/FrequencyWords @ 525f9b56, OpenSubtitles 2018 | CC BY-SA 4.0 (content) |
