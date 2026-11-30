# hyph-cs: open Czech hyphenation patterns

Liang (TeX-style) hyphenation patterns for Czech:
- trained on word forms from the Czech National Corpus;
- labelled by the rules of the ÚJČ [Internet Language Reference Book](https://prirucka.ujc.cas.cz/?id=135), prefix boundaries included;
- usable in TeX, LibreOffice, browsers, the Rust `hyphenation` crate and the otisk PDF engine.

**Status: draft v0, not reviewed.** The labels have not yet been checked by a Czech typesetter.

## Layout

| path | what |
|---|---|
| `data/SOURCES.md` | where the word forms come from, licence and checksum |
| `data/prep.py` | ČNK list → `data/forms.tsv` (lowercase forms, frequency, train/test split) |
| `data/prefixes.txt`, `data/prefix-stop.txt` | prefixes split off per IJP, and words that only look prefixed |
| `labeller/label.py` | the IJP rule hyphenator → `build/labels.tsv` |
| `train/train.py` | patgen-style Liang pattern generator → `dist/hyph-cs.pat.txt` |
| `eval/evaluate.py` | held-out scores and forbidden-split rates, against Sojka's MIT set |

Rebuild: `prep.py`, then `label.py`, then `train.py`, then `evaluate.py`. They are plain Python 3, take no
arguments and run in under two minutes.

`data/forms.tsv` is committed, so labelling and training work from a clone. Two steps need files that are
not in this repository:
- **`prep.py`** reads the ČNK archive from `../../cnk/` (see `data/SOURCES.md` for the URL and checksum).
- **`evaluate.py`** compares against files from the parent folder: Sojka's MIT `csskhyphen.pat`
  (github.com/ondrejsojka/cshyphen), tex-hyphen's `hyph-cs.tex` as a reference, and a frequency list.

Making these downloads part of the scripts is on the list.

## Licences

- **Code** (`*.py`): MIT OR Apache-2.0, at your option. See `LICENSE-MIT` and `LICENSE-APACHE`.
- **Word data, labels and generated patterns:** CC BY 4.0, because they derive from the ČNK frequency lists.
  The licence is in `LICENSE-DATA`; the attribution is in `NOTICE`.
