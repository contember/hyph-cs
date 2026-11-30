# hyph-cs: open Czech hyphenation patterns

Liang (TeX-style) hyphenation patterns for Czech:
- trained on word forms from the Czech National Corpus;
- labelled by the rules of the ÚJČ [Internet Language Reference Book](https://prirucka.ujc.cas.cz/?id=135), prefix boundaries included;
- usable in TeX, LibreOffice, browsers, the Rust `hyphenation` crate and the otisk PDF engine.

**Status: draft, under review.** The splits are being checked against the handbook word by word class; see
the open review issue. Do not rely on `dist/` until a release is tagged.

## Build

Needs [bun](https://bun.sh). No other dependencies.

```sh
bun run build      # fetch → prep → label → train → eval, about half a minute after the download
```

| step | script | output |
|---|---|---|
| fetch | `data/fetch.ts` | pinned inputs in `build/reference/`, each checked by sha256 |
| prep | `data/prep.ts` | `data/forms.tsv`: lowercase forms, frequency, train/test split |
| label | `labeller/label.ts` | `build/labels.tsv`: every form hyphenated by the IJP rules |
| train | `train/train.ts` | `dist/hyph-cs.pat.txt`: patgen-style Liang generator |
| eval | `eval/evaluate.ts` | held-out scores and comparison with Sojka's MIT set |
| review | `eval/review.ts` | `build/review.md`: differences from Sojka grouped by rule |

The rules live in `labeller/label.ts`, `data/prefixes.txt` and `data/prefix-stop.txt`.

## Licences

- **Code** (`*.ts`): MIT OR Apache-2.0, at your option. See `LICENSE-MIT` and `LICENSE-APACHE`.
- **Word data, labels and generated patterns:** CC BY 4.0, because they derive from the ČNK frequency lists.
  The licence is in `LICENSE-DATA`; the attribution is in `NOTICE`.
- `fetch.ts` also downloads two comparison sets, used only in `eval/` and never as label sources:
  Sojka's MIT patterns and tex-hyphen's GPL `hyph-cs.tex`.
