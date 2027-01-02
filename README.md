# Hifdh Arena

A free, open-source suite of tools for testing, sharpening and planning Qur'an memorisation, in English and Arabic.

**Use it here: [hifdharena.com](https://hifdharena.com/)**

**Android app: [download the APK](https://github.com/QVCoding/HifdhArena/releases/latest/download/HifdhArena.apk)**. It works offline and updates itself. Only the online games need an internet connection.

There is nothing to install and no account to make. Settings and plans are saved on your own device; a plan is only stored online if you make a private link for it.

Most links below open the English pages. All the Arabic ones are on the [Arabic home page](https://hifdharena.com/index-ar).

## Head to head

Race your friends, on one shared device or online with a room code.

| Game | What you do | Play |
| --- | --- | --- |
| **Smallest Phrase** | A phrase is revealed word by word. Buzz as soon as you know the ayah. | [One device](https://hifdharena.com/minimaltest-competitive) · [Online](https://hifdharena.com/minimaltest-online) |
| **Common Phrase** | Surahs or juz are revealed one by one. Buzz when you know the phrase they all share. | [One device](https://hifdharena.com/commonphrase-competitive) · [Online](https://hifdharena.com/commonphrase-online) |
| **Which Comes First?** | Two phrases appear. Be the first to tap the one that comes earlier in the Qur'an. | [One device](https://hifdharena.com/phraseorder-competitive) · [Online](https://hifdharena.com/phraseorder-online) |
| **Left or Right?** | A phrase appears. Be the first to tap the side of the mushaf it is on. | [One device](https://hifdharena.com/leftright-competitive) · [Online](https://hifdharena.com/leftright-online) |
| **Tap the Spot** | Everyone marks where a phrase sits on a blank mushaf page. The closest marks score the most. | [Online](https://hifdharena.com/tapthespot-online) |
| **From the Meaning** | The translation of an ayah is shown, then the ayah appears word by word. Buzz as soon as you know it. | [One device](https://hifdharena.com/meaningtest-competitive) · [Online](https://hifdharena.com/meaningtest-online) |
| **Page Shape** | A mushaf page appears with nearly everything hidden, and a few more words are added every few seconds. Be the first to recognise it. | [One device](https://hifdharena.com/pageshape-competitive) · [Online](https://hifdharena.com/pageshape-online) |

One-device games are for one phone, tablet or computer between you. Online games are for 2 to 4 players, each on their own device. Which Comes First? and the normal mode of Left or Right? are for 2. Tap the Spot and the rapid mode of Left or Right? are for up to 10.

## Solo

| App | What it does | Open |
| --- | --- | --- |
| **Hifdh Planner** | Plans your memorisation, revision and khatmah day by day. Choose your portions and pace, then tick off each day's work. | [English](https://hifdharena.com/planner) · [العربية](https://hifdharena.com/planner-ar) |
| **Mushaf** | Opens from the planner. Read today's pages in a Madinah mushaf, and your tasks tick themselves as you go. | [Open the planner](https://hifdharena.com/planner) |
| **Smallest Phrase Hifdh-Tester** | Shows the smallest phrase that can only be in one place in the Qur'an. You find the ayah. | [English](https://hifdharena.com/minimaltest) · [العربية](https://hifdharena.com/minimaltest-ar) |
| **Common Phrase Finder** | Gives you a set of surahs or juz. You find the phrase they all contain. | [English](https://hifdharena.com/commonphrase) · [العربية](https://hifdharena.com/commonphrase-ar) |
| **Occurrence Tester** | Asks where, and how many times, a phrase appears in the Qur'an. | [English](https://hifdharena.com/occurrencetest) · [العربية](https://hifdharena.com/occurrencetest-ar) |
| **Tap the Spot** | Shows a phrase. You tap where it sits on a blank mushaf page. | [English](https://hifdharena.com/tapthespot) · [العربية](https://hifdharena.com/tapthespot-ar) |
| **From the Meaning** | Shows the translation of an ayah. You recite the ayah in Arabic. | [English](https://hifdharena.com/meaningtest) |
| **Page Shape** | Shows a mushaf page with only a few scattered words and ayah circles. You recognise the page from its shape. | [English](https://hifdharena.com/pageshape) · [العربية](https://hifdharena.com/pageshape-ar) |
| **I'rab Tester** | Shows only the i'rab of an ayah, word by word. You identify the ayah. | [العربية](https://hifdharena.com/irab) |
| **Khatmah Clock** | A countdown for a khatmah, showing the page the reciter must be up to in order to finish on time. | [English](https://hifdharena.com/khatmahclock) |

Most apps let you choose the whole Qur'an, or only the surahs, juz or pages you have memorised.

## Files

Each app is a single HTML page, with its Arabic version, if it has one, in a second page ending in `-ar`. There is no build step.

| File | What it is |
| --- | --- |
| `index.html`, `index-ar.html` | Home pages |
| `about.html`, `about-ar.html` | About pages, with a description of every app |
| `minimaltest.html` | Smallest Phrase Hifdh-Tester |
| `minimaltest-competitive.html`, `minimaltest-online.html` | Smallest Phrase, one device and online |
| `commonphrase.html` | Common Phrase Finder |
| `commonphrase-competitive.html`, `commonphrase-online.html` | Common Phrase, one device and online |
| `phraseorder-competitive.html`, `phraseorder-online.html` | Which Comes First?, one device and online |
| `leftright-competitive.html`, `leftright-online.html` | Left or Right?, one device and online |
| `occurrencetest.html` | Occurrence Tester |
| `tapthespot.html`, `tapthespot-online.html` | Tap the Spot, solo and online |
| `meaningtest.html` | From the Meaning |
| `meaningtest-competitive.html`, `meaningtest-online.html` | From the Meaning, one device and online |
| `pageshape.html` | Page Shape |
| `pageshape-competitive.html`, `pageshape-online.html` | Page Shape, one device and online |
| `irab.html` | I'rab Tester |
| `planner.html` | Hifdh Planner |
| `mushaf.html`, `mushaf.js` | Mushaf |
| `mushaf-1405/`, `mushaf-1421/`, `mushaf-1441/` | Page data and fonts of each mushaf print, with its credits in `credits.txt` |
| `khatmahclock.html` | Khatmah Clock |
| `quran-picker.js`, `styles.css` | Shared by all the apps: choosing a portion, saved settings, the side menu, themes and colours |
| `sitemap.xml` | The list of pages for search engines. Add new pages to it. |
| `quran_words.csv` | Every word of the Qur'an, in order |
| `quran-simple-plain.sql` | The Qur'an text, one ayah per row |
| `quran-simple-plain_nobasmalah.sql` | The same text without the basmalah at the start of each surah (except al-Fatihah), so that it isn't found as a phrase common to every surah |
| `app_quran_metadata.xml` | Where each surah, juz and page begins |
| `eerab-markaz-tafseer.json` | The i'rab used by the I'rab Tester |
| `tapthespot-lines.json` | Where each word sits on the page in each mushaf print, used by Tap the Spot and Page Shape |
| `en-sahih-international-with-footnote-tags.json` | The English translation used by From the Meaning, exactly as downloaded |
| `make_quran_words.py` | Makes the word list from the Qur'an text |
| `indopak-pages.csv` | Where each page of the Indopak mushafs begins |
| `make_indopak_pages.py` | Puts the Indopak pages into the Left or Right? files |

### Remaking the word list

From [tanzil.net/download](https://tanzil.net/download/), download the `Simple (Plain)` text as SQL with all options disabled. Run `make_quran_words.py`, then convert the resulting file to CSV.

If words were added, removed or divided differently, also remake the Indopak pages, as below.

### Remaking the Indopak pages

The `INDOPAK` lists in the four `leftright-*.html` files say how many words of `quran_words.csv` are on each page. To make them again, run this with Python 3. It needs no downloads:

```
python3 make_indopak_pages.py
```

It uses `indopak-pages.csv`, which has the surah, ayah and word that each page begins with. That file only needs remaking if a page beginning is corrected at the source, or to check it. To do that, put these four files in one folder, with these names:

| Name in the folder | Where to get it |
| --- | --- |
| `qudratullah-indopak-15-lines.db` | [QUL layout 12](https://qul.tarteel.ai/resources/mushaf-layout/12), SQLite. Needs a QUL account. |
| `taj-indopak-16-lines.db` | [QUL layout 11](https://qul.tarteel.ai/resources/mushaf-layout/11), SQLite. Needs a QUL account. |
| `indopak-13-qudratullah.db` | [`coords.db`](https://github.com/mrzuser/QuranMushafPacks/raw/6b129efc6cf1ce30236f45286e3ed664136de404/packs/indopak-13-qudratullah/coords.db) from QuranMushafPacks, renamed |
| `indopak-13-taj.db` | [`coords.db`](https://github.com/mrzuser/QuranMushafPacks/raw/6b129efc6cf1ce30236f45286e3ed664136de404/packs/indopak-13-taj/coords.db) from QuranMushafPacks, renamed |

The two QUL files can also be found, without an account, in [another project's repository](https://github.com/AxeemHaider/hafiz-quran/tree/83c69c2d17ae0833ce928078c484a51a6e3e1f80/sandbox/qul/layouts). Those copies are the ones used here. Then run:

```
python3 make_indopak_pages.py --downloads FOLDER
```

## Sources

- The Qur'an text used in the tests and games is from [tanzil.net](https://tanzil.net/docs/).
- The metadata is from [tanzil.net/docs/quran_metadata](https://tanzil.net/docs/quran_metadata), modified to include only surah, juz and page.
- The English translation is Saheeh International, published by [Noor International Center](https://quranenc.com/en/browse/english_saheeh) on QuranEnc.com. The file is from [QUL](https://qul.tarteel.ai/resources/translation/193) (version 1738582181) and its wording must not be changed.
- The page beginnings of the Indopak mushafs in Left or Right? are from [QUL](https://qul.tarteel.ai/). Those of the 13 line mushafs came through [QuranMushafPacks](https://github.com/mrzuser/QuranMushafPacks), which is made from QUL's data.
- The sources of the mushaf pages and fonts are listed in `credits.txt` in each mushaf folder.

---
The code itself is primarily AI-written, but AI did not generate any of the actual Quranic text. The text on the page (description, labels, tooltips, instructions etc.) is primarily human-written (a human can use an em dash).
