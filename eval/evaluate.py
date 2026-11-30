"""Measure the generated patterns against the held-out labels and the IJP cluster rules.

Sets compared: ours (../dist/hyph-cs.pat.txt), Sojka (MIT, csskhyphen.pat) and,
as a reference only, the GPL tex-hyphen hyph-cs.tex. Splits use otisk's minima,
left 2 and right 3.

1. Held-out: the "test" tenth of the ČNK list, scored against the IJP labels:
   good = label splits found, bad = splits not in the label, missed = label splits not found.
2. Forbidden splits: on the cs_50k frequency list, splits right after a vowel
   before a consonant cluster that the IJP disallows, weighted by occurrences.
"""
import operator
from pathlib import Path

HERE = Path(__file__).resolve().parent
PKG = HERE.parent
MINE = PKG.parent
OURS = PKG.joinpath("dist", "hyph-cs.pat.txt")
SOJKA = MINE.joinpath("csskhyphen.pat")
OLD = MINE.joinpath("hyph-cs.tex")
LABELS = PKG.joinpath("build", "labels.tsv")
CS50K = MINE.joinpath("wordlist", "cs_50k.txt")
LEFT = 2
RIGHT = 3
VOWELS = set("aáeéěiíoóuúůyý")
HY = chr(45)
DOT = chr(46)


def share(a, b):
    return round(operator.truediv(a * 100, b), 2) if b else 0.0


def parse(p):
    letters = []
    values = [0]
    for ch in p:
        if ch.isdigit():
            values[-1] = int(ch)
        else:
            letters.append(ch)
            values.append(0)
    return "".join(letters), values


def load_plain(path):
    pats = {}
    for raw in path.read_text(encoding="utf-8").splitlines():
        line = raw.strip()
        if line and not line.startswith(chr(37)):
            k, v = parse(line)
            pats[k] = v
    return pats


def load_tex(path):
    pats = {}
    mode = ""
    for raw in path.read_text(encoding="utf-8").splitlines():
        line = raw.split(chr(37))[0].strip()
        if line.startswith(chr(92) + "patterns"):
            mode = "p"
        elif line.startswith(chr(92)):
            mode = ""
        elif line == "}":
            mode = ""
        elif mode == "p":
            for tok in line.split():
                k, v = parse(tok)
                pats[k] = v
    return pats


def splits(word, pats):
    d = DOT + word + DOT
    vals = [0] * (len(d) + 1)
    for i in range(len(d)):
        for j in range(i + 1, min(len(d), i + 10) + 1):
            v = pats.get(d[i:j])
            if v:
                for k, x in enumerate(v):
                    vals[i + k] = max(vals[i + k], x)
    return {b for b in range(LEFT, len(word) - RIGHT + 1) if vals[b + 1] % 2 == 1}


def run_of(word, b):
    run = []
    i = b
    while i < len(word) and word[i] not in VOWELS:
        if word[i] == "c" and i + 1 < len(word) and word[i + 1] == "h":
            run.append("ch")
            i += 2
        else:
            run.append(word[i])
            i += 1
    return run


def forbidden(word, b):
    if word[b - 1] not in VOWELS:
        return False
    run = run_of(word, b)
    if len(run) < 2:
        return False
    c1 = run[0]
    c2 = run[1]
    if c1 in "sš" or c2 in "rř":
        return False
    if c2 == "l":
        return c1 != "d"
    return True


def held_out(pats, labels):
    good = bad = missed = total = 0
    for word, hy in labels:
        want = {b for b in hy if LEFT <= b <= len(word) - RIGHT}
        got = splits(word, pats)
        good += len(got & want)
        bad += len(got - want)
        missed += len(want - got)
        total += len(want)
    return share(good, total), share(bad, total), share(missed, total)


def cs50k(pats, words):
    occ = sum(f for _, f in words)
    bad_occ = 0
    bad_words = 0
    n_splits = 0
    for w, f in words:
        got = splits(w, pats)
        n_splits += len(got)
        if any(forbidden(w, b) for b in got):
            bad_occ += f
            bad_words += 1
    return bad_words, share(bad_occ, occ), n_splits


def main():
    labels = []
    for line in LABELS.read_text(encoding="utf-8").splitlines():
        word, marked, _f, split = line.split("\t")
        if split == "test":
            hy = set()
            i = 0
            for ch in marked:
                if ch == HY:
                    hy.add(i)
                else:
                    i += 1
            labels.append((word, hy))
    words = []
    seen = set()
    for line in CS50K.read_text(encoding="utf-8").splitlines():
        parts = line.split()
        if len(parts) == 2 and parts[0].isalpha() and parts[0].lower() not in seen:
            seen.add(parts[0].lower())
            words.append((parts[0].lower(), int(parts[1])))

    sets = [("ours", load_plain(OURS)), ("sojka", load_plain(SOJKA)), ("old-gpl-reference", load_tex(OLD))]
    print("held-out test words:", len(labels), "  cs_50k words:", len(words))
    print("columns: name; held-out percent good, bad, missed; cs_50k forbidden words, percent of occurrences, total splits")
    for name, pats in sets:
        g, b, m = held_out(pats, labels)
        fw, fo, ns = cs50k(pats, words)
        print(" ", name.ljust(18), str(g).rjust(6), str(b).rjust(6), str(m).rjust(6), "      ", fw, fo, ns)
    print("sample words: ours, sojka, old reference")
    for w in ["dobře", "řekla", "mohla", "pozdě", "nechceš", "nechtěl", "situace", "jablko", "předložit",
              "přesně", "taška", "problém", "myslím", "podraz", "rozhodla", "šťastný", "dokumentace",
              "nezlepšila", "československo", "podle", "vezmu"]:
        cols = []
        for _, pats in sets:
            got = sorted(splits(w, pats))
            parts = []
            last = 0
            for b in got:
                parts.append(w[last:b])
                last = b
            parts.append(w[last:])
            cols.append(HY.join(parts).ljust(20))
        print("  ", " ".join(cols))
    ours = sets[0][1]
    flagged =[(f, w) for w, f in words if any(forbidden(w, b) for b in splits(w, ours))]
    flagged.sort(reverse=True)
    print("ours, most frequent flagged words:")
    for f, w in flagged[:30]:
        got = sorted(splits(w, ours))
        parts = []
        last = 0
        for b in got:
            parts.append(w[last:b])
            last = b
        parts.append(w[last:])
        print("  ", HY.join(parts), f)


main()
