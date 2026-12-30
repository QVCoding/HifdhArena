/* =====================================================================
   Hifdh Arena - the parts of the mushaf shared by mushaf.html and planner.html
   =====================================================================
   Mushaf.Log    what was read in the mushaf, and which tasks of the plan it completes.
                 The mushaf page only writes this log. The planner is the only page that
                 changes the plan: it reads the log and ticks what is complete.
                 It is kept by ayah, so it counts the same in every print.
   Mushaf.Files  the prints there are, their files (fonts and page layout), from the
                 website or from GitHub, and the copies downloaded onto the device.

   Nothing here needs the page to have any particular layout. The planner still
   works if this file is missing.
   ===================================================================== */

const Mushaf = (function () {
    const LOG_KEY = 'quranTester:mushaf';             // what was read, and the last place
    const FILES_KEY = 'quranTester:mushaf-files';     // the print in use, and whether it is read online
    const KEEP_DAYS = 120, MOST = 5000;               // how much of the log is kept
    const SECONDS = { min: 5, max: 600 };

    function load(key) {
        try { const x = JSON.parse(localStorage.getItem(key)); return x && typeof x === 'object' ? x : {}; } catch (e) { return {}; }
    }
    function save(key, value) {
        try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch (e) { return false; }
    }

    // The mushaf settings of a plan. They are kept with the plan's display settings, so
    // they are in its backups and on its other devices. count: today | any | none.
    function settings(plan) {
        const x = plan && plan.cfg && plan.cfg.show && plan.cfg.show.mushaf || {};
        return {
            on: x.on !== false,
            secs: x.secs >= SECONDS.min && x.secs <= SECONDS.max ? Math.round(x.secs) : 30,
            count: ['today', 'any', 'none'].includes(x.count) ? x.count : 'today'
        };
    }

    // =================================================================
    // What was read
    // =================================================================
    // Ayahs are numbered by their place in the Quran, from 0 to 6235. Every page read is kept
    // as its first and last ayah, because pages start differently in different prints.
    // reads:      [day, first, last, words hidden (0/1), counts anywhere in the plan (0/1), time]
    // memorised:  [day, time] for each "I've memorised this"
    // from:       { "20817rev": time } when a task was unticked by hand. What was read
    //             before that no longer counts for it.
    // marks:      [day, first, last, 0 revision / 1 khatmah, read (1) or not (0), counts anywhere (0/1), time]
    //             for each page marked, or taken back, by hand. Taking a page back cancels
    //             what was counted for it until then.
    // undone:     [day, part] of ticked tasks that had a page taken back, for the planner to untick.
    // place:      [first, last] ayah of the last page open.   off: the person asked to hide the mushaf.
    const Log = (function () {
        const isNumber = n => typeof n === 'number' && isFinite(n);
        function get() {
            const x = load(LOG_KEY), list = (v, size) => Array.isArray(v) ? v.filter(r => Array.isArray(r) && r.length === size && r.every(isNumber)) : [];
            const from = {}, place = list([x.place], 2)[0];
            if (x.from && typeof x.from === 'object') Object.keys(x.from).forEach(k => { if (isNumber(x.from[k])) from[k] = x.from[k]; });
            return { place: place && place[0] >= 0 && place[1] < 6236 && place[0] <= place[1] ? place : null, seen: x.seen === true, off: x.off === true, reads: list(x.reads, 6), memorised: list(x.memorised, 2), marks: list(x.marks, 7), undone: Array.isArray(x.undone) ? x.undone.filter(u => Array.isArray(u) && isNumber(u[0]) && ['rec', 'rev', 'kh'].includes(u[1])) : [], from: from };
        }
        // Changes the log. Read again each time, as another tab may have changed it.
        function change(work) {
            const log = get();
            work(log);
            const newest = log.reads.concat(log.marks).reduce((n, r) => Math.max(n, r[0]), 0);
            log.marks = log.marks.filter(r => r[0] > newest - KEEP_DAYS).slice(-MOST);
            log.reads = log.reads.filter(r => r[0] > newest - KEEP_DAYS).slice(-MOST);
            log.memorised = log.memorised.slice(-50);
            const keys = Object.keys(log.from);
            if (keys.length > 200) keys.sort((a, b) => log.from[a] - log.from[b]).slice(0, keys.length - 200).forEach(k => { delete log.from[k]; });
            return save(LOG_KEY, log);
        }

        // page: the first and last ayah of the page read.
        function read(day, page, hidden, any) {
            return change(log => {
                const same = log.reads.find(r => r[0] === day && r[1] === page[0] && r[2] === page[1] && r[3] === (hidden ? 1 : 0));
                if (same) { log.reads.splice(log.reads.indexOf(same), 1); any = any || same[4]; }
                log.reads.push([day, page[0], page[1], hidden ? 1 : 0, any ? 1 : 0, Date.now()]);
            });
        }
        function memorised(day, on) {
            return change(log => {
                log.memorised = log.memorised.filter(m => m[0] !== day);
                if (on) log.memorised.push([day, Date.now()]);
            });
        }

        // The pages a list of ayah ranges is on. pageOf gives the page of an ayah.
        function pagesOf(ranges, pageOf) {
            const pages = new Set();
            ranges.forEach(r => { for (let n = pageOf(r[0]); n <= pageOf(r[1]); n++) pages.add(n); });
            return Array.from(pages);
        }
        // The part of some ranges that is on a page.
        const within = (ranges, page) => ranges.map(r => [Math.max(r[0], page[0]), Math.min(r[1], page[1])]).filter(r => r[0] <= r[1]);
        // Whether two days are in the same round of revision or khatmah.
        function sameRound(plan, p, a, b) {
            const list = plan.rounds && Array.isArray(plan.rounds[p]) ? plan.rounds[p] : [];
            const at = day => { let n = -1; list.forEach((r, i) => { if (Math.min(r.s, r.f === undefined ? r.s : r.f) <= day) n = i; }); return n; };
            return at(a) >= 0 && at(a) === at(b);
        }
        // The ayahs of a task that have been read.
        // Reading with the words hidden counts for revision and not for khatmah.
        // Memorising is never counted this way.
        function ayahsRead(plan, p, day, log) {
            const item = plan.days[day] && plan.days[day][p], found = new Set();
            if (!item || p === 'mem') return found;
            const after = log.from[day + p] || 0, back = new Map();
            const covers = (on, any) => on === day || any && p !== 'rec' && sameRound(plan, p, on, day);
            const each = (page, work) => within(item.r, page).forEach(r => { for (let i = r[0]; i <= r[1]; i++) work(i); });
            const counts = (page, time) => { if (time > after) each(page, i => { if (time > (back.get(i) || 0)) found.add(i); }); };
            const marks = log.marks.filter(m => m[3] === (p === 'kh' ? 1 : 0) && covers(m[0], m[5]));
            marks.forEach(m => { if (!m[4]) each([m[1], m[2]], i => back.set(i, Math.max(back.get(i) || 0, m[6]))); });
            marks.forEach(m => { if (m[4]) counts([m[1], m[2]], m[6]); });
            log.reads.forEach(r => { if (!(p === 'kh' && r[3]) && covers(r[0], r[4])) counts([r[1], r[2]], r[5]); });
            return found;
        }
        const all = (ranges, found) => ranges.every(r => { for (let i = r[0]; i <= r[1]; i++) if (!found.has(i)) return false; return true; });
        // How much of a task has been read: { pages, read }, both lists of pages, by the print
        // that pageOf is for. A page is read once all of the task's ayahs on it are.
        function progress(plan, p, day, pageOf, log) {
            const item = plan.days[day] && plan.days[day][p], pages = item ? pagesOf(item.r, pageOf) : [];
            if (!pages.length || p === 'mem') return { pages: pages, read: [] };
            const found = ayahsRead(plan, p, day, log || get()), missing = new Set();
            item.r.forEach(r => { for (let i = r[0]; i <= r[1]; i++) if (!found.has(i)) missing.add(pageOf(i)); });
            return { pages: pages, read: pages.filter(n => !missing.has(n)) };
        }
        // Whether a task counts as done here: ticked, and not waiting to be unticked.
        function ticked(plan, p, day, log) {
            return plan.days[day][p].st === 1 && !log.undone.some(u => u[0] === day && u[1] === p);
        }
        // The tasks that marking a page by hand is for: { rev: [days and parts], kh: [...] }.
        // Today's come first. Others only count if pages count anywhere in the plan.
        function markable(plan, day, page, any) {
            const has = (d, p) => { const item = plan.days[d] && plan.days[d][p]; return !!item && item.st < 2 && within(item.r, page).length > 0; };
            const find = (today, p) => {
                const now = today.filter(x => has(day, x)).map(x => ({ day: day, p: x }));
                if (now.length || !any) return now;
                return Object.keys(plan.days).map(Number).filter(d => has(d, p) && (d > day || plan.days[d][p].st === 0) && sameRound(plan, p, day, d)).map(d => ({ day: d, p: p }));
            };
            return { rev: find(['rec', 'rev'], 'rev'), kh: find(['kh'], 'kh') };
        }
        function isRead(plan, tasks, page) {
            const log = get();
            return tasks.length > 0 && tasks.every(x => ticked(plan, x.p, x.day, log) || all(within(plan.days[x.day][x.p].r, page), ayahsRead(plan, x.p, x.day, log)));
        }
        // Marks a page as read, or takes it back. kind: rev | kh, tasks: from markable.
        // Taking back one page of a ticked task leaves the rest of it read.
        function mark(plan, kind, tasks, day, page, on, any) {
            return change(log => {
                const time = Date.now(), kh = kind === 'kh' ? 1 : 0;
                const set = (a, b, read) => {
                    if (a > b) return;
                    log.marks = log.marks.filter(m => !(m[0] === day && m[1] === a && m[2] === b && m[3] === kh));
                    log.marks.push([day, a, b, kh, read ? 1 : 0, any ? 1 : 0, time]);
                };
                if (!on) tasks.filter(x => ticked(plan, x.p, x.day, log)).forEach(x => {
                    plan.days[x.day][x.p].r.forEach(r => { set(r[0], Math.min(r[1], page[0] - 1), true); set(Math.max(r[0], page[1] + 1), r[1], true); });
                    log.undone.push([x.day, x.p]);
                });
                set(page[0], page[1], on);
            });
        }
        // The tasks that are not ticked but are complete, as { day, p }.
        function complete(plan) {
            const log = get(), out = [];
            if (!log.reads.length && !log.memorised.length && !log.marks.length) return out;
            const days = new Set(log.reads.concat(log.memorised, log.marks).map(r => r[0])), any = log.reads.some(r => r[4]) || log.marks.some(m => m[5]);
            Object.keys(plan.days).map(Number).filter(day => any || days.has(day)).sort((a, b) => a - b).forEach(day => {
                ['mem', 'rec', 'rev', 'kh'].forEach(p => {
                    const item = plan.days[day][p];
                    if (!item || item.st !== 0 || !item.r.length) return;
                    if (p === 'mem') {
                        if (log.memorised.some(m => m[0] === day && m[1] > (log.from[day + p] || 0))) out.push({ day: day, p: p });
                        return;
                    }
                    if (all(item.r, ayahsRead(plan, p, day, log))) out.push({ day: day, p: p });
                });
            });
            return out;
        }

        return {
            KEY: LOG_KEY, get, read, memorised, progress, complete, pagesOf, ticked, markable, isRead, mark,
            undoneSeen: () => change(log => { log.undone = []; }),
            place: page => change(log => { log.place = page; }),
            seen: () => change(log => { log.seen = true; }),
            off: on => change(log => { log.off = on; }),
            unticked: (day, p) => change(log => { log.from[day + p] = Date.now(); if (p === 'mem') log.memorised = log.memorised.filter(m => m[0] !== day); }),
            // For a new plan. The last place is kept.
            clear: () => change(log => { log.reads = []; log.memorised = []; log.marks = []; log.undone = []; log.from = {}; log.off = false; })
        };
    })();

    // =================================================================
    // The prints, and their files
    // =================================================================
    // Each folder (mushaf-1405 and so on) has:
    //   pages.json   the first ayah and the lines of every page
    //   00.bin       the font for surah headings and the basmala
    //   01.bin ...   the fonts of ten pages each, one after the other
    //
    // On the website they come from the website. The Android app leaves these folders out
    // of itself, so there they come from the same folders on GitHub.
    const Files = (function () {
        // folder: its files. The two 1441 mushafs share theirs, as its fonts hold their own colours.
        // em: how wide a line is, compared with the 1405. mb: the size of the folder.
        const FOLDERS = { 1405: { mb: 48, em: 1 }, 1421: { mb: 98, em: 1.105 }, 1441: { mb: 51, em: 1.14, colours: true } };
        const PRINTS = [
            { id: '1405', folder: '1405', name: 'Madinah 1405', note: 'The older print', ar: { name: 'مصحف المدينة 1405هـ', note: 'الطبعة القديمة' } },
            { id: '1421', folder: '1421', name: 'Madinah 1421', note: 'The print after the 1405', ar: { name: 'مصحف المدينة 1421هـ', note: 'الطبعة التي تلت طبعة 1405هـ' } },
            { id: '1441', folder: '1441', name: 'Madinah 1441', note: 'The newest print', ar: { name: 'مصحف المدينة 1441هـ', note: 'أحدث طبعة' } },
            { id: '1441-tajweed', folder: '1441', name: 'Madinah 1441 with tajweed', note: 'The newest print, with the tajweed rules in colour', tajweed: true, ar: { name: 'مصحف المدينة 1441هـ بالتجويد', note: 'أحدث طبعة، مع تلوين أحكام التجويد' } }
        ];
        PRINTS.forEach(p => Object.assign(p, FOLDERS[p.folder]));
        const PACKS = 62, AT_ONCE = 3, TRIES = 5;
        const HERE = 'mushaf-', GITHUB = 'https://raw.githubusercontent.com/QVCoding/HifdhArena/main/mushaf-';
        const inApp = !!window.HifdhApp;
        const wait = ms => new Promise(done => setTimeout(done, ms));
        const packName = n => String(n).padStart(2, '0');

        // ---------- The print in use ----------
        function print() { const id = load(FILES_KEY).print; return PRINTS.find(p => p.id === id) || null; }
        // online: read without downloading. A print that is neither online nor downloaded
        // is offered again.
        const isOnline = () => load(FILES_KEY).online === true;
        function use(id, online) { return save(FILES_KEY, id ? { print: id, online: online === true } : {}); }

        // ---------- The copies on this device ----------
        // Kept as "1405/pages", "1405/00", "1405/01" and so on.
        let opened = null;
        function open() {
            if (!opened) {
                opened = new Promise((done, fail) => {
                    const ask = indexedDB.open('hifdhArena-mushaf', 2);
                    ask.onupgradeneeded = () => {
                        Array.from(ask.result.objectStoreNames).forEach(name => ask.result.deleteObjectStore(name));
                        ask.result.createObjectStore('files');
                    };
                    ask.onsuccess = () => { ask.result.onversionchange = () => { ask.result.close(); opened = null; }; done(ask.result); };
                    ask.onerror = () => fail(ask.error);
                });
                opened.catch(() => { opened = null; });
            }
            return opened;
        }
        async function store(mode, work) {
            const db = await open();
            return new Promise((done, fail) => {
                const t = db.transaction('files', mode), ask = work(t.objectStore('files'));
                t.oncomplete = () => done(ask.result);
                t.onabort = t.onerror = () => fail(t.error || ask.error);
            });
        }
        const kept = async key => { try { return await store('readonly', s => s.get(key)); } catch (e) { return undefined; } };
        const keep = async (key, value) => { try { await store('readwrite', s => s.put(value, key)); } catch (e) { e.full = true; throw e; } };
        async function keys() { try { return (await store('readonly', s => s.getAllKeys())).map(String); } catch (e) { return []; } }

        // ---------- Fetching ----------
        let base = inApp ? GITHUB : HERE;
        async function fetchFile(name, stop) {
            const cut = new AbortController(), timer = setTimeout(() => cut.abort(), 90000);
            if (stop) { if (stop.aborted) cut.abort(); stop.addEventListener('abort', () => cut.abort()); }
            try {
                // A copy kept by the browser as well would take the space twice.
                let answer = await fetch(base + name, { signal: cut.signal, cache: stop ? 'no-store' : 'default' });
                // A copy of the site without this folder.
                if (answer.status === 404 && base === HERE) { base = GITHUB; answer = await fetch(base + name, { signal: cut.signal }); }
                if (!answer.ok) { const error = new Error('HTTP ' + answer.status); error.status = answer.status; throw error; }
                return await answer.arrayBuffer();
            } finally { clearTimeout(timer); }
        }

        const layouts = {};
        function pagesIn(folder) {
            if (!layouts[folder]) {
                const ready = layouts[folder] = (async () => {
                    const usable = text => { try { const x = JSON.parse(text); return x.v === 1 && x.pages.length === 604 && x.first.length === 604 && x.packs.length === PACKS ? x : null; } catch (e) { return null; } };
                    const saved = usable(await kept(folder + '/pages'));
                    if (saved) return saved;
                    const found = usable(new TextDecoder().decode(await fetchFile(folder + '/pages.json')));
                    if (!found) throw new Error('pages.json is not complete');
                    return found;
                })();
                ready.catch(() => { if (layouts[folder] === ready) delete layouts[folder]; });
            }
            return layouts[folder];
        }
        // Whether a pack is whole: the right length, with a font where each one should start.
        function whole(buffer, lengths) {
            if (!(buffer instanceof ArrayBuffer) || buffer.byteLength !== lengths.reduce((a, b) => a + b, 0)) return false;
            const view = new DataView(buffer);
            let at = 0;
            return lengths.every(n => { const good = view.getUint32(at) === 0x774F4632; at += n; return good; });     // "wOF2"
        }
        // stop: given while downloading, and then the pack is kept.
        async function loadPack(folder, n, stop) {
            const data = await pagesIn(folder), lengths = data.packs[n].slice(1), key = folder + '/' + packName(n), saved = await kept(key);
            if (whole(saved, lengths)) return saved;
            const buffer = await fetchFile(folder + '/' + data.packs[n][0], stop);
            if (!whole(buffer, lengths)) throw new Error(data.packs[n][0] + ' is not complete');
            if (stop && !stop.aborted) await keep(key, buffer);
            return buffer;
        }
        const loading = new Map();      // packs being used, or on their way
        function pack(folder, n) {
            const key = folder + '/' + n;
            if (loading.has(key)) { const p = loading.get(key); loading.delete(key); loading.set(key, p); return p; }
            const p = loadPack(folder, n);
            loading.set(key, p);
            p.catch(() => { if (loading.get(key) === p) loading.delete(key); });
            if (loading.size > 4) loading.delete(loading.keys().next().value);
            return p;
        }
        // The font of a page. Page 0 is the font for headings.
        async function font(folder, page) {
            const n = page ? Math.ceil(page / 10) : 0, data = await pagesIn(folder), buffer = await pack(folder, n), lengths = data.packs[n].slice(1), k = page ? (page - 1) % 10 : 0;
            const from = lengths.slice(0, k).reduce((a, b) => a + b, 0);
            return buffer.slice(from, from + lengths[k]);
        }

        // ---------- Downloading ----------
        // One at a time. Carries on from where it stopped: packs already here are not fetched again.
        const state = { folder: '', running: false, have: 0, all: PACKS, problem: '' };      // problem: '' | internet | space
        let listener = null, stopper = null;
        function tell() { if (listener) listener(state); }
        function note(error) { state.problem = error.full ? 'space' : 'internet'; }
        // What is on this device: { 1405: { have, all, done }, ... }
        async function have() {
            const here = await keys(), out = {};
            Object.keys(FOLDERS).forEach(folder => {
                const n = here.filter(k => k.startsWith(folder + '/') && /\/\d\d$/.test(k)).length;
                out[folder] = { have: n, all: PACKS, done: n === PACKS && here.includes(folder + '/pages') };
            });
            return out;
        }
        // Returns whether all of it is here.
        async function download(folder) {
            if (state.running) return false;
            Object.assign(state, { folder: folder, running: true, have: 0, problem: '' });
            const stop = (stopper = new AbortController()).signal;
            tell();
            try {
                if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
                const data = await pagesIn(folder);
                if (!stop.aborted) await keep(folder + '/pages', JSON.stringify(data));
                const here = await keys(), todo = data.packs.map((x, n) => n).filter(n => !here.includes(folder + '/' + packName(n)));
                state.have = PACKS - todo.length;
                tell();
                const worker = async () => {
                    while (todo.length && !stop.aborted && !state.problem) {
                        const n = todo.shift();
                        for (let tries = 1; ; tries++) {
                            try { await loadPack(folder, n, stop); break; } catch (e) {
                                if (stop.aborted || state.problem) return;
                                if (e.full || tries === TRIES || navigator.onLine === false) { note(e); return; }
                                // GitHub asks for a pause (429) when there are many downloads at once.
                                await Promise.race([wait(e.status === 429 ? 20000 * tries : 1000 * 2 ** tries), new Promise(done => stop.addEventListener('abort', done))]);
                            }
                        }
                        if (state.problem || stop.aborted) return;
                        state.have++;
                        tell();
                    }
                };
                await Promise.all(Array.from({ length: AT_ONCE }, worker));
            } catch (e) { if (!stop.aborted) note(e); }
            const now = (await have())[folder];
            state.running = false;
            state.have = now.have;
            tell();
            return now.done;
        }
        // Stops the download. What has arrived is kept.
        async function stop() {
            if (stopper) stopper.abort();
            while (state.running) await wait(30);
        }
        async function remove(folder) {
            if (state.folder === folder) { await stop(); state.problem = ''; }
            loading.clear();
            delete layouts[folder];
            await store('readwrite', s => s.delete(IDBKeyRange.bound(folder + '/', folder + '0', false, true)));     // "0" comes after "/"
            const now = print();
            if (now && now.folder === folder && !isOnline()) use('');
        }

        return { PRINTS, KEY: FILES_KEY, inApp, state, print, isOnline, use, pages: pagesIn, font, have, download, stop, remove, listen: work => { listener = work; } };
    })();

    return { SECONDS, settings, Log, Files };
})();
