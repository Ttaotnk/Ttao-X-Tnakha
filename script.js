var I18N = {
    lo: {
        nav_home: "ໜ້າທຳອິດ",
        nav_all_music: "ເພງທັງໝົດ",
        lang_label: "ພາສາ",
        home_cta_all_music: "ຟັງເພງທັງໝົດ",
        home_latest: "🎵 ເພງໃໝ່ລ່າສຸດ",
        home_categories: "📂 ໝວດໝູ່ເພງ",
        cat_all: "ທັງໝົດ",
        cat_normal: "ປົກກະຕິ",
        cat_slow: "ຊ້າ",
        cat_fast: "ໄວ",
        loading: "ກຳລັງໂຫລດ...",
        loading_music: "ກຳລັງໂຫລດເພງຈາກ YouTube...",
        load_failed: "ໂຫລດເພງບໍ່ສຳເລັດ.",
        load_failed_retry: "ໂຫລດເພງບໍ່ສຳເລັດ ກະລຸນາລອງໃໝ່ອີກຄັ້ງ.",
        no_music_in_category: "ບໍ່ພົບເພງໃນໝວດນີ້.",
        search_music_placeholder: "🔍 ຄົ້ນຫາຊື່ເພງ...",
        music_collection_desc: "ຄົ້ນຫາ ແລະ ຮັບຟັງເພງທັງໝົດຈາກ T.tao X T'nakha.",
        back: "ກັບຄືນ",
        share_this_song: "🔗 ແຊຣ໌ເພງນີ້",
        rec_title: "🎵 ເພງແນະນຳອື່ນໆ",
        no_rec: "ບໍ່ພົບເພງແນະນຳ.",
        copied_link: "ຄັດລອກລິ້ງແລ້ວ!",
        footer_text: "© 2025 T.tao X T'nakha. ສ້າງສັນຜົນງານດ້ວຍໃຈ."
    },
    th: {
        nav_home: "หน้าแรก",
        nav_all_music: "เพลงทั้งหมด",
        lang_label: "ภาษา",
        home_cta_all_music: "ฟังเพลงทั้งหมด",
        home_latest: "🎵 เพลงล่าสุด",
        home_categories: "📂 หมวดหมู่เพลง",
        cat_all: "ทั้งหมด",
        cat_normal: "ปกติ",
        cat_slow: "ช้า",
        cat_fast: "เร็ว",
        loading: "กำลังโหลด...",
        loading_music: "กำลังโหลดเพลงจาก YouTube...",
        load_failed: "โหลดเพลงไม่สำเร็จ",
        load_failed_retry: "โหลดเพลงไม่สำเร็จ กรุณาลองใหม่อีกครั้ง",
        no_music_in_category: "ไม่พบเพลงในหมวดนี้",
        search_music_placeholder: "🔍 ค้นหาชื่อเพลง...",
        music_collection_desc: "ค้นหาและฟังเพลงทั้งหมดจาก T.tao X T'nakha",
        back: "กลับ",
        share_this_song: "🔗 แชร์เพลงนี้",
        rec_title: "🎵 เพลงแนะนำ",
        no_rec: "ไม่พบเพลงแนะนำ",
        copied_link: "คัดลอกลิงก์แล้ว!",
        footer_text: "© 2025 T.tao X T'nakha. สร้างสรรค์ผลงานด้วยใจ."
    },
    en: {
        nav_home: "Home",
        nav_all_music: "All Music",
        lang_label: "Language",
        home_cta_all_music: "Listen All Songs",
        home_latest: "🎵 Latest Songs",
        home_categories: "📂 Song Categories",
        cat_all: "All",
        cat_normal: "Normal",
        cat_slow: "Slow",
        cat_fast: "Fast",
        loading: "Loading...",
        loading_music: "Loading music from YouTube...",
        load_failed: "Failed to load songs.",
        load_failed_retry: "Failed to load songs. Please try again.",
        no_music_in_category: "No songs found in this category.",
        search_music_placeholder: "🔍 Search song title...",
        music_collection_desc: "Find and play all songs from T.tao X T'nakha.",
        back: "Back",
        share_this_song: "🔗 Share this song",
        rec_title: "🎵 Recommended Songs",
        no_rec: "No recommendations found.",
        copied_link: "Link copied!",
        footer_text: "© 2025 T.tao X T'nakha. Crafted with passion."
    },
    zh: {
        nav_home: "首页",
        nav_all_music: "全部歌曲",
        lang_label: "语言",
        home_cta_all_music: "播放全部歌曲",
        home_latest: "🎵 最新歌曲",
        home_categories: "📂 歌曲分类",
        cat_all: "全部",
        cat_normal: "普通",
        cat_slow: "慢速",
        cat_fast: "快速",
        loading: "正在加载...",
        loading_music: "正在从 YouTube 加载歌曲...",
        load_failed: "歌曲加载失败。",
        load_failed_retry: "歌曲加载失败，请重试。",
        no_music_in_category: "该分类下没有歌曲。",
        search_music_placeholder: "🔍 搜索歌曲名称...",
        music_collection_desc: "发现并收听 T.tao X T'nakha 的全部歌曲。",
        back: "返回",
        share_this_song: "🔗 分享这首歌",
        rec_title: "🎵 推荐歌曲",
        no_rec: "暂无推荐歌曲。",
        copied_link: "链接已复制！",
        footer_text: "© 2025 T.tao X T'nakha. 用心创作。"
    }
};

function getCurrentLang() {
    try {
        var stored = localStorage.getItem('site_lang');
        if (stored && I18N[stored]) return stored;
    } catch (e) { }
    return 'lo';
}

function t(key) {
    var lang = getCurrentLang();
    return (I18N[lang] && I18N[lang][key]) || (I18N.lo && I18N.lo[key]) || key;
}

function setLang(lang) {
    if (!I18N[lang]) return;
    try { localStorage.setItem('site_lang', lang); } catch (e) { }
    document.documentElement.lang = lang;
    applyI18nTexts();
    window.dispatchEvent(new CustomEvent('langChanged', { detail: { lang: lang } }));
}

function applyI18nTexts() {
    var lang = getCurrentLang();
    document.documentElement.lang = lang;
    document.querySelectorAll('[data-i18n]').forEach(function (el) {
        var key = el.getAttribute('data-i18n');
        if (!key) return;
        el.textContent = t(key);
    });
    document.querySelectorAll('[data-i18n-placeholder]').forEach(function (el) {
        var key = el.getAttribute('data-i18n-placeholder');
        if (!key) return;
        el.setAttribute('placeholder', t(key));
    });
}

function renderLanguageSwitcher() {
    var holder = document.getElementById('lang-switcher');
    if (!holder) return;
    var current = getCurrentLang();
    holder.innerHTML =
        '<label class="lang-label" for="lang-select">' + t('lang_label') + '</label>' +
        '<select id="lang-select" class="lang-select">' +
        '<option value="lo"' + (current === 'lo' ? ' selected' : '') + '>Lao</option>' +
        '<option value="th"' + (current === 'th' ? ' selected' : '') + '>Thai</option>' +
        '<option value="en"' + (current === 'en' ? ' selected' : '') + '>English</option>' +
        '<option value="zh"' + (current === 'zh' ? ' selected' : '') + '>中文</option>' +
        '</select>';
    var select = document.getElementById('lang-select');
    if (select) {
        select.addEventListener('change', function () {
            setLang(select.value);
            renderLanguageSwitcher();
        });
    }
}

document.addEventListener("DOMContentLoaded", () => {
    console.log("Website ready");
    renderLanguageSwitcher();
    applyI18nTexts();

    highlightActiveMenu();

    const header = document.querySelector('header');
    const syncHeaderOffset = () => {
        if (!header) return;
        const h = header.offsetHeight || 0;
        document.documentElement.style.setProperty('--header-offset', h + 'px');
    };

    syncHeaderOffset();
    window.addEventListener('resize', syncHeaderOffset);
    window.addEventListener('scroll', () => {
        if (!header) return;
        if (window.scrollY > 50) {
            header.classList.add('scrolled');
        } else {
            header.classList.remove('scrolled');
        }
        syncHeaderOffset();
    });

    const backToTopBtn = document.getElementById("back-to-top");
    if (backToTopBtn) {
        window.addEventListener("scroll", () => {
            if (window.scrollY > 300) {
                backToTopBtn.style.display = "block";
            } else {
                backToTopBtn.style.display = "none";
            }
        });
    }
});

function highlightActiveMenu() {
    const links = document.querySelectorAll("header nav ul li a");
    links.forEach(link => {
        if (link.href === window.location.href) {
            link.classList.add("active");
        }
    });
}

function scrollToTop() {
    window.scrollTo({
        top: 0,
        behavior: 'smooth'
    });
}

window.t = t;
window.setLang = setLang;

