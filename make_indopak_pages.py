"""Makes the INDOPAK lists in the four Left or Right? pages (leftright-*.html).

    python3 make_indopak_pages.py

reads indopak-pages.csv and quran_words.csv, counts the words on each page, and
writes the lists into the four pages. Nothing else in the pages changes. Run it
after any change to quran_words.csv. It needs no downloads, and only Python 3.

    python3 make_indopak_pages.py --downloads FOLDER

first makes indopak-pages.csv again from the original databases. README.md says
where to get them, and what to call them in FOLDER.

indopak-pages.csv has one line for each page: the mushaf, the page, and the
surah, ayah and word it begins with. Pages are numbered as in QUL, where
Al-Fatihah is page 1 (it is page 2 in print). Words are counted as in QUL.
"""
import argparse
import csv
import re
import sqlite3
from pathlib import Path

HERE = Path(__file__).resolve().parent
WORDS = HERE / "quran_words.csv"
PAGES = HERE / "indopak-pages.csv"
HTML = ["leftright-competitive.html", "leftright-competitive-ar.html",
        "leftright-online.html", "leftright-online-ar.html"]

# The name of each mushaf in the HTML pages, and its file in the downloads folder.
MUSHAFS = {
    "indopak-15": "qudratullah-indopak-15-lines.db",
    "indopak-16": "taj-indopak-16-lines.db",
    "indopak-13-qudratullah": "indopak-13-qudratullah.db",
    "indopak-13-taj": "indopak-13-taj.db",
}

DIGITS = "0123456789abcdefghijklmnopqrstuvwxyz"


# ---------- Words ----------
# QUL and quran_words.csv don't count words the same way:
# - quran_words.csv has the basmalah as the first 4 words of each surah (except
#   At-Tawbah, and Al-Fatihah, where it is ayah 1 itself). QUL doesn't count it.
# - quran_words.csv writes a few words as two or three, and QUL as one.
# - QUL counts the mark at the end of each ayah as a word.

def bare(word):
    """The word without its harakat."""
    return re.sub("[\u064b-\u0652\u0670]", "", word)


def joins_previous(words, i):
    """Whether QUL counts words[i] as part of the word before it."""
    if i == 0:
        return False
    before, word = bare(words[i - 1]), bare(words[i])
    return (before in ("يا", "ويا", "ها")           # such as "ya ayyuha", "ha antum"
            or (before == "ابن" and i > 1 and bare(words[i - 2]) == "يا")  # "yabna'umma" (20:94)
            or (before == "إل" and word == "ياسين")  # 37:130
            or (before == "وأن" and word == "لو"))    # 72:16


def read_words():
    """For each ayah: its words, and where each QUL word begins among them."""
    ayahs = {}
    with open(WORDS, encoding="utf-8", newline="") as f:
        for row in csv.reader(f):
            ayahs.setdefault((int(row[1]), int(row[2])), []).append(row[4])
    starts = {}
    for (surah, ayah), words in ayahs.items():
        basmalah = 4 if ayah == 1 and surah not in (1, 9) else 0
        starts[surah, ayah] = [i for i in range(basmalah, len(words))
                               if i == basmalah or not joins_previous(words, i)]
    return ayahs, starts


# ---------- indopak-pages.csv ----------

def read_database(path, starts):
    """The surah, ayah and word that each page of one mushaf begins with."""
    db = sqlite3.connect(path.resolve().as_uri() + "?mode=ro", uri=True)
    tables = {name for (name,) in db.execute("SELECT name FROM sqlite_master")}
    if "word_boxes" in tables:  # QuranMushafPacks: surah, ayah and word for every word
        boxes = db.execute("SELECT page_number, surah, ayah, word_index FROM word_boxes").fetchall()
        counts = {}
        for _, surah, ayah, word in boxes:
            counts[surah, ayah] = max(word, counts.get((surah, ayah), 0))
        for key, ours in starts.items():
            if len(ours) + 1 != counts.get(key):  # + 1 for the mark at the end of the ayah
                raise SystemExit(f"{path.name}: the words of {key} are counted in a new way. See joins_previous().")
        pages = {}
        for page, *place in boxes:
            pages[page] = min(tuple(place), pages.get(page, (999,)))
    else:  # A QUL layout: the words of the whole Qur'an are numbered from 1
        places = [(surah, ayah, word) for (surah, ayah), ours in starts.items()
                  for word in range(1, len(ours) + 2)]
        last = db.execute("SELECT MAX(CAST(last_word_id AS INT)) FROM pages WHERE line_type = 'ayah'").fetchone()[0]
        if last != len(places):
            raise SystemExit(f"{path.name} has {last} words instead of {len(places)}. See joins_previous().")
        pages = {page: places[first - 1] for page, first in db.execute(
            "SELECT page_number, MIN(CAST(first_word_id AS INT)) FROM pages WHERE line_type = 'ayah' GROUP BY page_number")}
    db.close()
    if sorted(pages) != list(range(1, len(pages) + 1)):
        raise SystemExit(f"{path.name}: some pages are missing.")
    return [pages[page] for page in sorted(pages)]


def make_pages_csv(folder, starts):
    found = {mushaf: read_database(folder / name, starts) for mushaf, name in MUSHAFS.items()}
    with open(PAGES, "w", encoding="utf-8", newline="") as f:
        out = csv.writer(f, lineterminator="\n")
        out.writerow(["mushaf", "page", "surah", "ayah", "word"])
        for mushaf, places in found.items():
            for page, place in enumerate(places, 1):
                out.writerow([mushaf, page, *place])
    print("Made", PAGES.name)


# ---------- The lists ----------

def make_lists(ayahs, starts):
    """For each mushaf, two base-36 digits for each page: how many words it has."""
    before, total = {}, 0  # how many words come before each ayah
    for key, words in ayahs.items():
        before[key] = total
        total += len(words)
    begins = {mushaf: [] for mushaf in MUSHAFS}
    with open(PAGES, encoding="utf-8", newline="") as f:
        for row in csv.DictReader(f):
            key, word = (int(row["surah"]), int(row["ayah"])), int(row["word"])
            # A page that begins with a surah begins with its basmalah.
            inside = 0 if word == 1 else starts[key][word - 1]
            begins[row["mushaf"]].append(before[key] + inside)
    lists = {}
    for mushaf, first in begins.items():
        counts = [b - a for a, b in zip(first, first[1:] + [total])]
        if first[0] != 0 or min(counts) < 1 or max(counts) >= 36 * 36:
            raise SystemExit(f"{mushaf}: the pages are not in order.")
        lists[mushaf] = "".join(DIGITS[n // 36] + DIGITS[n % 36] for n in counts)
    return lists


def update_html(lists):
    for name in HTML:
        path = HERE / name
        old = new = path.read_bytes().decode("utf-8")
        for mushaf, digits in lists.items():
            new, found = re.subn(rf"('{mushaf}': ')[0-9a-z]*(')", rf"\g<1>{digits}\g<2>", new)
            if found != 1:
                raise SystemExit(f"{name}: expected one list for {mushaf}, found {found}.")
        if new != old:
            path.write_bytes(new.encode("utf-8"))
        print(name, "updated" if new != old else "is already up to date")


def main():
    parser = argparse.ArgumentParser(description="Makes the INDOPAK lists in the Left or Right? pages.")
    parser.add_argument("--downloads", type=Path, metavar="FOLDER",
                        help="first make indopak-pages.csv again from the databases in this folder")
    options = parser.parse_args()
    ayahs, starts = read_words()
    if options.downloads:
        make_pages_csv(options.downloads, starts)
    update_html(make_lists(ayahs, starts))


if __name__ == "__main__":
    main()
