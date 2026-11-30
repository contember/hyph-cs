"""Turn the ČNK SYN2015 word-form list into the package's word list.

Input:  ../../cnk/syn2015_word_utf8.tsv  (rank, form, frequency, ...), CC BY 4.0
Output: forms.tsv  (lowercase form TAB summed frequency TAB split), Czech letters only.

split is "test" for 1 in 10 words, chosen by a hash of the word, so the held-out set
is stable across runs, and "train" otherwise.
"""
import hashlib
from collections import Counter
from pathlib import Path

HERE = Path(__file__).resolve().parent
SRC = HERE.parent.parent.joinpath("cnk", "syn2015_word_utf8.tsv")
OUT = HERE.joinpath("forms.tsv")
LETTERS = set("aábcčdďeéěfghiíjklmnňoópqrřsštťuúůvwxyýzž")


def split_of(word):
    h = hashlib.sha1(word.encode("utf-8")).digest()
    return "test" if h[0] % 10 == 0 else "train"


def main():
    freq = Counter()
    for line in SRC.read_text(encoding="utf-8").splitlines():
        cols = line.split("\t")
        if len(cols) >= 3:
            w = cols[1].lower()
            if len(w) >= 2 and all(c in LETTERS for c in w):
                freq[w] += int(cols[2])
    rows = sorted(freq.items(), key=lambda kv: (-kv[1], kv[0]))
    OUT.write_text("".join(f"{w}\t{f}\t{split_of(w)}\n" for w, f in rows), encoding="utf-8")
    n_test = sum(1 for w, _ in rows if split_of(w) == "test")
    print("forms", len(rows), "test", n_test)


main()
