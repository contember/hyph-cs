# Results (2026-11-30, after rules review round 1)

Labels follow the answers of rules review round 1 (issue #2). Splits use otisk's minima: left 2, right 3.
Regenerate with `bun run build`.

## Data and training

- **Word list:** 280,222 lowercase Czech word forms from ČNK SYN2015 (frequency ≥ 10). 28,257 of them, chosen
  by hash, form the held-out test set and are never used in training.
- **Generator:** `train/train.ts` (patgen's algorithm), with Sojka's "correct optimized" level parameters.
  It produces 8,580 patterns in about 16 s.

## Held-out test set, against our IJP labels

| set | good | bad | missed |
|---|---|---|---|
| ours | 99.32 % | 0.26 % | 0.68 % |
| Sojka (MIT) | 94.80 % | 4.53 % | 5.20 % |
| tex-hyphen hyph-cs (GPL, reference only) | 86.16 % | 4.26 % | 13.84 % |

`bun test` checks the rules themselves against the handbook's own examples and the review answers: 72 cases.
Four known gaps are marked todo: `ne-us-tá-le`, and the handbook's 2.1f examples `pro-b-lém`, `di-p-lom`,
`na-d-še-ný`, each of which misses one of its two splits. Round 1 chose not to add them as exceptions.

This measures how well each set reproduces our labels, not which is right.

## Decisions of review round 1

| item | decision | example |
|---|---|---|
| two vowels side by side | not split, except at a prefix boundary | `si-tuace`, `teo-rie`, `na-opak` |
| prefix before ch and j | split after the prefix | `ne-chceš`, `ne-jsou` |
| consonant + l | the handbook: only before l | `řek-la` (unsplit at otisk's minima) |
| three or more consonants | every split the handbook allows | `kon-s-t-rukce` |
| compounds | left for the next round | `ten-k-rát` |
| `rozum` family | as if unprefixed | `ro-zum`, `ro-zu-mět` |
| `obal` | o + bal | `oba-le-na` |

## Sample

| word | ours | Sojka |
|---|---|---|
| řekla, mohla, pozdě | unsplit (the correct split would leave 2 letters) | ře-kla, mo-hla, po-zdě |
| nechceš | ne-chceš | nech-ceš |
| podraz | pod-raz | po-d-raz |
| předložit | před-lo-žit | pře-d-lo-žit |
| například | na-pří-klad | na-pří-klad |
| dobře, přesně | do-bře, pře-sně | do-bře, pře-sně |
| situace | si-tuace | si-tuace |

## Open for the next round

Compounds (`ten-krát`, `samo-zřejmě`), likely from a list of first parts.
