# hyph-cs: open Czech hyphenation patterns

Liang (TeX-style) hyphenation patterns for Czech:
- trained on word forms from the Czech National Corpus;
- labelled by the rules of the ÚJČ [Internet Language Reference Book](https://prirucka.ujc.cas.cz/?id=135), prefix boundaries included;
- usable in TeX, LibreOffice, browsers, the Rust `hyphenation` crate and the otisk PDF engine.

**Status: draft, under review.** The splits are being checked against the handbook word by word class; see
the open review issue. Do not rely on `dist/` until a release is tagged.

## Build

Needs [bun](https://bun.sh) and `unzip` (for the ČNK archive).

```sh
bun install        # TypeScript and bun types, for the typecheck only
bun run build      # fetch → prep → label → train → eval, about half a minute after the download
bun test           # the rules against the handbook's own examples
bun run typecheck
```

| step | script | output |
|---|---|---|
| fetch | `data/fetch.ts` | pinned inputs in `build/reference/`, each checked by sha256 |
| prep | `data/prep.ts` | `data/forms.tsv`: lowercase forms, frequency, train/test split |
| label | `labeller/label.ts` | `build/labels.tsv`: every form hyphenated by the IJP rules |
| train | `train/train.ts` | `dist/hyph-cs.pat.txt`: patgen-style Liang generator |
| eval | `eval/evaluate.ts` | held-out scores and comparison with Sojka's MIT set |
| review | `eval/review.ts` | `build/review.md`: differences from Sojka grouped by rule |

The rules live in `src/rules.ts` and in three curated lists: `data/prefixes.txt`,
`data/prefix-stop.txt` and `data/one-letter-prefix.txt`. `test/rules.test.ts` holds the handbook's examples.

## Licences

- **Code** (`*.ts`): MIT OR Apache-2.0, at your option. See `LICENSE-MIT` and `LICENSE-APACHE`.
- **Word data, labels and generated patterns:** CC BY 4.0, because they derive from the ČNK frequency lists.
  The licence is in `LICENSE-DATA`; the attribution is in `NOTICE`.
- `fetch.ts` also downloads three comparison inputs. They are used only in `eval/`, never as label sources,
  and are not redistributed: Sojka's MIT patterns, tex-hyphen's GPL `hyph-cs.tex`, and the `cs_50k`
  frequency list from hermitdave/FrequencyWords (OpenSubtitles 2018, content CC BY-SA 4.0).
- `dist/hyph-cs.pat.txt` carries its source and licence in a `%` header, so a copy of the file alone keeps
  the attribution.
