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

One-device games are for one phone, tablet or computer between you. Online games are for 2 to 4 players (2 for Which Comes First?), each on their own device.

## Solo

| App | What it does | Open |
| --- | --- | --- |
| **Hifdh Planner** | Plans your memorisation, revision and khatmah day by day. Choose your portions and pace, then tick off each day's work. | [English](https://hifdharena.com/planner) · [العربية](https://hifdharena.com/planner-ar) |
| **Mushaf** | Opens from the planner. Read today's pages in a Madinah mushaf, and your tasks tick themselves as you go. | [Open the planner](https://hifdharena.com/planner) |
| **Smallest Phrase Hifdh-Tester** | Shows the smallest phrase that can only be in one place in the Qur'an. You find the ayah. | [English](https://hifdharena.com/minimaltest) · [العربية](https://hifdharena.com/minimaltest-ar) |
| **Common Phrase Finder** | Gives you a set of surahs or juz. You find the phrase they all contain. | [English](https://hifdharena.com/commonphrase) · [العربية](https://hifdharena.com/commonphrase-ar) |
| **Occurrence Tester** | Asks where, and how many times, a phrase appears in the Qur'an. | [English](https://hifdharena.com/occurrencetest) · [العربية](https://hifdharena.com/occurrencetest-ar) |
| **I'rab Tester** | Shows only the i'rab of an ayah, word by word. You identify the ayah. | [العربية](https://hifdharena.com/irab) |
| **Khatmah Clock** | A countdown for a khatmah, showing the page the reciter must be up to in order to finish on time. | [English](https://hifdharena.com/khatmahclock) |

Most apps let you choose the whole Qur'an, or only the surahs, juz or pages you have memorised.

## Files

Each app is a single HTML page, with its Arabic version in a second page ending in `-ar`. There is no build step.

| File | What it is |
| --- | --- |
| `index.html`, `index-ar.html` | Home pages |
| `minimaltest.html` | Smallest Phrase Hifdh-Tester |
| `minimaltest-competitive.html`, `minimaltest-online.html` | Smallest Phrase, one device and online |
| `commonphrase.html` | Common Phrase Finder |
| `commonphrase-competitive.html`, `commonphrase-online.html` | Common Phrase, one device and online |
| `phraseorder-competitive.html`, `phraseorder-online.html` | Which Comes First?, one device and online |
| `occurrencetest.html` | Occurrence Tester |
| `irab.html` | I'rab Tester |
| `planner.html` | Hifdh Planner |
| `mushaf.html`, `mushaf.js` | Mushaf |
| `mushaf-1405/`, `mushaf-1421/`, `mushaf-1441/` | Page data and fonts of each mushaf print, with its credits in `credits.txt` |
| `khatmahclock.html` | Khatmah Clock |
| `quran-picker.js`, `styles.css` | Shared by all the apps: choosing a portion, saved settings, the side menu, themes and colours |
| `quran_words.csv` | Every word of the Qur'an, in order |
| `quran-simple-plain.sql` | The Qur'an text, one ayah per row |
| `quran-simple-plain_nobasmalah.sql` | The same text without the basmalah at the start of each surah (except al-Fatihah), so that it isn't found as a phrase common to every surah |
| `app_quran_metadata.xml` | Where each surah, juz and page begins |
| `eerab-markaz-tafseer.json` | The i'rab used by the I'rab Tester |
| `make_quran_words.py` | Makes the word list from the Qur'an text |

### Remaking the word list

From [tanzil.net/download](https://tanzil.net/download/), download the `Simple (Plain)` text as SQL with all options disabled. Run `make_quran_words.py`, then convert the resulting file to CSV.

## Sources

- The Qur'an text used in the tests and games is from [tanzil.net](https://tanzil.net/docs/).
- The metadata is from [tanzil.net/docs/quran_metadata](https://tanzil.net/docs/quran_metadata), modified to include only surah, juz and page.
- The sources of the mushaf pages and fonts are listed in `credits.txt` in each mushaf folder.

---
The code itself is primarily AI-written, but AI did not generate any of the actual Quranic text. The text on the page (description, labels, tooltips, instructions etc.) is primarily human-written (a human can use an em dash).
