"""Generate Liang hyphenation patterns from the labelled word list, the way patgen does.

Input:  ../build/labels.tsv (train split only)
Output: ../dist/hyph-cs.pat.txt, one pattern per line, digits as in TeX patterns.

Levels alternate: odd levels add patterns that allow a split, even levels add
patterns that inhibit one. For each level and pattern length, candidates are
counted at the positions the current patterns get wrong (good) and at the
positions they would spoil (bad), and kept when good*gw - bad*bw >= threshold.
Parameters start from Sojka and Sojka's "correct optimized" set, TUGboat 42:2.
"""
from collections import defaultdict
from pathlib import Path

HERE = Path(__file__).resolve().parent
LABELS = HERE.parent.joinpath("build", "labels.tsv")
OUT = HERE.parent.joinpath("dist", "hyph-cs.pat.txt")
HY = chr(45)
DOT = chr(46)
LEFT_MIN = 2
RIGHT_MIN = 2

# level: (shortest pattern, longest pattern, good weight, bad weight, threshold)
LEVELS = [
    (1, 3, 1, 5, 1),
    (1, 3, 1, 5, 1),
    (2, 6, 1, 3, 1),
    (2, 7, 1, 3, 1),
]


def load():
    data = []
    for line in LABELS.read_text(encoding="utf-8").splitlines():
        word, marked, _freq, split = line.split("\t")
        if split == "train":
            hy = set()
            i = 0
            for ch in marked:
                if ch == HY:
                    hy.add(i + 1)
                else:
                    i += 1
            data.append((DOT + word + DOT, hy))
    return data


def values_for(d, pats, maxlen):
    vals = [0] * (len(d) + 1)
    for i in range(len(d)):
        for j in range(i + 1, min(len(d), i + maxlen) + 1):
            v = pats.get(d[i:j])
            if v:
                for k, x in enumerate(v):
                    if x > vals[i + k]:
                        vals[i + k] = x
    return vals


def eligible(d):
    n = len(d) - 2
    return range(LEFT_MIN + 1, n - RIGHT_MIN + 2)


def main():
    data = load()
    pats = {}
    maxlen = 1
    for level, (lo, hi, gw, bw, th) in enumerate(LEVELS, 1):
        odd = level % 2 == 1
        for plen in range(lo, hi + 1):
            current = [values_for(d, pats, maxlen) for d, _ in data]
            good = defaultdict(int)
            bad_positions = []
            for (d, hy), vals in zip(data, current):
                for p in eligible(d):
                    cur_odd = vals[p] % 2 == 1
                    is_h = p in hy
                    if odd:
                        is_good = is_h and not cur_odd
                        is_bad = not is_h and not cur_odd
                    else:
                        is_good = not is_h and cur_odd
                        is_bad = is_h and cur_odd
                    if is_good:
                        for t in range(plen + 1):
                            s = p - t
                            if s >= 0 and s + plen <= len(d):
                                good[(d[s:s + plen], t)] += 1
                    elif is_bad:
                        bad_positions.append((d, p))
            bad = defaultdict(int)
            for d, p in bad_positions:
                for t in range(plen + 1):
                    s = p - t
                    if s >= 0 and s + plen <= len(d):
                        key = (d[s:s + plen], t)
                        if key in good:
                            bad[key] += 1
            chosen = 0
            for (s, t), g in good.items():
                if g * gw - bad.get((s, t), 0) * bw >= th:
                    v = pats.setdefault(s, [0] * (len(s) + 1))
                    if v[t] < level:
                        v[t] = level
                        chosen += 1
            maxlen = max(maxlen, plen)
            print("level", level, "length", plen, "candidates", len(good), "chosen", chosen, "patterns", len(pats))

    OUT.parent.mkdir(parents=True, exist_ok=True)
    lines = []
    for s in sorted(pats):
        v = pats[s]
        txt = "".join((str(v[k]) if v[k] else "") + s[k] for k in range(len(s))) + (str(v[len(s)]) if v[len(s)] else "")
        lines.append(txt)
    OUT.write_text("\n".join(lines) + "\n", encoding="utf-8")
    print("wrote", len(lines), "patterns")


main()
