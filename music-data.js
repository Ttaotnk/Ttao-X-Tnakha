const CHANNEL_ID = 'UCRe62xqgFD-PN9cWBxV8zUw';
const RSS_URL = 'https://www.youtube.com/feeds/videos.xml?channel_id=' + CHANNEL_ID;
var YOUTUBE_API_KEY = (typeof window !== 'undefined' && typeof window.YOUTUBE_API_KEY === 'string')
    ? window.YOUTUBE_API_KEY.trim()
    : '';

const PROXIES = [
    function (u) { return 'https://corsproxy.io/?url=' + encodeURIComponent(u); },
    function (u) { return 'https://api.allorigins.win/raw?url=' + encodeURIComponent(u); },
    function (u) { return 'https://api.codetabs.com/v1/proxy?quest=' + encodeURIComponent(u); },
    function (u) { return u; } // เผื่อบาง host อนุญาต CORS
];
const INVIDIOUS_INSTANCES = [
    'https://invidious.materialio.us',
    'https://invidious.projectsegfau.lt',
    'https://invidious.nerdvpn.de'
];

const FETCH_TIMEOUT_MS = 20000;
const CACHE_KEY = 'yt_music_cache_v6:' + CHANNEL_ID;
const CACHE_TTL_MS = 30 * 60 * 1000; // 30 นาที
const LOCAL_CATALOG_FILE = 'music-catalog.json';

var musicData = {};
var musicOrder = [];
window.musicOrder = musicOrder;

(function () {
    var cb = null;
    var ready = false;
    var success = false;

    function notify(s) {
        ready = true;
        success = !!s;
        if (typeof cb === 'function') {
            try { cb(success); } catch (e) { console.warn(e); }
        }
    }

    Object.defineProperty(window, 'onMusicDataReady', {
        configurable: true,
        get: function () { return cb; },
        set: function (fn) {
            cb = fn;
            if (ready && typeof cb === 'function') {
                try { cb(success); } catch (e) { console.warn(e); }
            }
        }
    });

    window.__notifyMusicDataReady = notify;
})();

function fetchTextWithFallback(url, index) {
    var i = index || 0;
    if (i >= PROXIES.length) {
        return Promise.reject(new Error('All proxies failed'));
    }
    var proxied = PROXIES[i](url);
    var canAbort = typeof AbortController !== 'undefined';
    var controller = canAbort ? new AbortController() : null;
    var timeoutId = setTimeout(function () {
        try { if (controller) controller.abort(); } catch (e) { }
    }, FETCH_TIMEOUT_MS);

    return fetch(proxied, controller ? { signal: controller.signal } : undefined)
        .then(function (res) {
            if (!res.ok) throw new Error('HTTP ' + res.status);
            return res.text();
        })
        .catch(function () {
            return fetchTextWithFallback(url, i + 1);
        })
        .finally(function () {
            clearTimeout(timeoutId);
        });
}

function fetchTextDirect(url) {
    var canAbort = typeof AbortController !== 'undefined';
    var controller = canAbort ? new AbortController() : null;
    var timeoutId = setTimeout(function () {
        try { if (controller) controller.abort(); } catch (e) { }
    }, FETCH_TIMEOUT_MS);

    return fetch(url, controller ? { signal: controller.signal } : undefined)
        .then(function (res) {
            if (!res.ok) throw new Error('HTTP ' + res.status);
            return res.text();
        })
        .finally(function () {
            clearTimeout(timeoutId);
        });
}

function looksLikeLivestreamTitle(title) {
    var t = (title || '').toLowerCase();
    return (
        t.includes('livestream') ||
        t.includes('live stream') ||
        t.includes('live now') ||
        t.includes('stream now') ||
        t.includes('ถ่ายทอดสด') ||
        t.includes('ไลฟสด') ||
        t.includes('ไลฟ์สด') ||
        t.includes('สตรีมสด') ||
        t.includes('[live now]') ||
        t.includes('(live now)')
    );
}

function looksLikeShortTitle(title, desc) {
    var t = ((title || '') + ' ' + (desc || '')).toLowerCase();
    return (
        t.includes('#shorts') ||
        t.includes('#short') ||
        t.includes(' shorts ') ||
        t.includes('/shorts/') ||
        t.includes('shorts#') ||
        t.includes('ytshorts') ||
        t.includes('ชอร์ต') ||
        t.includes('คลิปสั้น')
    );
}

function parseIso8601DurationToSeconds(iso) {
    if (!iso || typeof iso !== 'string') return null;
    var m = iso.match(/^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/);
    if (!m) return null;
    var h = m[1] ? parseInt(m[1], 10) : 0;
    var min = m[2] ? parseInt(m[2], 10) : 0;
    var s = m[3] ? parseInt(m[3], 10) : 0;
    return h * 3600 + min * 60 + s;
}

function parseDurationTextToSeconds(text) {
    if (!text || typeof text !== 'string') return null;
    var clean = text.trim();
    if (!clean) return null;
    var parts = clean.split(':').map(function (p) { return parseInt(p, 10); });
    if (parts.some(function (v) { return Number.isNaN(v); })) return null;

    if (parts.length === 3) return (parts[0] * 3600) + (parts[1] * 60) + parts[2];
    if (parts.length === 2) return (parts[0] * 60) + parts[1];
    if (parts.length === 1) return parts[0];
    return null;
}

function chunk(arr, size) {
    var out = [];
    for (var i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size));
    return out;
}

function categoryLabel(cat) {
    if (typeof window !== 'undefined' && typeof window.t === 'function') {
        if (cat === 'fast') return window.t('cat_fast');
        if (cat === 'slow') return window.t('cat_slow');
        return window.t('cat_normal');
    }
    if (cat === 'fast') return 'Fast';
    if (cat === 'slow') return 'Slow';
    return 'Normal';
}

function getCategoryFromTitle(title) {
    var titleLow = (title || '').toLowerCase();
    var cat = 'normal';
    if (titleLow.includes('speed up') || titleLow.includes('sped up')) cat = 'fast';
    else if (titleLow.includes('slowed') || titleLow.includes('slow')) cat = 'slow';
    return cat;
}

function parseRssEntries(xml) {
    var parser = new DOMParser();
    var doc = parser.parseFromString(xml, 'application/xml');
    var entries = Array.from(doc.querySelectorAll('entry'));

    return entries.map(function (entry) {
        var id = entry.querySelector('videoId') ? entry.querySelector('videoId').textContent : null;
        var title = entry.querySelector('title') ? entry.querySelector('title').textContent : '';
        var published = entry.querySelector('published') ? entry.querySelector('published').textContent : '';
        var thumbEl = entry.querySelector('thumbnail');
        var thumb = thumbEl ? thumbEl.getAttribute('url') : '';
        var year = published ? new Date(published).getFullYear().toString() : '';

        return { id: id, title: title, published: published, thumb: thumb, year: year };
    }).filter(function (e) { return !!e.id; });
}

async function initMusicDataFromLocalCatalog() {
    var text = await fetchTextDirect(LOCAL_CATALOG_FILE);
    var json = JSON.parse(text);
    var items = (json && Array.isArray(json.items)) ? json.items : [];
    if (!items.length) throw new Error('Local catalog is empty');

    var data = {};
    var order = [];
    items.forEach(function (item) {
        appendEntryToStore({
            id: item.id,
            title: item.title || '',
            desc: item.desc || item.title || '',
            durationSec: null,
            year: item.year || '',
            thumb: item.thumb || ''
        }, data, order);
    });
    if (!order.length) throw new Error('Local catalog has no valid items');
    mergeDataIntoGlobal(data, order);
}

async function initMusicData() {
    try {
        try {
            if (typeof localStorage !== 'undefined') {
                var cachedRaw = localStorage.getItem(CACHE_KEY);
                if (cachedRaw) {
                    var cached = JSON.parse(cachedRaw);
                    if (cached && cached.ts && cached.data && (Date.now() - cached.ts) < CACHE_TTL_MS) {
                        musicData = cached.data;
                        musicOrder = cached.order || Object.keys(musicData);
                        window.musicOrder = musicOrder;
                        if (Object.keys(musicData).length > 0) {
                            window.__notifyMusicDataReady(true);
                        }
                    }
                }
            }
        } catch (e) { }

        var hasApiKey = typeof YOUTUBE_API_KEY === 'string' && YOUTUBE_API_KEY.trim().length > 0;
        var loaded = false;

        try {
            await initMusicDataFromLocalCatalog();
            loaded = Object.keys(musicData).length > 0;
        } catch (e) {
            console.warn('Local catalog mode failed:', e);
        }

        if (hasApiKey && !loaded) {
            try {
                await initMusicDataViaApi();
                loaded = Object.keys(musicData).length > 0;
            } catch (e) {
                console.warn('API key mode failed:', e);
            }
        } else if (!loaded) {
            try {
                await initMusicDataViaInvidious();
                loaded = Object.keys(musicData).length > 0;
            } catch (e) {
                console.warn('Invidious mode failed:', e);
            }

            try {
                await initMusicDataViaChannelBrowse();
                loaded = Object.keys(musicData).length > 0;
            } catch (e) {
                console.warn('Channel browse mode failed:', e);
            }
        }

        if (!loaded) {
            await initMusicDataViaRss();
            loaded = Object.keys(musicData).length > 0;
            console.log('YouTube loaded via RSS:', Object.keys(musicData).length, 'videos');
        } else {
            console.log('YouTube loaded:', Object.keys(musicData).length, 'videos');
        }

        if (!loaded) throw new Error('No music data loaded');

        try {
            if (typeof localStorage !== 'undefined') {
                localStorage.setItem(CACHE_KEY, JSON.stringify({ ts: Date.now(), data: musicData, order: musicOrder }));
            }
        } catch (e) { }
        window.__notifyMusicDataReady(true);
    } catch (e) {
        console.error('initMusicData failed:', e);
        window.__notifyMusicDataReady(false);
    }
}

function dispatchMusicDataUpdated() {
    try {
        window.dispatchEvent(new CustomEvent('musicDataUpdated'));
    } catch (e) { }
}

function walkCollectVideoRenderers(node, out) {
    if (!node || typeof node !== 'object') return;
    if (node.videoRenderer && typeof node.videoRenderer === 'object') {
        out.push(node.videoRenderer);
    }
    Object.keys(node).forEach(function (k) {
        walkCollectVideoRenderers(node[k], out);
    });
}

function walkCollectContinuations(node, out) {
    if (!node || typeof node !== 'object') return;
    if (Array.isArray(node.continuationItems)) {
        node.continuationItems.forEach(function (item) {
            var cmd = item && item.continuationItemRenderer &&
                item.continuationItemRenderer.continuationEndpoint &&
                item.continuationItemRenderer.continuationEndpoint.continuationCommand;
            if (cmd && cmd.token) out.push(cmd.token);
        });
    }
    Object.keys(node).forEach(function (k) {
        walkCollectContinuations(node[k], out);
    });
}

function extractInitialDataFromHtml(html) {
    var m = html.match(/var ytInitialData = (.*?);<\/script>/s);
    if (m && m[1]) {
        try { return JSON.parse(m[1]); } catch (e) { }
    }
    m = html.match(/window\["ytInitialData"\]\s*=\s*(.*?);<\/script>/s);
    if (m && m[1]) {
        try { return JSON.parse(m[1]); } catch (e) { }
    }
    return null;
}

function extractInnertubeKeyFromHtml(html) {
    var m = html.match(/"INNERTUBE_API_KEY":"([^"]+)"/);
    return (m && m[1]) ? m[1] : '';
}

function extractBrowseIdFromInitialData(initialData) {
    if (!initialData || typeof initialData !== 'object') return null;
    var tabs = initialData.contents &&
        initialData.contents.twoColumnBrowseResultsRenderer &&
        initialData.contents.twoColumnBrowseResultsRenderer.tabs;
    if (!Array.isArray(tabs)) return null;

    for (var i = 0; i < tabs.length; i++) {
        var tab = tabs[i] && tabs[i].tabRenderer;
        if (!tab || !tab.endpoint || !tab.endpoint.browseEndpoint) continue;
        var title = (tab.title || '').toLowerCase();
        if (title === 'videos' || title === 'วิดีโอ') {
            return tab.endpoint.browseEndpoint.browseId || null;
        }
    }
    return null;
}

function getVideoTitleFromRenderer(vr) {
    if (vr.title && Array.isArray(vr.title.runs) && vr.title.runs[0] && vr.title.runs[0].text) {
        return vr.title.runs[0].text;
    }
    if (vr.title && vr.title.simpleText) return vr.title.simpleText;
    return '';
}

function getVideoDescriptionFromRenderer(vr) {
    var runs = vr.descriptionSnippet && vr.descriptionSnippet.runs;
    if (!Array.isArray(runs)) return '';
    return runs.map(function (r) { return r.text || ''; }).join('');
}

function getDurationTextFromRenderer(vr) {
    if (vr.lengthText && vr.lengthText.simpleText) return vr.lengthText.simpleText;
    if (vr.thumbnailOverlays && Array.isArray(vr.thumbnailOverlays)) {
        for (var i = 0; i < vr.thumbnailOverlays.length; i++) {
            var o = vr.thumbnailOverlays[i];
            var status = o && o.thumbnailOverlayTimeStatusRenderer;
            if (!status) continue;
            if (status.text && status.text.simpleText) return status.text.simpleText;
            if (status.text && Array.isArray(status.text.runs)) {
                return status.text.runs.map(function (r) { return r.text || ''; }).join('');
            }
        }
    }
    return '';
}

function mapRendererToEntry(vr) {
    if (!vr || !vr.videoId) return null;
    var title = getVideoTitleFromRenderer(vr);
    var desc = getVideoDescriptionFromRenderer(vr);
    var durationText = getDurationTextFromRenderer(vr);
    var durationSec = parseDurationTextToSeconds(durationText);
    var year = '';
    if (vr.publishedTimeText && vr.publishedTimeText.simpleText) {
        year = String(new Date().getFullYear());
    }
    var thumb = '';
    if (vr.thumbnail && Array.isArray(vr.thumbnail.thumbnails) && vr.thumbnail.thumbnails.length) {
        thumb = vr.thumbnail.thumbnails[vr.thumbnail.thumbnails.length - 1].url || '';
    }
    return {
        id: vr.videoId,
        title: title,
        desc: desc,
        durationSec: durationSec,
        year: year,
        thumb: thumb
    };
}

function appendEntryToStore(entry, data, order) {
    if (!entry || !entry.id) return;
    var title = entry.title || '';
    if (looksLikeLivestreamTitle(title)) return;
    if (looksLikeShortTitle(title, entry.desc || '')) return;
    if (typeof entry.durationSec === 'number' && entry.durationSec > 0 && entry.durationSec <= 60) return;

    var key = 'yt_' + entry.id;
    if (data[key]) return;
    order.push(key);
    data[key] = {
        title: title || 'YouTube Video',
        desc: entry.desc || title || 'YouTube Video',
        yt: entry.id,
        cat: getCategoryFromTitle(title),
        badge: (order.length === 1 ? 'New' : 'Music'),
        year: entry.year || '',
        thumb: entry.thumb || ''
    };
}

function mergeDataIntoGlobal(data, order) {
    musicData = data;
    musicOrder = order;
    window.musicOrder = musicOrder;
}

async function fetchInvidiousPage(instanceBase, page) {
    var url = instanceBase +
        '/api/v1/channels/' + encodeURIComponent(CHANNEL_ID) +
        '/videos?page=' + encodeURIComponent(page) +
        '&sort_by=newest';
    var text = await fetchTextWithFallback(url);
    var json = JSON.parse(text);
    if (Array.isArray(json)) return json;
    if (json && Array.isArray(json.videos)) return json.videos;
    return [];
}

async function initMusicDataViaInvidious() {
    var data = Object.assign({}, musicData || {});
    var order = Array.isArray(musicOrder) ? musicOrder.slice() : Object.keys(data);
    var successInstance = '';
    var readyNotified = false;

    for (var ii = 0; ii < INVIDIOUS_INSTANCES.length; ii++) {
        var instance = INVIDIOUS_INSTANCES[ii];
        var page = 1;
        var collectedAny = false;
        try {
            while (page <= 600) {
                var videos = await fetchInvidiousPage(instance, page);
                if (!videos || videos.length === 0) break;
                collectedAny = true;

                videos.forEach(function (v) {
                    var vid = v && v.videoId ? v.videoId : null;
                    if (!vid) return;
                    appendEntryToStore({
                        id: vid,
                        title: v.title || '',
                        desc: v.description || '',
                        durationSec: typeof v.lengthSeconds === 'number' ? v.lengthSeconds : null,
                        year: (v.published ? new Date(v.published * 1000).getFullYear().toString() : ''),
                        thumb: ''
                    }, data, order);
                });

                mergeDataIntoGlobal(data, order);
                if (!readyNotified && order.length > 0) {
                    readyNotified = true;
                    window.__notifyMusicDataReady(true);
                } else {
                    dispatchMusicDataUpdated();
                }

                if (videos.length < 60 || order.length >= 12000) break;
                page++;
            }
            if (collectedAny) {
                successInstance = instance;
                break;
            }
        } catch (e) {
        }
    }

    if (!successInstance) throw new Error('Invidious unavailable');
    mergeDataIntoGlobal(data, order);
}

async function initMusicDataViaChannelBrowse() {
    var channelHandle = 'TtaoXTnakha';
    var videosUrl = 'https://www.youtube.com/@' + channelHandle + '/videos';
    var html = await fetchTextWithFallback(videosUrl);
    var initialData = extractInitialDataFromHtml(html);
    var innerApiKey = extractInnertubeKeyFromHtml(html) || 'AIzaSyA8eiZmM1FaDVjRy-df2KTyQ_vz_yYM39w';
    if (!initialData || !innerApiKey) throw new Error('Cannot parse channel videos page');

    var data = {};
    var order = [];
    var continuationTokens = [];
    var visitedTokens = {};
    var readyNotified = false;

    var initialRenderers = [];
    walkCollectVideoRenderers(initialData, initialRenderers);
    initialRenderers.forEach(function (vr) {
        appendEntryToStore(mapRendererToEntry(vr), data, order);
    });
    walkCollectContinuations(initialData, continuationTokens);

    var guard = 0;
    while (continuationTokens.length > 0 && guard < 250) {
        guard++;
        var token = continuationTokens.shift();
        if (!token || visitedTokens[token]) continue;
        visitedTokens[token] = true;

        var browseUrl = 'https://www.youtube.com/youtubei/v1/browse?key=' + encodeURIComponent(innerApiKey);
        var json;
        try {
            json = await postJsonWithFallback(browseUrl, {
                context: { client: { clientName: 'WEB', clientVersion: '2.20240401.00.00' } },
                continuation: token
            });
        } catch (e) {
            continue;
        }

        var pageRenderers = [];
        walkCollectVideoRenderers(json, pageRenderers);
        pageRenderers.forEach(function (vr) {
            appendEntryToStore(mapRendererToEntry(vr), data, order);
        });

        var nextTokens = [];
        walkCollectContinuations(json, nextTokens);
        nextTokens.forEach(function (t) {
            if (t && !visitedTokens[t]) continuationTokens.push(t);
        });

        mergeDataIntoGlobal(data, order);
        if (!readyNotified && order.length > 0) {
            readyNotified = true;
            window.__notifyMusicDataReady(true);
        } else {
            dispatchMusicDataUpdated();
        }

        if (order.length >= 8000) break;
    }

    mergeDataIntoGlobal(data, order);
}

async function fetchJsonWithFallback(url) {
    var text;
    try {
        if (url.includes('googleapis.com')) {
            text = await fetchTextDirect(url);
        } else {
            text = await fetchTextWithFallback(url);
        }
    } catch (e) {
        text = await fetchTextWithFallback(url);
    }
    return JSON.parse(text);
}

async function postJsonWithFallback(url, payload, index) {
    var routes = [url];
    for (var i = 0; i < PROXIES.length; i++) {
        var proxied = PROXIES[i](url);
        if (proxied !== url) routes.push(proxied);
    }

    var at = index || 0;
    if (at >= routes.length) throw new Error('All post routes failed');

    var canAbort = typeof AbortController !== 'undefined';
    var controller = canAbort ? new AbortController() : null;
    var timeoutId = setTimeout(function () {
        try { if (controller) controller.abort(); } catch (e) { }
    }, FETCH_TIMEOUT_MS);

    try {
        var res = await fetch(routes[at], {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload || {}),
            signal: controller ? controller.signal : undefined
        });
        if (!res.ok) throw new Error('HTTP ' + res.status);
        var text = await res.text();
        return JSON.parse(text);
    } catch (e) {
        return postJsonWithFallback(url, payload, at + 1);
    } finally {
        clearTimeout(timeoutId);
    }
}

async function initMusicDataViaRss() {
    var rssXml = await fetchTextWithFallback(RSS_URL);
    if (!rssXml.includes('<entry>') && !rssXml.includes('<feed')) throw new Error('Not RSS');

    var entries = parseRssEntries(rssXml);
    var filtered = entries.filter(function (e) {
        return !looksLikeLivestreamTitle(e.title) && !looksLikeShortTitle(e.title, '');
    });

    var data = {};
    var order = [];
    var badges = ['New', 'Hot', 'Popular', 'Trending', 'Classic', 'Sad', 'Chill', 'Fast', 'Remix', 'Lofi'];
    filtered.forEach(function (e, idx) {
        var badge = badges[idx % badges.length];
        if (idx === 0) badge = 'New';

        var key = 'yt_' + e.id;
        order.push(key);
        data[key] = {
            title: e.title,
            desc: e.title,
            yt: e.id,
            cat: getCategoryFromTitle(e.title),
            badge: badge,
            year: e.year,
            thumb: e.thumb
        };
    });

    musicData = data;
    musicOrder = order;
    window.musicOrder = musicOrder;
}

async function initMusicDataViaApi() {
    var uploadsPlaylistId = await fetchUploadsPlaylistId();
    var data = {};
    var order = [];

    var pageToken = '';
    var page = 0;
    var readyNotified = false;

    while (true) {
        page++;
        var url = 'https://www.googleapis.com/youtube/v3/playlistItems' +
            '?part=snippet' +
            '&maxResults=50' +
            '&playlistId=' + encodeURIComponent(uploadsPlaylistId) +
            (pageToken ? ('&pageToken=' + encodeURIComponent(pageToken)) : '') +
            '&key=' + encodeURIComponent(YOUTUBE_API_KEY.trim());

        var json = await fetchJsonWithFallback(url);
        var items = (json && json.items) ? json.items : [];

        var candidates = [];
        items.forEach(function (it) {
            var sn = it.snippet || {};
            var title = sn.title || '';
            var desc = sn.description || '';
            var vid = sn.resourceId && sn.resourceId.videoId ? sn.resourceId.videoId : null;
            if (!vid) return;
            if (looksLikeLivestreamTitle(title)) return;
            if (looksLikeShortTitle(title, desc)) return;

            var key = 'yt_' + vid;
            if (data[key]) return;

            var published = sn.publishedAt || '';
            var year = published ? new Date(published).getFullYear().toString() : '';
            var thumb = (sn.thumbnails && (sn.thumbnails.medium || sn.thumbnails.default || sn.thumbnails.high) && (sn.thumbnails.medium || sn.thumbnails.default || sn.thumbnails.high).url) || '';

            candidates.push({
                key: key,
                vid: vid,
                title: title,
                desc: desc,
                year: year,
                thumb: thumb
            });
        });

        var idChunks = chunk(candidates.map(function (c) { return c.vid; }), 50);
        var durationById = {};
        for (var c = 0; c < idChunks.length; c++) {
            var ids = idChunks[c];
            if (!ids.length) continue;
            var vurl = 'https://www.googleapis.com/youtube/v3/videos' +
                '?part=contentDetails' +
                '&id=' + encodeURIComponent(ids.join(',')) +
                '&key=' + encodeURIComponent(YOUTUBE_API_KEY.trim());
            var vjson = await fetchJsonWithFallback(vurl);
            var vitems = (vjson && vjson.items) ? vjson.items : [];
            vitems.forEach(function (vi) {
                var id = vi.id;
                var durIso = vi.contentDetails ? vi.contentDetails.duration : null;
                var secs = parseIso8601DurationToSeconds(durIso);
                if (id) durationById[id] = secs;
            });
        }

        candidates.forEach(function (c) {
            var secs = durationById[c.vid];
            if (typeof secs === 'number' && secs > 0 && secs <= 60) return;

            order.push(c.key);
            data[c.key] = {
                title: c.title,
                desc: c.desc || c.title,
                yt: c.vid,
                cat: getCategoryFromTitle(c.title),
                badge: (order.length === 1 ? 'New' : 'Music'),
                year: c.year,
                thumb: c.thumb
            };
        });

        musicData = data;
        musicOrder = order;
        window.musicOrder = musicOrder;

        if (!readyNotified && order.length > 0) {
            readyNotified = true;
            window.__notifyMusicDataReady(true);
        } else {
            dispatchMusicDataUpdated();
        }

        pageToken = (json && json.nextPageToken) ? json.nextPageToken : '';
        if (!pageToken) break;

        if (order.length >= 5000) break;
    }

    try {
        if (typeof localStorage !== 'undefined') {
            localStorage.setItem(CACHE_KEY, JSON.stringify({ ts: Date.now(), data: musicData, order: musicOrder }));
        }
    } catch (e) { }

    if (!readyNotified) {
        window.__notifyMusicDataReady(true);
    } else {
        dispatchMusicDataUpdated();
    }
}

async function fetchUploadsPlaylistId() {
    var url = 'https://www.googleapis.com/youtube/v3/channels' +
        '?part=contentDetails' +
        '&id=' + encodeURIComponent(CHANNEL_ID) +
        '&key=' + encodeURIComponent(YOUTUBE_API_KEY.trim());

    var json = await fetchJsonWithFallback(url);
    var items = (json && json.items) ? json.items : [];
    var uploads = items[0] && items[0].contentDetails && items[0].contentDetails.relatedPlaylists
        ? items[0].contentDetails.relatedPlaylists.uploads
        : null;
    if (!uploads) throw new Error('Cannot resolve uploads playlist id');
    return uploads;
}

function createMusicCard(id, data) {
    var thumb = data.thumb || ('https://img.youtube.com/vi/' + data.yt + '/mqdefault.jpg');
    return (
        '<a href="player.html?v=' + encodeURIComponent(data.yt) + '" class="movie-card" data-title="' + data.title.toLowerCase() + '" data-cat="' + data.cat + '" data-yt="' + data.yt + '">' +
        '<div class="card-img-wrapper">' +
        '<img src="' + thumb + '" alt="' + data.title + '" loading="lazy" onerror="this.src=\'https://img.youtube.com/vi/' + data.yt + '/mqdefault.jpg\'">' +
        '</div>' +
        '<div class="card-content">' +
        '<span class="card-tag">' + data.badge + '</span>' +
        '<h3 class="card-title">' + data.title + '</h3>' +
        '<div class="card-meta">' + data.year + ' • ' + categoryLabel(data.cat) + '</div>' +
        '</div>' +
        '</a>'
    );
}

initMusicData();
