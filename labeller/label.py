"""Hyphenate Czech word forms by the rules of the ÚJČ Internet Language Reference Book.

Source of the rules: https://prirucka.ujc.cas.cz/?id=135 (Dělení slov). Every
permissible break is marked, in the handbook's own notation: ta-š-ka marks both
ta|ška and taš|ka.

Input:  ../data/forms.tsv
Output: ../build/labels.tsv  (word TAB hyphenated form TAB frequency TAB split)

Version 0. Known gaps, left for the review rounds: compounds, foreign words,
vowel hiatus policy, false prefixes beyond the stop list.
"""
from pathlib import Path

HERE = Path(__file__).resolve().parent
FORMS = HERE.parent.joinpath("data", "forms.tsv")
PREFIXES = HERE.parent.joinpath("data", "prefixes.txt")
STOP = HERE.parent.joinpath("data", "prefix-stop.txt")
OUT = HERE.parent.joinpath("build", "labels.tsv")

VOWELS = set("aáeéěiíoóuúůyý")
DIPHTHONGS = ("ou", "au", "eu")
HY = chr(45)


def phonemes(seg):
    """Split a segment into units: ch, diphthongs, single letters."""
    out = []
    i = 0
    while i < len(seg):
        two = seg[i:i + 2]
        if two == "ch" or two in DIPHTHONGS:
            out.append(two)
            i += 2
        else:
            out.append(seg[i])
            i += 1
    return out


def is_vowel(u):
    return u in DIPHTHONGS or u in VOWELS


def nuclei(units):
    """Indices of syllable nuclei: vowels, and r or l between consonants or word-final after one."""
    idx = []
    for i, u in enumerate(units):
        if is_vowel(u):
            idx.append(i)
        elif u in "rl" and i > 0 and not is_vowel(units[i - 1]):
            nxt_cons = i + 1 >= len(units) or not is_vowel(units[i + 1])
            if nxt_cons:
                idx.append(i)
    return idx


SUFFIX_ONSETS = ("stv", "sk", "šť", "ck", "čt")


def cluster_breaks(run):
    """Allowed split offsets inside a consonant run between two nuclei.

    Offset k means the split falls before run[k]; 0 is before the whole run.
    """
    n = len(run)
    if n == 0:
        return [0]
    if n == 1:
        return [0]
    c1, c2 = run[0], run[1]
    if n == 2:
        allowed = [1]
        if c1 in ("s", "š"):
            allowed.append(0)
        elif c2 in "rř":
            allowed.append(0)
        elif c2 == "l" and c1 == "d":
            allowed.append(0)
        return sorted(allowed)
    # three or more: respect a morpheme boundary when one is recognisable
    joined = "".join(run)
    for k in range(1, n):
        right = "".join(run[k:])
        if right.startswith(SUFFIX_ONSETS) and k > 0:
            return [k]
    if run[-1] == "n":
        return [n - 1]
    allowed = list(range(1, n))
    if c1 in ("s", "š"):
        allowed.insert(0, 0)
    return allowed if joined else [0]


def segment_breaks(seg):
    """Split offsets, in characters, inside one segment with no prefix boundary."""
    units = phonemes(seg)
    nuc = nuclei(units)
    pos = []
    for a, b in zip(nuc, nuc[1:]):
        run = units[a + 1:b]
        for k in cluster_breaks(run):
            unit_index = a + 1 + k
            pos.append(sum(len(u) for u in units[:unit_index]))
    return sorted(set(pos))


def load_list(path):
    if not path.exists():
        return []
    return [l.strip() for l in path.read_text(encoding="utf-8").splitlines() if l.strip() and not l.startswith("#")]


def split_prefixes(word, prefixes, words, stop):
    """Peel syllabic multi-letter prefixes whose remainder is itself a word form."""
    parts = []
    rest = word
    peeled = True
    while peeled:
        peeled = False
        if rest in stop:
            peeled = False
        else:
            for p in prefixes:
                r = rest[len(p):]
                if not peeled and rest.startswith(p) and len(r) >= 3 and r in words and not is_vowel(r[0]) and rest not in stop:
                    parts.append(p)
                    rest = r
                    peeled = True
    parts.append(rest)
    return parts


def hyphenate(word, prefixes, words, stop):
    parts = split_prefixes(word, prefixes, words, stop)
    pos = []
    offset = 0
    for i, part in enumerate(parts):
        pos.extend(offset + p for p in segment_breaks(part))
        offset += len(part)
        if i < len(parts) - 1:
            pos.append(offset)
    return sorted(set(p for p in pos if 0 < p < len(word)))


def marked(word, pos):
    out = []
    last = 0
    for p in pos:
        out.append(word[last:p])
        last = p
    out.append(word[last:])
    return HY.join(out)


def main():
    rows = [l.split("\t") for l in FORMS.read_text(encoding="utf-8").splitlines()]
    words = {r[0] for r in rows}
    prefixes = sorted(load_list(PREFIXES), key=len, reverse=True)
    stop = set(load_list(STOP))
    OUT.parent.mkdir(parents=True, exist_ok=True)
    lines = []
    for w, f, split in rows:
        lines.append(f"{w}\t{marked(w, hyphenate(w, prefixes, words, stop))}\t{f}\t{split}\n")
    OUT.write_text("".join(lines), encoding="utf-8")
    print("labelled", len(lines))
    for w in ["dobře", "sestra", "taška", "doktor", "chodba", "cihla", "svislý", "podraz", "obrana",
              "šťastný", "centrum", "moskva", "muž" + "stvo", "kosmetika", "řekla", "mohla", "pozdě",
              "nechceš", "nechtěl", "situace", "vlna", "najdu", "předložit", "rozhodla", "jablko", "myslím"]:
        print("  ", marked(w, hyphenate(w, prefixes, words, stop)))


main()
