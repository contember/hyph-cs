# Results (2026-11-30, before review round 1)

Unreviewed labels. Splits use otisk's minima: left 2, right 3. Regenerate with `bun run build`.

## Data and training

- **Word list:** 280,222 lowercase Czech word forms from ČNK SYN2015 (frequency ≥ 10). 28,257 of them, chosen
  by hash, form the held-out test set and are never used in training.
- **Generator:** `train/train.ts` (patgen's algorithm), with Sojka's "correct optimized" level parameters.
  It produces 9,432 patterns in about 16 s.

## Held-out test set, against our IJP labels

| set | good | bad | missed |
|---|---|---|---|
| ours | 99.33 % | 0.24 % | 0.67 % |
| Sojka (MIT) | 93.30 % | 4.38 % | 6.70 % |
| tex-hyphen hyph-cs (GPL, reference only) | 86.61 % | 2.30 % | 13.39 % |

This measures how well each set reproduces our labels. The gap to Sojka is the disagreement the review rounds
settle.

## Sample

| word | ours | Sojka |
|---|---|---|
| řekla, mohla, pozdě | unsplit (the correct split would leave 2 letters) | ře-kla, mo-hla, po-zdě |
| nechceš | ne-chceš | nech-ceš |
| podraz | pod-raz | po-d-raz |
| předložit | před-lo-žit | pře-d-lo-žit |
| například | na-pří-klad | na-pří-klad |
| dobře, přesně | do-bře, pře-sně | do-bře, pře-sně |
| situace | si-tu-ace | si-tuace |

## Open questions for the review

The vowel hiatus policy, the consonant + l rule against Sojka's syllabic splits, clusters of three or more
consonants, and compounds (`ten-krát`, `samo-zřejmě`).
