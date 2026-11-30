# Results, v0 (2026-11-30)

Unreviewed labels. otisk's minima are left 2, right 3.

## Data and training

- **Word list:** 280,222 lowercase Czech word forms from ČNK SYN2015 (frequency ≥ 10). 28,257 of them, chosen
  by hash, form the held-out test set and are never used in training.
- **Generator:** our own Liang generator in `train/train.py` (patgen's algorithm) with Sojka's "correct
  optimized" level parameters. It produces 8,253 patterns (56 kB) in about 30 s. Sojka's set has 8,249.

## Held-out test set, against our IJP labels

| set | good | bad | missed |
|---|---|---|---|
| ours | 99.19 % | 0.49 % | 0.81 % |
| Sojka (MIT) | 90.84 % | 3.93 % | 9.16 % |
| tex-hyphen hyph-cs (GPL, reference only) | 83.85 % | 2.42 % | 16.15 % |

This measures how well each set reproduces **our** labels. That ours wins is expected; the gap to Sojka is
the size of the disagreement the reviewer has to settle.

## Splits that need checking, on cs_50k

These are splits right after a vowel and before a consonant cluster that the IJP cluster rules alone disallow.
The classifier does not know prefixes, so it also flags correct prefix splits.

| set | words | share of occurrences | splits total |
|---|---|---|---|
| ours | 1,057 | 0.79 % | 64,521 |
| Sojka | 3,393 | 3.04 % | 61,852 |
| old reference | 2,632 | 2.56 % | 55,929 |

Ours' most frequent flagged words are almost all correct prefix splits:
`ne-chci, pro-mlu-vit, při-jde, do-vnitř, ne-chceš, pře-klad, na-psal, ne-znám, po-znal`.

## Sample

| word | ours | Sojka | old reference |
|---|---|---|---|
| řekla | řekla | ře-kla (wrong) | řekla |
| mohla | mohla | mo-hla (wrong) | mohla |
| pozdě | pozdě | po-zdě (wrong) | pozdě |
| nechceš | ne-chceš | nech-ceš | ne-chceš |
| podraz | pod-raz | po-d-raz (po-draz wrong) | pod-raz |
| dobře | do-bře | do-bře | dobře |
| přesně | pře-sně | pře-sně | přesně |
| předložit | pře-d-lo-žit (prefix missed) | pře-d-lo-žit | před-lo-žit |
| jablko | jablko (missed) | ja-blko | ja-blko |
| situace | si-tu-ace (vowel hiatus, policy open) | si-tuace | si-tu-ace |

The correct splits `řek-la`, `moh-la`, `poz-dě` would leave 2 letters, so otisk's right minimum of 3 drops them
and those words stay whole. That is correct.

## Known gaps for the review rounds

1. **Prefixes whose remainder is not a standalone form** (`před-ložit`, `vy-jít`): a morphological rule or a
   curated list is needed.
2. **Syllabic r/l detection** misfires on `jablko`, `myslet`-type words.
3. **Vowel hiatus policy** (`si-tu-a-ce`, `te-o-rie`): the IJP is silent. A typesetting call.
4. **Foreign words and junk forms** from subtitles and news (`al-p-ha-hff`): filter by a Czech-likeness check
   or a minimum frequency.
5. **Compounds** (`velko|statek`): not handled yet.
