// =====================================================================
// Hifdh Arena - shared picker module
// =====================================================================
// Used by: minimaltest.html, irab.html, commonphrase.html, occurrencetest.html
// (and their -ar.html Arabic counterparts, where they exist)
//
// Include with a plain <script src="quran-picker.js"></script> - no
// build step, no modules. Everything lives under the global
// QuranPicker object so it can't clash with each page's own variables
// or function names.
//
// This module only touches elements it's told about via the option
// objects passed in below, so each app keeps its own element ids,
// markup, and wording (including language) - nothing here is
// hardcoded to one app's structure or text.
// =====================================================================

const QuranPicker = (function () {

    // =====================================================================
    // Metadata loading (app_quran_metadata.xml -> {suras, juzs, pages})
    // =====================================================================

    async function loadMetadataXML(url) {
        url = url || 'app_quran_metadata.xml';
        const response = await fetch(url);
        if (!response.ok) {
            throw new Error('Could not fetch ' + url + ' (HTTP ' + response.status + ')');
        }
        const text = await response.text();
        const xmlDoc = new DOMParser().parseFromString(text, 'text/xml');

        const metadata = { suras: [], juzs: [], pages: [] };

        xmlDoc.querySelectorAll('sura').forEach(sura => {
            metadata.suras.push({
                index: parseInt(sura.getAttribute('index')),
                name: sura.getAttribute('name'),
                ayas: sura.hasAttribute('ayas') ? parseInt(sura.getAttribute('ayas')) : undefined,
                start: sura.hasAttribute('start') ? parseInt(sura.getAttribute('start')) : undefined
            });
        });
        xmlDoc.querySelectorAll('juz').forEach(juz => {
            metadata.juzs.push({
                index: parseInt(juz.getAttribute('index')),
                sura: parseInt(juz.getAttribute('sura')),
                aya: parseInt(juz.getAttribute('aya'))
            });
        });
        xmlDoc.querySelectorAll('page').forEach(page => {
            metadata.pages.push({
                index: parseInt(page.getAttribute('index')),
                sura: parseInt(page.getAttribute('sura')),
                aya: parseInt(page.getAttribute('aya'))
            });
        });

        // Defensive sort - the ranges below assume ascending sura/aya order.
        metadata.suras.sort((a, b) => a.index - b.index);
        metadata.juzs.sort((a, b) => a.sura - b.sura || a.aya - b.aya);
        metadata.pages.sort((a, b) => a.sura - b.sura || a.aya - b.aya);

        return metadata;
    }

    // Binary search (assumes the list is sorted ascending by sura/aya).
    function findRangeIndex(list, sura, aya) {
        let lo = 0, hi = list.length - 1, result = 1;
        while (lo <= hi) {
            const mid = (lo + hi) >> 1;
            const item = list[mid];
            if (sura > item.sura || (sura === item.sura && aya >= item.aya)) {
                result = item.index;
                lo = mid + 1;
            } else {
                hi = mid - 1;
            }
        }
        return result;
    }

    function findJuz(metadata, sura, aya) { return findRangeIndex(metadata.juzs, sura, aya); }
    function findPage(metadata, sura, aya) { return findRangeIndex(metadata.pages, sura, aya); }

    // =====================================================================
    // Loading indicator (animated dots on elements with class "loading-dots")
    // =====================================================================

    let loadingDotsInterval = null;
    let loadingDotsCount = 0;

    function tickLoadingDots() {
        loadingDotsCount = (loadingDotsCount % 3) + 1;
        const dots = '.'.repeat(loadingDotsCount);
        document.querySelectorAll('.loading-dots').forEach(el => { el.textContent = dots; });
    }

    function startLoadingAnimation() {
        if (loadingDotsInterval) return;
        tickLoadingDots();
        loadingDotsInterval = setInterval(tickLoadingDots, 500);
    }

    function stopLoadingAnimation() {
        if (loadingDotsInterval) {
            clearInterval(loadingDotsInterval);
            loadingDotsInterval = null;
        }
    }

    // =====================================================================
    // Select-all checkbox wiring
    // =====================================================================

    // Wires a "select all" checkbox to a group of checkboxes sharing
    // itemClass, keeping the "select all" box in sync when items are
    // toggled individually. Safe to call even if allId isn't on the page.
    function wireSelectAll(allId, itemClass) {
        const allBox = document.getElementById(allId);
        if (!allBox) return;
        allBox.addEventListener('change', () => {
            document.querySelectorAll('.' + itemClass).forEach(cb => { cb.checked = allBox.checked; });
        });
        document.addEventListener('change', (e) => {
            if (e.target.classList.contains(itemClass)) {
                const all = document.querySelectorAll('.' + itemClass);
                const checked = document.querySelectorAll('.' + itemClass + ':checked');
                allBox.checked = (all.length === checked.length);
            }
        });
    }

    // =====================================================================
    // Populate the Surah / Juz checkbox lists
    // =====================================================================

    // opts:
    //   surahListId, juzListId  - ids of the containers to fill (default 'surah-list'/'juz-list')
    //   surahClass, juzClass    - class for each checkbox (default 'surah-cb'/'juz-cb')
    //   surahLabelHTML(sura)    - returns the HTML to put after the checkbox for a surah (optional)
    //   juzLabelHTML(juzNumber) - returns the HTML to put after the checkbox for a juz (optional)
    //   startEmpty              - true to begin with nothing ticked (everything is ticked otherwise)
    //
    // The label-building callbacks let each app keep its own exact
    // wording and language - this module never hardcodes any text.
    function populateSurahAndJuzLists(metadata, opts) {
        opts = opts || {};
        const surahClass = opts.surahClass || 'surah-cb';
        const juzClass = opts.juzClass || 'juz-cb';
        const checked = opts.startEmpty ? '' : ' checked';

        const surahList = document.getElementById(opts.surahListId || 'surah-list');
        if (surahList) {
            surahList.innerHTML = '';
            metadata.suras.forEach(sura => {
                const label = document.createElement('label');
                const inner = opts.surahLabelHTML
                    ? opts.surahLabelHTML(sura)
                    : ('<span>' + sura.index + '. ' + sura.name + '</span>');
                label.innerHTML = '<input type="checkbox" class="' + surahClass + '" value="' + sura.index + '"' + checked + '>' + inner;
                surahList.appendChild(label);
            });
        }

        const juzList = document.getElementById(opts.juzListId || 'juz-list');
        if (juzList) {
            juzList.innerHTML = '';
            for (let i = 1; i <= 30; i++) {
                const label = document.createElement('label');
                const inner = opts.juzLabelHTML ? opts.juzLabelHTML(i) : ('<span>Juz ' + i + '</span>');
                label.innerHTML = '<input type="checkbox" class="' + juzClass + '" value="' + i + '"' + checked + '>' + inner;
                juzList.appendChild(label);
            }
        }
    }

    // =====================================================================
    // Page range parsing/validation
    // =====================================================================

    // Parses text like "1-10,15,450-500".
    // Returns: null if the text is blank (meaning "no restriction"),
    // undefined if the text is present but invalid, or an array of page
    // numbers if valid. Language-independent - no strings to translate.
    function parsePageRange(rangeText) {
        // The Arabic comma works the same as the ordinary one.
        rangeText = (rangeText || '').replace(/،/g, ',').trim();
        if (rangeText === '') return null;

        // Only digits, commas, dashes and whitespace are allowed.
        if (/[^0-9,\-\s]/.test(rangeText)) return undefined;

        const pages = new Set();
        for (let part of rangeText.split(',')) {
            part = part.trim();
            if (part === '') continue;

            if (part.includes('-')) {
                const rangeParts = part.split('-');
                if (rangeParts.length !== 2) return undefined;
                const startStr = rangeParts[0].trim(), endStr = rangeParts[1].trim();
                if (!/^[0-9]+$/.test(startStr) || !/^[0-9]+$/.test(endStr)) return undefined;
                const start = parseInt(startStr), end = parseInt(endStr);
                if (start < 1 || end > 604 || start > end) return undefined;
                for (let i = start; i <= end; i++) pages.add(i);
            } else {
                if (!/^[0-9]+$/.test(part)) return undefined;
                const page = parseInt(part);
                if (page < 1 || page > 604) return undefined;
                pages.add(page);
            }
        }

        if (pages.size === 0) return undefined;
        return Array.from(pages);
    }

    // =====================================================================
    // Core picker UI wiring (tabs, portion-type toggle, page-range field,
    // select-all boxes)
    // =====================================================================

    function wireTabs() {
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
                document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
                btn.classList.add('active');
                const panel = document.getElementById('tab-' + btn.dataset.tab);
                if (panel) panel.classList.add('active');
            });
        });
    }

    function wirePortionType(opts) {
        if (opts.portionTypeName) {
            document.querySelectorAll('input[name="' + opts.portionTypeName + '"]').forEach(radio => {
                radio.addEventListener('change', (e) => {
                    const box = document.getElementById(opts.filterOptionsId || 'filter-options');
                    if (box) box.style.display = (e.target.value === 'select') ? 'block' : 'none';
                });
            });
        }
    }

    // opts:
    //   portionTypeName   - name of the "entire Quran / select portion" radio group.
    //                       Omit this if the app always shows the tabs with no such
    //                       toggle (e.g. commonphrase.html).
    //   filterOptionsId   - id of the box to show/hide on portion-type change
    //                       (only used if portionTypeName is given; default 'filter-options')
    //   pageRangeId       - id of the page-range text input (default 'page-range')
    //   pageRangeErrorId  - id of the element to show/hide on invalid input (default 'page-range-error')
    //   surahSelectAllId, surahClass, juzSelectAllId, juzClass - as elsewhere in this module
    function wireCorePickerUI(opts) {
        opts = opts || {};
        const pageRangeId = opts.pageRangeId || 'page-range';
        const pageRangeErrorId = opts.pageRangeErrorId || 'page-range-error';
        const surahClass = opts.surahClass || 'surah-cb';
        const juzClass = opts.juzClass || 'juz-cb';

        wireTabs();
        wirePortionType(opts);

        const pageRangeInput = document.getElementById(pageRangeId);
        const pageRangeError = document.getElementById(pageRangeErrorId);
        if (pageRangeInput) {
            pageRangeInput.addEventListener('input', () => {
                // Don't validate while the person is still typing (e.g.
                // mid-way through "5-10") - just clear any existing error.
                if (pageRangeError) pageRangeError.style.display = 'none';
            });
            pageRangeInput.addEventListener('blur', (e) => {
                const pages = parsePageRange(e.target.value);
                if (pageRangeError) pageRangeError.style.display = (pages === undefined) ? 'block' : 'none';
            });
        }

        wireSelectAll(opts.surahSelectAllId || 'surah-select-all', surahClass);
        wireSelectAll(opts.juzSelectAllId || 'juz-select-all', juzClass);
    }

    // =====================================================================
    // Filtering a list of records by the current Surah/Juz/Page selection
    // =====================================================================

    // sourceArray: array of records, each with .sura, .juz, and .page fields.
    // opts:
    //   portionTypeName - as above; omit if there's no "entire Quran" toggle
    //   surahClass, juzClass, pageRangeId - as above
    // Returns [] if the current tab's selection is empty/invalid (caller
    // is expected to validate the page-range field separately before
    // calling this, same as the existing apps already do).
    function getFilteredByPortion(sourceArray, opts) {
        opts = opts || {};
        const surahClass = opts.surahClass || 'surah-cb';
        const juzClass = opts.juzClass || 'juz-cb';
        const pageRangeId = opts.pageRangeId || 'page-range';

        if (opts.portionTypeName) {
            const portionType = document.querySelector('input[name="' + opts.portionTypeName + '"]:checked');
            if (portionType && portionType.value === 'entire') return sourceArray;
        }

        const activeTabBtn = document.querySelector('.tab-btn.active');
        const activeTab = activeTabBtn ? activeTabBtn.dataset.tab : null;

        if (activeTab === 'surah') {
            const selected = new Set(Array.from(document.querySelectorAll('.' + surahClass + ':checked')).map(cb => parseInt(cb.value)));
            if (selected.size === 0) return [];
            return sourceArray.filter(item => selected.has(item.sura));
        } else if (activeTab === 'juz') {
            const selected = new Set(Array.from(document.querySelectorAll('.' + juzClass + ':checked')).map(cb => parseInt(cb.value)));
            if (selected.size === 0) return [];
            return sourceArray.filter(item => selected.has(item.juz));
        } else if (activeTab === 'page') {
            const pages = parsePageRange(document.getElementById(pageRangeId).value);
            if (pages === undefined) return [];
            if (pages === null) return sourceArray;
            const pageSet = new Set(pages);
            return sourceArray.filter(item => pageSet.has(item.page));
        }

        return sourceArray;
    }

    // =====================================================================
    // The portion selector: Juz, Surah, and Page or ayah
    // =====================================================================
    //
    // A page takes part by calling wirePortionSelector() in place of
    // wireCorePickerUI(). Pages that don't are not affected by anything here.
    //
    // Two parts, so that a page with its own selector (the planner) can use
    // the rules without the rest:
    //   portionRules(metadata)     - which ticks go together, and reading
    //                                typed pages and ayahs. Touches no page.
    //   wirePortionSelector(opts)  - the tabs, ticks and "Chosen" line.

    // "1–10", "١-١٠" and "1-10" are all read the same way.
    function tidyRangeText(text) {
        return (text || '').replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d))
            .replace(/[–—]/g, '-').replace(/،/g, ',').trim();
    }

    // [1, 2, 3, 30] -> [[1, 3], [30, 30]]
    function toRanges(numbers) {
        const ranges = [];
        numbers.forEach(n => {
            const last = ranges[ranges.length - 1];
            if (last && last[1] === n - 1) last[1] = n; else ranges.push([n, n]);
        });
        return ranges;
    }

    // Ayahs are counted from 0 (al-Fatihah 1) to 6235 (an-Nas 6) in here.
    function portionRules(metadata) {
        const suras = metadata.suras;
        const lastSura = suras[suras.length - 1];
        const total = lastSura.start + lastSura.ayas;

        // The place of an ayah, or -1 if there is no such ayah.
        function place(sura, aya) {
            const s = suras[sura - 1];
            return (s && aya >= 1 && aya <= s.ayas) ? s.start + aya - 1 : -1;
        }

        // Where each surah, juz and page begins and ends: spans.juz[30] = [from, to]
        function spansOf(list) {
            const spans = {};
            list.forEach((item, i) => {
                const next = list[i + 1];
                spans[item.index] = [place(item.sura, item.aya), (next ? place(next.sura, next.aya) : total) - 1];
            });
            return spans;
        }
        const spans = {
            surah: spansOf(suras.map(s => ({ index: s.index, sura: s.index, aya: 1 }))),
            juz: spansOf(metadata.juzs),
            page: spansOf(metadata.pages)
        };

        // ---------- Ticks that go together ----------
        // ticks: { suras: [numbers], juzs: [numbers] }

        // The surahs that share any ayah with a juz, and the other way round.
        function touching(kind, number) {
            const other = spans[kind === 'juz' ? 'surah' : 'juz'], span = spans[kind][number];
            return Object.keys(other).map(Number).filter(n => other[n][0] <= span[1] && other[n][1] >= span[0]);
        }
        const touches = { surah: {}, juz: {} };
        ['surah', 'juz'].forEach(kind => Object.keys(spans[kind]).forEach(n => { touches[kind][n] = touching(kind, n); }));

        function toLists(sets) {
            const sorted = set => Array.from(set).sort((a, b) => a - b);
            return { suras: sorted(sets.surah), juzs: sorted(sets.juz) };
        }

        // Also ticks every surah that lies completely inside the ticked juz,
        // and every juz that lies completely inside the ticked surahs.
        function fillTicks(ticks) {
            const sets = { surah: new Set(ticks.suras), juz: new Set(ticks.juzs) };
            [['juz', 'surah'], ['surah', 'juz']].forEach(pair => {
                Object.keys(touches[pair[1]]).forEach(n => {
                    if (touches[pair[1]][n].every(m => sets[pair[0]].has(m))) sets[pair[1]].add(Number(n));
                });
            });
            return toLists(sets);
        }

        // Ticks or unticks some juz or surahs, and returns the new ticks for both.
        //   Ticking also ticks whatever is now completely covered (fillTicks).
        //   Unticking also unticks everything in the other list that shares any
        //   ayah with it: without Juz 2, al-Baqarah is unticked completely.
        // kind: 'juz' or 'surah'. numbers: what the person tapped.
        function setTicks(ticks, kind, numbers, on) {
            const sets = { surah: new Set(ticks.suras), juz: new Set(ticks.juzs) };
            if (on) {
                numbers.forEach(n => sets[kind].add(n));
                return fillTicks(toLists(sets));
            }
            numbers.forEach(n => {
                sets[kind].delete(n);
                touches[kind][n].forEach(m => sets[kind === 'juz' ? 'surah' : 'juz'].delete(m));
            });
            return toLists(sets);
        }

        // ---------- Typed pages and ayahs ----------

        // As parsePageRange, with any kind of dash. Two numbers with only a
        // space between them are more likely a mistake than one number.
        function parsePages(text) {
            text = tidyRangeText(text);
            return /\d\s+\d/.test(text) ? undefined : parsePageRange(text);
        }

        // Reads "2:142-252, 2:1-3:20, 18, 36-38", where a number alone means a
        // whole surah. Returns null if blank, undefined if invalid, or
        // [[from, to], ...].
        function parseAyahs(text) {
            text = tidyRangeText(text);
            if (text === '') return null;
            const ranges = [];
            for (let piece of text.split(',')) {
                if (/\d\s+\d/.test(piece)) return undefined;
                piece = piece.replace(/\s+/g, '');
                if (piece === '') continue;
                const m = piece.match(/^(\d+)(?::(\d+))?(?:-(?:(\d+):)?(\d+))?$/);
                if (!m) return undefined;
                const s1 = Number(m[1]);
                let from, to;
                if (m[2] === undefined) {
                    if (m[3] !== undefined) return undefined;
                    const s2 = suras[(m[4] === undefined ? s1 : Number(m[4])) - 1];
                    from = place(s1, 1);
                    to = s2 ? place(s2.index, s2.ayas) : -1;
                } else {
                    from = place(s1, Number(m[2]));
                    to = m[4] === undefined ? from : place(m[3] === undefined ? s1 : Number(m[3]), Number(m[4]));
                }
                if (from < 0 || to < from) return undefined;
                ranges.push([from, to]);
            }
            return ranges.length ? ranges : undefined;
        }

        // One flag for each ayah that is in any of these [from, to] ranges.
        function flagsOf(ranges) {
            const flags = new Uint8Array(total);
            ranges.forEach(r => flags.fill(1, r[0], r[1] + 1));
            return flags;
        }

        // The same ticks without naming anything twice: only Surah 2 for
        // al-Baqarah, not also Juz 2, which is part of it. fillTicks undoes this.
        function shortTicks(ticks) {
            const covered = (span, flags) => flags.subarray(span[0], span[1] + 1).every(on => on);
            const flagsFor = (kind, numbers) => flagsOf(numbers.map(n => spans[kind][n]));
            const inJuzs = flagsFor('juz', ticks.juzs);
            const suraNumbers = ticks.suras.filter(n => !covered(spans.surah[n], inJuzs));
            const inSuras = flagsFor('surah', suraNumbers);
            return { suras: suraNumbers, juzs: ticks.juzs.filter(n => !covered(spans.juz[n], inSuras)) };
        }

        // How much of its page each ayah fills, by its number of words.
        // texts: [{ sura, aya, text }, ...] for the whole Qur'an, with one
        // entry for each ayah or for each word.
        function pageSizes(texts) {
            const words = new Array(total).fill(0), sizes = new Array(total);
            texts.forEach(x => {
                const i = place(x.sura, x.aya);
                if (i >= 0) words[i] += x.text.trim().split(/\s+/).length;
            });
            Object.values(spans.page).forEach(span => {
                let all = 0;
                for (let i = span[0]; i <= span[1]; i++) all += words[i];
                for (let i = span[0]; i <= span[1]; i++) sizes[i] = words[i] / all;
            });
            return sizes;
        }

        return { place, spans, pageSizes, fillTicks, setTicks, shortTicks, parsePages, parseAyahs, flagsOf };
    }

    const SELECTOR_STRINGS = {
        en: {
            entire: "Entire Qur'an", comma: ', ',
            juz: 'Juz {x}', juzs: 'Juz {x}', surah: 'Surah {x}', surahs: 'Surah {x}', page: 'Page {x}', pages: 'Pages {x}',
            count: { one: '{n} page', other: '{n} pages' },
            chosen: 'Chosen: {x}', nothing: 'Nothing chosen yet',
            pageError: 'Invalid range. Pages go from 1 to 604.',
            ayahError: 'Invalid ayahs. Write them like 2:142-252.',
            needChoice: 'Choose a juz, surah, page or ayah first.',
            tooSmall: 'This portion is too small to make a question. Choose a larger one.'
        },
        ar: {
            entire: 'القرآن كاملًا', comma: '، ',
            juz: 'الجزء {x}', juzs: 'الأجزاء {x}', surah: 'سورة {x}', surahs: 'السور {x}', page: 'الصفحة {x}', pages: 'الصفحات {x}',
            count: { one: 'صفحة واحدة', two: 'صفحتان', few: '{n} صفحات', many: '{n} صفحة', other: '{n} صفحة' },
            chosen: 'المختار: {x}', nothing: 'لم تختر شيئًا بعد',
            pageError: 'نطاق غير صالح. الصفحات من 1 إلى 604.',
            ayahError: 'آيات غير صالحة. اكتبها هكذا: \u20662:142-252\u2069',
            needChoice: 'اختر جزءًا أو سورة أو صفحة أو آية أولًا.',
            tooSmall: 'المقدار المختار أصغر من أن يكوّن سؤالًا. اختر مقدارًا أكبر.'
        }
    };

    // Call once when the page opens; the lists are filled in by ready() when
    // the data has loaded.
    //
    // There is one selection, as in the planner: everything ticked or typed in
    // any tab is added together, and nothing counts twice. The tabs are only
    // different ways of looking at it.
    //
    // The page needs the same elements as for wireCorePickerUI (tabs "juz",
    // "surah" and "page", their lists and select-all boxes, #page-range), plus:
    //   #ayah-range, #ayah-range-error  - the box for typed ayahs
    //   #portion-chosen                 - where the "Chosen" line goes
    // and the class "juz-grid" on the juz list. PORTION_FIELDS covers all of
    // it for createSettingsStore.
    //
    // opts:
    //   lang            - 'en' (default) or 'ar'
    //   portionTypeName - as in wireCorePickerUI
    //   surahLabelHTML  - as in populateSurahAndJuzLists (optional)
    //   pageRangeId, pageRangeErrorId, filterOptionsId - only if the ids differ
    //
    // Returns:
    //   ready(metadata, settingsStore, texts) - fills the lists, and restores the
    //                  ticks. texts: as in pageSizes above, for the "Chosen" line.
    //   problem()    - '' if something valid is chosen, otherwise what to tell the
    //                  person. Also marks a box that is typed wrongly.
    //   chosen()     - a function (sura, aya) that says whether an ayah is chosen
    //   describe()   - the choice in words, such as "Juz 1–3, 30"
    //   isEntire()   - whether the whole Qur'an is chosen
    //   text         - the wording above, for tooSmall
    function wirePortionSelector(opts) {
        opts = opts || {};
        const text = SELECTOR_STRINGS[opts.lang === 'ar' ? 'ar' : 'en'];
        const byId = id => document.getElementById(id);
        const boxes = {
            page: { input: byId(opts.pageRangeId || 'page-range'), error: byId(opts.pageRangeErrorId || 'page-range-error'), message: text.pageError },
            ayah: { input: byId('ayah-range'), error: byId('ayah-range-error'), message: text.ayahError }
        };
        const selectAll = { surah: byId('surah-select-all'), juz: byId('juz-select-all') };
        const line = byId('portion-chosen');
        const listOf = { surah: 'suras', juz: 'juzs' };
        let rules = null, suras = [], ticks = { suras: [], juzs: [] }, sizes = [];

        const checkboxes = kind => Array.from(document.querySelectorAll('.' + kind + '-cb'));

        function isEntire() {
            const type = opts.portionTypeName && document.querySelector('input[name="' + opts.portionTypeName + '"]:checked');
            return !!type && type.value === 'entire';
        }

        function showTicks() {
            ['surah', 'juz'].forEach(kind => {
                const on = new Set(ticks[listOf[kind]]), all = checkboxes(kind);
                all.forEach(cb => { cb.checked = on.has(Number(cb.value)); });
                selectAll[kind].checked = on.size === all.length;
            });
        }

        // What is typed: null if blank, undefined if invalid.
        const typedPages = () => rules.parsePages(boxes.page.input.value);
        const typedAyahs = () => rules.parseAyahs(boxes.ayah.input.value);

        function showError(name, wrong) {
            boxes[name].error.textContent = wrong ? boxes[name].message : '';
            boxes[name].error.style.display = wrong ? 'block' : 'none';
        }
        function checkTyped() {
            const wrongPages = typedPages() === undefined, wrongAyahs = typedAyahs() === undefined;
            showError('page', wrongPages);
            showError('ayah', wrongAyahs);
            return wrongPages ? boxes.page.message : wrongAyahs ? boxes.ayah.message : '';
        }

        // Everything chosen in any tab, as one flag for each ayah.
        function selected() {
            return rules.flagsOf([].concat(
                ticks.juzs.map(n => rules.spans.juz[n]),
                ticks.suras.map(n => rules.spans.surah[n]),
                (typedPages() || []).map(n => rules.spans.page[n]),
                typedAyahs() || []
            ));
        }

        // Ranges read from left to right in Arabic too.
        const ltr = x => opts.lang === 'ar' ? '\u2066' + x + '\u2069' : x;
        const rangeText = r => r[0] === r[1] ? String(r[0]) : ltr(r[0] + '–' + r[1]);
        const say = (one, many, numbers) => {
            const list = toRanges(numbers);
            return text[numbers.length === 1 ? one : many].replace('{x}', list.map(rangeText).join(text.comma));
        };

        // "2:142–252", "2:5–3:20", or "Surah 36" for a whole surah.
        function ayahText(range) {
            const at = i => suras.filter(s => s.start <= i).pop();
            const a = at(range[0]), b = at(range[1]);
            const from = range[0] - a.start + 1, to = range[1] - b.start + 1;
            if (from === 1 && to === b.ayas) return say('surah', 'surahs', a === b ? [a.index] : suras.slice(a.index - 1, b.index).map(s => s.index));
            return ltr(a.index + ':' + from + (range[0] === range[1] ? '' : '–' + (a === b ? '' : b.index + ':') + to));
        }

        function describe() {
            if (isEntire() || selected().every(on => on)) return text.entire;
            const named = rules.shortTicks(ticks), pages = (typedPages() || []).sort((a, b) => a - b), parts = [];
            if (named.juzs.length) parts.push(say('juz', 'juzs', named.juzs));
            // The mark keeps an Arabic name from pulling what follows it out of place.
            if (named.suras.length === 1) parts.push(text.surah.replace('{x}', suras[named.suras[0] - 1].name + (opts.lang === 'ar' ? '' : '\u200E')));
            else if (named.suras.length) parts.push(say('surah', 'surahs', named.suras));
            if (pages.length) parts.push(say('page', 'pages', pages));
            return parts.concat((typedAyahs() || []).map(ayahText)).join(text.comma);
        }

        // The size and its rounding, and leaving out a long list, are as in the planner.
        function showLine() {
            if (!rules) return;
            const pages = selected().reduce((sum, on, i) => on ? sum + sizes[i] : sum, 0);
            const size = pluralize(pages >= 10 ? Math.round(pages) : Math.round(pages * 10) / 10 || 0.1, text.count, opts.lang);
            const what = describe();
            line.textContent = pages ? text.chosen.replace('{x}', what.length <= 60 ? what + ' · ' + size : size) : text.nothing;
        }

        function ready(metadata, settingsStore, texts) {
            rules = portionRules(metadata);
            sizes = rules.pageSizes(texts);
            suras = metadata.suras;
            populateSurahAndJuzLists(metadata, {
                startEmpty: true,
                surahLabelHTML: opts.surahLabelHTML || (sura => '<span>' + sura.index + '. <span class="arabic-name" dir="rtl">' + sura.name + '</span></span>'),
                // The number is all there is to see; the box is announced as "Juz 5".
                juzLabelHTML: n => '<span>' + n + '</span>'
            });
            checkboxes('juz').forEach(cb => cb.setAttribute('aria-label', text.juz.replace('{x}', cb.value)));
            if (settingsStore) settingsStore.restoreLists();
            const ticked = kind => checkboxes(kind).filter(cb => cb.checked).map(cb => Number(cb.value));
            ticks = rules.fillTicks({ suras: ticked('surah'), juzs: ticked('juz') });
            showTicks();
            Object.values(selectAll).forEach(box => { box.disabled = false; });
            showLine();
        }

        function problem() {
            if (isEntire()) return '';
            const wrong = checkTyped();
            if (wrong) {
                // The box may be in a tab that isn't open.
                document.querySelector('.tab-btn[data-tab="page"]').click();
                return wrong;
            }
            return selected().some(on => on) ? '' : text.needChoice;
        }

        function chosen() {
            if (isEntire()) return () => true;
            const flags = selected();
            return (sura, aya) => flags[rules.place(sura, aya)] === 1;
        }

        wireTabs();
        wirePortionType(opts);
        // Nothing to tick until the lists are there.
        Object.values(selectAll).forEach(box => { box.disabled = !rules; });

        document.addEventListener('change', e => {
            if (!rules) return;
            ['surah', 'juz'].forEach(kind => {
                const all = e.target === selectAll[kind];
                if (!all && !e.target.classList.contains(kind + '-cb')) return;
                const numbers = all ? checkboxes(kind).map(cb => Number(cb.value)) : [Number(e.target.value)];
                ticks = rules.setTicks(ticks, kind, numbers, e.target.checked);
                showTicks();
                showLine();
            });
        });
        ['page', 'ayah'].forEach(name => {
            // Not judged while the person is still typing, such as at "5-".
            boxes[name].input.addEventListener('input', () => { showError(name, false); showLine(); });
            boxes[name].input.addEventListener('blur', () => {
                if (rules) showError(name, (name === 'page' ? typedPages() : typedAyahs()) === undefined);
            });
        });

        return { ready, problem, chosen, describe, isEntire, text };
    }

    // Settings saved before everything chosen was added together. Only the open
    // tab counted then, so only its ticks or pages are kept: nothing left over
    // in another tab suddenly counts. A full list was not a choice, because the
    // lists used to begin fully ticked: that becomes the entire Qur'an.
    const PORTION_VERSION = 2;

    function updateOldPortion(settings) {
        const tab = settings.activeTab;
        const some = (key, all) => Array.isArray(settings[key]) && settings[key].length > 0 && settings[key].length < all ? settings[key] : [];
        const kept = {
            selectedSurahs: tab === 'surah' ? some('selectedSurahs', 114) : [],
            selectedJuzs: tab === 'juz' ? some('selectedJuzs', 30) : [],
            pageRange: tab === 'page' ? settings.pageRange || '' : '',
            ayahRange: tab === 'page' ? settings.ayahRange || '' : ''
        };
        const any = Object.values(kept).some(x => x.length > 0);
        const updated = Object.assign({}, settings, kept, { portionType: any ? settings.portionType || 'select' : 'entire' });
        if (!any) delete updated.activeTab;
        return updated;
    }

    // =====================================================================
    // Generic settings persistence (save/restore a settings panel to
    // localStorage under a storage key of the caller's choosing)
    // =====================================================================

    // fields: array of descriptors, each one of:
    //   { key, type: 'checkbox', id }
    //   { key, type: 'text', id }
    //   { key, type: 'radioGroup', name }
    //   { key, type: 'checkboxGroup', class }
    //   { key, type: 'segment', id, attr } - a .segment-btn row (id = the row,
    //                             attr = the data-* name that tells its buttons apart)
    //   { type: 'activeTab' }   - remembers which .tab-btn/.tab-panel pair is active
    //
    // Any element that doesn't exist on the page is silently skipped, so
    // the same field list can be reused on a page that only has some of
    // the fields (or given a different field list per app entirely).
    //
    // Each app must be given its own, distinct storageKey - sharing one
    // key across apps would mean their saved settings overwrite each
    // other.
    function createSettingsStore(storageKey, fields) {

        function save() {
            const settings = {};
            fields.forEach(field => {
                if (field.type === 'checkbox') {
                    const el = document.getElementById(field.id);
                    if (el) settings[field.key] = el.checked;
                } else if (field.type === 'text') {
                    const el = document.getElementById(field.id);
                    if (el) settings[field.key] = el.value;
                } else if (field.type === 'radioGroup') {
                    const checked = document.querySelector('input[name="' + field.name + '"]:checked');
                    if (checked) settings[field.key] = checked.value;
                } else if (field.type === 'checkboxGroup') {
                    const boxes = document.querySelectorAll('.' + field.class);
                    if (boxes.length > 0) {
                        settings[field.key] = Array.from(boxes).filter(cb => cb.checked).map(cb => cb.value);
                    }
                } else if (field.type === 'segment') {
                    const active = document.querySelector('#' + field.id + ' .segment-btn.active');
                    if (active) settings[field.key] = active.dataset[field.attr];
                } else if (field.type === 'activeTab') {
                    const activeBtn = document.querySelector('.tab-btn.active');
                    if (activeBtn) settings.activeTab = activeBtn.dataset.tab;
                }
            });
            if (settings.ayahRange !== undefined) settings.portionVersion = PORTION_VERSION;
            try {
                localStorage.setItem(storageKey, JSON.stringify(settings));
            } catch (e) {
                console.warn('Could not save settings to localStorage.', e);
            }
        }

        function load() {
            try {
                const raw = localStorage.getItem(storageKey);
                const settings = raw ? JSON.parse(raw) : null;
                const old = settings && Array.isArray(settings.selectedSurahs) && settings.portionVersion !== PORTION_VERSION;
                return old && document.getElementById('ayah-range') ? updateOldPortion(settings) : settings;
            } catch (e) {
                return null;
            }
        }

        // Applies previously-saved settings to whichever relevant elements
        // currently exist in the DOM. Safe to call more than once (e.g.
        // once early, and again after a checkbox list has been populated).
        function apply(settings) {
            if (!settings) return;

            fields.forEach(field => {
                if (field.type === 'checkbox') {
                    const el = document.getElementById(field.id);
                    if (el && typeof settings[field.key] === 'boolean') el.checked = settings[field.key];
                } else if (field.type === 'text') {
                    const el = document.getElementById(field.id);
                    if (el && typeof settings[field.key] === 'string') el.value = settings[field.key];
                } else if (field.type === 'radioGroup') {
                    if (typeof settings[field.key] === 'string') {
                        document.querySelectorAll('input[name="' + field.name + '"]').forEach(r => {
                            r.checked = (r.value === settings[field.key]);
                        });
                    }
                } else if (field.type === 'checkboxGroup') {
                    const boxes = document.querySelectorAll('.' + field.class);
                    if (boxes.length > 0 && Array.isArray(settings[field.key])) {
                        const wanted = new Set(settings[field.key]);
                        boxes.forEach(cb => { cb.checked = wanted.has(cb.value); });
                    }
                } else if (field.type === 'segment') {
                    // A real click, so the page updates whatever depends on the choice.
                    document.querySelectorAll('#' + field.id + ' .segment-btn').forEach(b => {
                        if (b.dataset[field.attr] === settings[field.key] && !b.classList.contains('active')) b.click();
                    });
                } else if (field.type === 'activeTab') {
                    if (typeof settings.activeTab === 'string') {
                        document.querySelectorAll('.tab-btn').forEach(b => b.classList.toggle('active', b.dataset.tab === settings.activeTab));
                        document.querySelectorAll('.tab-panel').forEach(p => p.classList.toggle('active', p.id === 'tab-' + settings.activeTab));
                    }
                }
            });
        }

        // Restores the last visit's settings. Call once when the page opens
        // (after its own listeners are wired), then restoreLists() once the
        // surah and juz lists have been filled in - only the lists, so
        // anything the person changed while the data loaded is kept.
        function restore() {
            const settings = load();
            if (!settings) return;
            apply(settings);
            // Let the page show/hide whatever depends on these choices.
            fields.forEach(field => {
                let el = null;
                if (field.type === 'checkbox') el = document.getElementById(field.id);
                else if (field.type === 'radioGroup') el = document.querySelector('input[name="' + field.name + '"]:checked');
                if (el) el.dispatchEvent(new Event('change', { bubbles: true }));
            });
        }

        function restoreLists() {
            const settings = load();
            if (!settings) return;
            const lists = {};
            fields.forEach(field => { if (field.type === 'checkboxGroup') lists[field.key] = settings[field.key]; });
            apply(lists);
            [['surah-select-all', 'surah-cb'], ['juz-select-all', 'juz-cb']].forEach(pair => {
                const all = document.getElementById(pair[0]);
                if (all) all.checked = !document.querySelector('.' + pair[1] + ':not(:checked)');
            });
        }

        return { save, load, apply, restore, restoreLists };
    }

    // The fields every app's portion picker has, for createSettingsStore.
    const PORTION_FIELDS = [
        { key: 'portionType', type: 'radioGroup', name: 'portion-type' },
        { type: 'activeTab' },
        { key: 'selectedSurahs', type: 'checkboxGroup', class: 'surah-cb' },
        { key: 'selectedJuzs', type: 'checkboxGroup', class: 'juz-cb' },
        { key: 'pageRange', type: 'text', id: 'page-range' },
        { key: 'ayahRange', type: 'text', id: 'ayah-range' }    // only on pages that use wirePortionSelector
    ];

    // =====================================================================
    // Pluralisation
    // =====================================================================
    //
    // Arabic has six grammatical number categories (zero/one/two/few/many/
    // other), not just singular/plural - "3 things" and "15 things" need
    // different noun forms, not just a different digit. Rather than
    // reimplementing Arabic numeral agreement by hand, this uses the
    // browser's built-in Intl.PluralRules, which already encodes each
    // language's real CLDR plural rules.
    //
    // forms: an object with any of zero/one/two/few/many/other - only
    // 'other' is required, since CLDR guarantees every count falls back to
    // it (English only ever produces 'one'/'other'). Include '{n}' in a
    // form wherever the count itself should be shown.
    function pluralize(count, forms, lang) {
        lang = (lang === 'ar') ? 'ar' : 'en';
        let category;
        try {
            category = new Intl.PluralRules(lang).select(count);
        } catch (e) {
            category = (count === 1) ? 'one' : 'other';
        }
        const template = (forms[category] !== undefined) ? forms[category] : forms.other;
        return template.replace('{n}', count);
    }

    // =====================================================================
    // Theme
    // =====================================================================
    //
    // One shared localStorage key across all apps, so the choice carries
    // over between them. 'gold' is the default and needs no [data-theme]
    // attribute at all - see styles.css for what each theme name maps to.
    //
    // Each app's <head> also has its own small inline script that applies
    // the saved theme immediately, before the page paints - the functions
    // here only handle applying a NEW choice after the page has already
    // loaded (i.e. a click on one of the side menu's theme buttons).

    const THEME_STORAGE_KEY = 'quranTester:theme';
    const THEME_ORDER = ['gold', 'plain-light', 'plain-dark'];

    function getCurrentTheme() {
        try {
            return localStorage.getItem(THEME_STORAGE_KEY) || 'gold';
        } catch (e) {
            return 'gold';
        }
    }

    function applyTheme(theme) {
        if (theme === 'gold') {
            document.documentElement.removeAttribute('data-theme');
        } else {
            document.documentElement.setAttribute('data-theme', theme);
        }
    }

    function setTheme(theme) {
        applyTheme(theme);
        try {
            localStorage.setItem(THEME_STORAGE_KEY, theme);
        } catch (e) {
            console.warn('Could not save theme choice to localStorage.', e);
        }
    }

    // =====================================================================
    // Quick access (the short row at the top of the home pages)
    // =====================================================================
    //
    // Every app with a star first, then the last three opened that have no
    // star. wireSideMenu() below notes each app as it opens, however the
    // person got there (home page, side menu, a link, the Android app).
    // Both languages share one list, kept on the device only.
    //
    // A home page takes part by putting data-quick="app id" and
    // data-quick-name="name for the row" on the link that opens each app.
    // Nothing about the apps themselves is listed here.

    const QUICK_KEY = 'quranTester:quickAccess';
    const QUICK_RECENT_MAX = 3;

    const QUICK_STRINGS = {
        en: {
            star: 'Keep {name} in Quick access',
            added: 'Starred. It will stay in Quick access at the top.',
            removed: 'Star removed.'
        },
        ar: {
            star: 'إبقاء {name} في الوصول السريع',
            added: 'أُضيفت النجمة. سيبقى في الوصول السريع أعلى الصفحة.',
            removed: 'أُزيلت النجمة.'
        }
    };

    const STAR_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.2l2.7 5.6 6.1.8-4.5 4.2 1.1 6.1-5.4-3-5.4 3 1.1-6.1L3.2 9.6l6.1-.8z"/></svg>';

    // recent: last opened first. stars: in the order they were given.
    // shown: the row as it last looked, so apps can keep their places.
    function loadQuick() {
        let saved = null;
        try { saved = JSON.parse(localStorage.getItem(QUICK_KEY)); } catch (e) { /* start empty */ }
        const list = name => (saved && Array.isArray(saved[name]))
            ? saved[name].filter(id => typeof id === 'string') : [];
        return { recent: list('recent'), stars: list('stars'), shown: list('shown') };
    }

    function saveQuick(data) {
        try { localStorage.setItem(QUICK_KEY, JSON.stringify(data)); } catch (e) { /* only a convenience */ }
    }

    function noteAppOpened(id) {
        const data = loadQuick();
        if (data.recent[0] === id) return;
        data.recent = [id].concat(data.recent.filter(other => other !== id)).slice(0, 20);
        saveQuick(data);
    }

    // Which apps the row shows, in order. A recent app keeps its place for
    // as long as it is shown; a new one takes the place of the one that left.
    function pickQuick(data, known) {
        const stars = data.stars.filter(id => known.includes(id));
        const recent = data.recent.filter(id => known.includes(id) && !stars.includes(id)).slice(0, QUICK_RECENT_MAX);
        const places = new Array(QUICK_RECENT_MAX).fill(null);
        data.shown.filter(id => !stars.includes(id)).forEach((id, i) => {
            if (i < QUICK_RECENT_MAX && recent.includes(id)) places[i] = id;
        });
        recent.filter(id => !places.includes(id)).forEach(id => { places[places.indexOf(null)] = id; });
        return stars.concat(places.filter(id => id !== null));
    }

    // Fills the row in the box with this id (hidden while there is nothing
    // to show) and adds the stars to the page.
    function wireQuickAccess(boxId, lang) {
        const strings = QUICK_STRINGS[lang === 'ar' ? 'ar' : 'en'];
        const box = document.getElementById(boxId);
        const row = box.querySelector('.quick-row');
        const links = Array.from(document.querySelectorAll('a[data-quick]'));
        const known = links.map(link => link.dataset.quick);
        const starButtons = [];
        let data = loadQuick();

        const note = document.createElement('div');
        note.className = 'quick-note';
        note.setAttribute('role', 'status');
        document.body.appendChild(note);
        let noteTimer = null;
        function say(text) {
            note.textContent = text;
            note.classList.add('open');
            clearTimeout(noteTimer);
            noteTimer = setTimeout(() => note.classList.remove('open'), 3500);
        }

        function render() {
            const ids = pickQuick(data, known);
            if (ids.join() !== data.shown.join()) {
                data.shown = ids;
                saveQuick(data);
            }
            row.textContent = '';
            ids.forEach(id => {
                const source = links[known.indexOf(id)];
                const link = document.createElement('a');
                link.href = source.getAttribute('href');
                if (data.stars.includes(id)) link.innerHTML = STAR_SVG;
                // "Common Phrase · Online" goes on two lines, without the dot.
                source.dataset.quickName.split(' · ').forEach(part => {
                    const line = document.createElement('span');
                    line.textContent = part;
                    link.append(line, ' ');
                });
                row.appendChild(link);
            });
            box.hidden = ids.length === 0;
            starButtons.forEach(button => {
                button.setAttribute('aria-pressed', String(data.stars.includes(button.dataset.star)));
            });
        }

        function toggleStar(button) {
            const id = button.dataset.star;
            data = loadQuick();
            if (data.stars.includes(id)) {
                data.stars = data.stars.filter(other => other !== id);
                // Its old place was among the stars, not the recent apps.
                data.shown = data.shown.filter(other => other !== id);
                say(strings.removed);
            } else {
                data.stars.push(id);
                say(strings.added);
            }
            saveQuick(data);
            // The row above may appear, go or change height: keep the star
            // under the person's finger.
            const before = button.getBoundingClientRect().top;
            render();
            window.scrollBy({ top: button.getBoundingClientRect().top - before, behavior: 'instant' });
        }

        // An app with one way in has its star beside its name. One with two
        // (one device, online) has a star on each button.
        links.forEach(link => {
            const button = document.createElement('button');
            button.type = 'button';
            button.className = 'quick-star';
            button.dataset.star = link.dataset.quick;
            button.setAttribute('aria-label', strings.star.replace('{name}', link.dataset.quickName));
            button.innerHTML = STAR_SVG;
            button.addEventListener('click', () => toggleStar(button));
            starButtons.push(button);

            const entry = link.closest('.app-entry');
            if (entry.querySelectorAll('a[data-quick]').length === 1) {
                entry.querySelector('.app-name').appendChild(button);
            } else {
                const pair = document.createElement('span');
                pair.className = 'quick-pair';
                link.replaceWith(pair);
                pair.append(link, button);
            }
        });

        render();
        // Going back can show this page as it was left, without loading it again.
        window.addEventListener('pageshow', e => {
            if (e.persisted) { data = loadQuick(); render(); }
        });
    }

    // =====================================================================
    // Side menu (theme, language switch, app list, GitHub link)
    // =====================================================================
    //
    // One shared component, injected into every page via wireSideMenu().
    // Editing APPS below is the only change needed to add a new app to the
    // menu everywhere at once.

    const REPO_URL = 'https://github.com/QVCoding/HifdhArena';

    // The homepage's filename per language - used for the Home link (from
    // any page) and, when currentAppId is 'home', for the language switch.
    const HOME_FILES = { en: 'index.html', ar: 'index-ar.html' };

    // The About page, linked at the bottom of the menu. Its currentAppId is 'about'.
    const ABOUT_FILES = { en: 'about.html', ar: 'about-ar.html' };

    // One entry per app, in the order the menu shows them. An app with more
    // than one version opens up in the menu to show them; one with a single
    // version is a plain link. Each version's id is what its page passes to
    // wireSideMenu(), and en/ar are its files. The Arabic-only app (irab) has
    // the same file for both, so it is listed in both languages but never
    // offers a language switch. A version with no "ar" is English only: it
    // isn't listed in the Arabic menu and offers no language switch.
    const APPS = [
        { name: { en: 'Hifdh Planner', ar: 'مخطّط الحفظ' }, versions: [
            { id: 'planner', kind: 'solo', en: 'planner.html', ar: 'planner-ar.html' }
        ] },
        { name: { en: 'Smallest Phrase', ar: 'أقصر عبارة' }, versions: [
            { id: 'minimaltest', kind: 'solo', en: 'minimaltest.html', ar: 'minimaltest-ar.html' },
            { id: 'minimaltest-competitive', kind: 'oneDevice', en: 'minimaltest-competitive.html', ar: 'minimaltest-competitive-ar.html' },
            { id: 'minimaltest-online', kind: 'online', en: 'minimaltest-online.html', ar: 'minimaltest-online-ar.html' }
        ] },
        { name: { en: 'Common Phrase', ar: 'العبارة المشتركة' }, versions: [
            { id: 'commonphrase', kind: 'solo', en: 'commonphrase.html', ar: 'commonphrase-ar.html' },
            { id: 'commonphrase-competitive', kind: 'oneDevice', en: 'commonphrase-competitive.html', ar: 'commonphrase-competitive-ar.html' },
            { id: 'commonphrase-online', kind: 'online', en: 'commonphrase-online.html', ar: 'commonphrase-online-ar.html' }
        ] },
        { name: { en: 'Occurrence Tester', ar: 'اختبار مواضع تكرار العبارات' }, versions: [
            { id: 'occurrencetest', kind: 'solo', en: 'occurrencetest.html', ar: 'occurrencetest-ar.html' }
        ] },
        { name: { en: 'Which Comes First?', ar: 'أيّهما يأتي أولًا؟' }, versions: [
            { id: 'phraseorder-competitive', kind: 'oneDevice', en: 'phraseorder-competitive.html', ar: 'phraseorder-competitive-ar.html' },
            { id: 'phraseorder-online', kind: 'online', en: 'phraseorder-online.html', ar: 'phraseorder-online-ar.html' }
        ] },
        { name: { en: 'Left or Right?', ar: 'يمين أم يسار؟' }, versions: [
            { id: 'leftright-competitive', kind: 'oneDevice', en: 'leftright-competitive.html', ar: 'leftright-competitive-ar.html' },
            { id: 'leftright-online', kind: 'online', en: 'leftright-online.html', ar: 'leftright-online-ar.html' }
        ] },
        { name: { en: 'Tap the Spot', ar: 'حدّد الموضع' }, versions: [
            { id: 'tapthespot', kind: 'solo', en: 'tapthespot.html', ar: 'tapthespot-ar.html' },
            { id: 'tapthespot-online', kind: 'online', en: 'tapthespot-online.html', ar: 'tapthespot-online-ar.html' }
        ] },
        { name: { en: 'From the Meaning' }, versions: [
            { id: 'meaningtest', kind: 'solo', en: 'meaningtest.html' },
            { id: 'meaningtest-competitive', kind: 'oneDevice', en: 'meaningtest-competitive.html' },
            { id: 'meaningtest-online', kind: 'online', en: 'meaningtest-online.html' }
        ] },
        { name: { en: 'Page Shape', ar: 'شكل الصفحة' }, versions: [
            { id: 'pageshape', kind: 'solo', en: 'pageshape.html', ar: 'pageshape-ar.html' },
            { id: 'pageshape-competitive', kind: 'oneDevice', en: 'pageshape-competitive.html', ar: 'pageshape-competitive-ar.html' },
            { id: 'pageshape-online', kind: 'online', en: 'pageshape-online.html', ar: 'pageshape-online-ar.html' }
        ] },
        { name: { en: "I'rab Tester", ar: 'اختبار الإعراب كلمة كلمة' }, versions: [
            { id: 'irab', kind: 'solo', en: 'irab.html', ar: 'irab.html' }
        ] }
    ];

    // Theme button text, per menu language. Language names themselves
    // ("English"/"العربية") are shown the same way regardless of which
    // page you're on - that's their own name in each language, not
    // something to translate.
    const THEME_LABELS_BY_LANG = {
        en: { gold: 'Gold', 'plain-light': 'Light', 'plain-dark': 'Dark' },
        ar: { gold: 'ذهبي', 'plain-light': 'فاتح', 'plain-dark': 'داكن' }
    };
    const LANGUAGE_NAMES = { en: 'English', ar: 'العربية' };

    const SIDE_MENU_STRINGS = {
        en: { menuLabel: 'Menu', close: 'Close', theme: 'Theme', apps: 'Apps', home: 'Home', solo: 'Solo', oneDevice: 'One Device', online: 'Online', about: 'About' },
        ar: { menuLabel: 'القائمة', close: 'إغلاق', theme: 'المظهر', apps: 'التطبيقات', home: 'الرئيسية', solo: 'فردي', oneDevice: 'جهاز واحد', online: 'عبر الإنترنت', about: 'عن التطبيقات' }
    };

    // currentAppId must match one of the version ids in APPS above. lang is 'en' or 'ar'.
    function wireSideMenu(currentAppId, lang) {
        lang = (lang === 'ar') ? 'ar' : 'en';
        const strings = SIDE_MENU_STRINGS[lang];
        const themeLabels = THEME_LABELS_BY_LANG[lang];
        const currentApp = APPS.flatMap(app => app.versions).find(v => v.id === currentAppId);

        if (currentAppId !== 'home' && currentAppId !== 'about') noteAppOpened(currentAppId);

        const toggleBtn = document.createElement('button');
        toggleBtn.type = 'button';
        toggleBtn.className = 'side-menu-toggle';
        toggleBtn.setAttribute('aria-label', strings.menuLabel);
        toggleBtn.innerHTML = '&#9776;';

        const overlay = document.createElement('div');
        overlay.className = 'side-menu-overlay';

        const panel = document.createElement('div');
        panel.className = 'side-menu-panel';

        let html = '';
        html += '<button type="button" class="side-menu-close" aria-label="' + strings.close + '">&times;</button>';

        html += '<div class="side-menu-section" style="text-align: center;">';
        if (currentAppId === 'home') {
            html += '<span class="side-menu-toggle-btn active" style="display: inline-block; padding: 6px 18px; font-size: 12px;">' + strings.home + '</span>';
        } else {
            html += '<a class="side-menu-toggle-btn" style="display: inline-block; padding: 6px 18px; font-size: 12px;" href="' + HOME_FILES[lang] + '">' + strings.home + '</a>';
        }
        html += '</div>';

        html += '<div class="side-menu-section">';
        html += '<div class="side-menu-heading" style="text-align: center;">' + strings.theme + '</div>';
        html += '<div class="side-menu-theme-row">';
        THEME_ORDER.forEach(theme => {
            html += '<button type="button" class="side-menu-toggle-btn" data-theme-choice="' + theme + '">' + themeLabels[theme] + '</button>';
        });
        html += '</div></div>';

        // Only offer a language switch if there are actually two distinct
        // files to switch between - either this app (via APPS), or the
        // homepage itself (via HOME_FILES). Both boxes always read
        // "English"/"العربية" regardless of the current page's language -
        // the current one is shown as a plain (non-clickable) box, the
        // other as a link to switch.
        const langFiles = (currentAppId === 'home')
            ? HOME_FILES
            : (currentAppId === 'about') ? ABOUT_FILES
            : (currentApp && currentApp.ar && currentApp.en !== currentApp.ar) ? currentApp : null;

        if (langFiles) {
            html += '<div class="side-menu-section">';
            html += '<div class="side-menu-lang-row">';
            ['en', 'ar'].forEach(l => {
                if (l === lang) {
                    html += '<span class="side-menu-toggle-btn active">' + LANGUAGE_NAMES[l] + '</span>';
                } else {
                    html += '<a class="side-menu-toggle-btn" href="' + langFiles[l] + '">' + LANGUAGE_NAMES[l] + '</a>';
                }
            });
            html += '</div></div>';
        }

        html += '<div class="side-menu-section">';
        html += '<div class="side-menu-heading">' + strings.apps + '</div>';
        html += '<ul class="side-menu-list">';
        function menuItem(version, label) {
            if (version.id === currentAppId) {
                return '<li class="current"><span aria-current="page">' + label + '</span></li>';
            }
            return '<li><a href="' + version[lang] + '">' + label + '</a></li>';
        }
        APPS.forEach(app => {
            const versions = app.versions.filter(version => version[lang]);
            if (versions.length === 0) return;
            if (versions.length === 1) {
                html += menuItem(versions[0], app.name[lang]);
                return;
            }
            // The app you are in starts open.
            const isCurrent = versions.includes(currentApp);
            html += '<li class="side-menu-group' + (isCurrent ? ' current-group' : '') + '"><details' + (isCurrent ? ' open' : '') + '>';
            html += '<summary>' + app.name[lang] + '</summary>';
            html += '<ul class="side-menu-sublist">';
            versions.forEach(version => { html += menuItem(version, strings[version.kind]); });
            html += '</ul></details></li>';
        });
        html += '</ul></div>';

        if (currentAppId !== 'about') {
            html += '<a class="side-menu-github" href="' + ABOUT_FILES[lang] + '">' + strings.about + '</a>';
        }
        html += '<a class="side-menu-github" href="' + REPO_URL + '" target="_blank" rel="noopener">GitHub &#8599;</a>';

        panel.innerHTML = html;

        document.body.appendChild(toggleBtn);
        document.body.appendChild(overlay);
        document.body.appendChild(panel);

        function reflectActiveTheme() {
            const current = getCurrentTheme();
            panel.querySelectorAll('[data-theme-choice]').forEach(btn => {
                btn.classList.toggle('active', btn.dataset.themeChoice === current);
            });
        }

        // Scrolls the menu (never the page) just enough to show all of this.
        function showInPanel(element) {
            const box = panel.getBoundingClientRect();
            const item = element.getBoundingClientRect();
            if (item.bottom > box.bottom) panel.scrollTop += item.bottom - box.bottom + 12;
            else if (item.top < box.top) panel.scrollTop -= box.top - item.top + 12;
        }

        // Opening one app closes the others.
        const groups = Array.from(panel.querySelectorAll('.side-menu-group > details'));
        groups.forEach(group => {
            group.addEventListener('toggle', () => {
                if (!group.open) return;
                groups.forEach(other => { if (other !== group) other.open = false; });
                showInPanel(group);
            });
        });

        function openMenu() {
            const current = panel.querySelector('.current-group, .side-menu-list > .current');
            if (current) showInPanel(current);
            panel.classList.add('open');
            overlay.classList.add('open');
            reflectActiveTheme();
        }
        function closeMenu() {
            panel.classList.remove('open');
            overlay.classList.remove('open');
        }

        // Switching language keeps the end of the address (#...), where the
        // planner's private links hold the plan they open.
        const languageLink = panel.querySelector('.side-menu-lang-row a');
        if (languageLink) {
            const keepHash = () => { languageLink.hash = location.hash; };
            keepHash();
            window.addEventListener('hashchange', keepHash);
            toggleBtn.addEventListener('click', keepHash);
        }

        toggleBtn.addEventListener('click', openMenu);
        overlay.addEventListener('click', closeMenu);
        panel.querySelector('.side-menu-close').addEventListener('click', closeMenu);
        document.addEventListener('keydown', e => { if (e.key === 'Escape') closeMenu(); });

        panel.querySelectorAll('[data-theme-choice]').forEach(btn => {
            btn.addEventListener('click', () => {
                setTheme(btn.dataset.themeChoice);
                reflectActiveTheme();
            });
        });
    }

    return {
        loadMetadataXML,
        findJuz,
        findPage,
        startLoadingAnimation,
        stopLoadingAnimation,
        wireSelectAll,
        populateSurahAndJuzLists,
        parsePageRange,
        wireCorePickerUI,
        getFilteredByPortion,
        portionRules,
        wirePortionSelector,
        createSettingsStore,
        PORTION_FIELDS,
        pluralize,
        wireSideMenu,
        wireQuickAccess
    };

})();
