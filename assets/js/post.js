const SUPPORTED_LANGS = ['en', 'ja', 'ru'];

const C = {
  ja: {
    blog: 'ブログ',
    link: '相互リンク',
    pageLabel: '// ブログ',
    morePostsLabel: '// もっと見る',
    searchPlaceholder: '検索...',
    empty: 'まだ投稿はありません',
    noResults: '該当する投稿がありません',
    loading: '読み込み中...',
    prevLabel: '// 前へ',
    nextLabel: '// 次へ',
    prevBtn: '前へ',
    nextBtn: '次へ',
    tocLabel: '// 目次',
    readTime: m => '読了目安 約 ' + m + ' 分',
  },
  en: {
    blog: 'Blog',
    link: 'Links',
    pageLabel: '// Blog',
    morePostsLabel: '// More posts',
    searchPlaceholder: 'Search...',
    empty: 'No posts yet',
    noResults: 'No matching posts',
    loading: 'Loading...',
    prevLabel: '// Prev',
    nextLabel: '// Next',
    prevBtn: 'Prev',
    nextBtn: 'Next',
    tocLabel: '// Contents',
    readTime: m => m + ' min read',
  },
  ru: {
    blog: 'Блог',
    link: 'Ссылки',
    pageLabel: '// Блог',
    morePostsLabel: '// Ещё посты',
    searchPlaceholder: 'Поиск...',
    empty: 'Пока нет постов',
    noResults: 'Совпадений не найдено',
    loading: 'Загрузка...',
    prevLabel: '// Назад',
    nextLabel: '// Далее',
    prevBtn: 'Назад',
    nextBtn: 'Далее',
    tocLabel: '// Содержание',
    readTime: m => '~' + m + ' мин чтения',
  }
};

function detectInitialLang() {
  try {
    const saved = localStorage.getItem('lang');
    if (saved && SUPPORTED_LANGS.includes(saved)) return saved;
  } catch (e) {}

  const browserLangs = (navigator.languages && navigator.languages.length)
    ? navigator.languages
    : [navigator.language || navigator.userLanguage || ''];
  for (const bl of browserLangs) {
    if (!bl) continue;
    const code = bl.toLowerCase().split('-')[0];
    if (SUPPORTED_LANGS.includes(code)) return code;
  }

  const pageCode = (PAGE_LANG || 'en').toLowerCase().split('-')[0];
  if (SUPPORTED_LANGS.includes(pageCode)) return pageCode;

  return 'en';
}

let currentLang = detectInitialLang();

function setLang(lang) {
  if (!SUPPORTED_LANGS.includes(lang)) return;
  currentLang = lang;
  try { localStorage.setItem('lang', lang); } catch (e) {}
  applyLang();
  currentPage = 0;
  renderPosts();
}

function calculateReadingMinutes() {
  const contentEl = document.querySelector('.post-content');
  if (!contentEl) return 1;
  const clone = contentEl.cloneNode(true);
  clone.querySelectorAll('script, style').forEach(el => el.remove());
  const text = (clone.textContent || '').trim();
  if (!text) return 1;
  const cjkMatches = text.match(/[\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff\uff01-\uff60]/g);
  const cjkCount = cjkMatches ? cjkMatches.length : 0;
  const nonCjkText = text.replace(/[\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff\uff01-\uff60]/g, ' ');
  const wordMatches = nonCjkText.match(/[A-Za-z0-9\u0400-\u04ff]+/g);
  const wordCount = wordMatches ? wordMatches.length : 0;
  const minutes = Math.ceil(cjkCount / 500 + wordCount / 220);
  return Math.max(1, minutes);
}

const READING_MINUTES = calculateReadingMinutes();

function buildToc() {
  const contentEl = document.querySelector('.post-content');
  const tocEl = document.getElementById('post-toc');
  const listEl = document.getElementById('post-toc-list');
  if (!contentEl || !tocEl || !listEl) return;

  const headings = Array.from(contentEl.querySelectorAll('h1, h2, h3'))
    .filter(h => (h.textContent || '').trim().length > 0);
  if (!headings.length) return;

  const levels = headings.map(h => parseInt(h.tagName.slice(1), 10));
  const minLevel = Math.min.apply(null, levels);
  const usedIds = new Set(Array.from(document.querySelectorAll('[id]')).map(el => el.id));
  const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  headings.forEach((h, idx) => {
    if (!h.id) {
      let id = 'toc-heading-' + idx;
      while (usedIds.has(id)) id += '-';
      h.id = id;
      usedIds.add(id);
    }
    const level = Math.min(2, parseInt(h.tagName.slice(1), 10) - minLevel);
    const li = document.createElement('li');
    li.className = 'post-toc-item';
    li.dataset.level = String(level);

    const a = document.createElement('a');
    a.className = 'post-toc-link';
    a.href = '#' + h.id;
    a.textContent = h.textContent.trim();
    a.addEventListener('click', (e) => {
      e.preventDefault();
      const nav = document.querySelector('nav');
      const offset = (nav ? nav.offsetHeight : 0) + 20;
      const targetTop = h.getBoundingClientRect().top + window.scrollY - offset;
      window.scrollTo({
        top: Math.max(0, targetTop),
        behavior: reducedMotion ? 'auto' : 'smooth'
      });
      if (history.replaceState) {
        history.replaceState(null, '', '#' + h.id);
      }
    });

    li.appendChild(a);
    listEl.appendChild(li);
  });

  tocEl.hidden = false;
}

function applyLang() {
  const d = C[currentLang];
  document.documentElement.lang = currentLang;
  document.getElementById('blog-btn').textContent = d.blog;
  document.getElementById('link-btn').textContent = d.link;
  document.getElementById('page-label').textContent = d.pageLabel;
  document.getElementById('more-posts-label').textContent = d.morePostsLabel;
  document.getElementById('search-input').placeholder = d.searchPlaceholder;

  const readTimeEl = document.getElementById('post-reading-time');
  if (readTimeEl) readTimeEl.textContent = d.readTime(READING_MINUTES);
  const tocLabelEl = document.getElementById('post-toc-label');
  if (tocLabelEl) tocLabelEl.textContent = d.tocLabel;

  const prevLabelEl = document.getElementById('post-nav-prev-label');
  if (prevLabelEl) prevLabelEl.textContent = d.prevLabel;
  const nextLabelEl = document.getElementById('post-nav-next-label');
  if (nextLabelEl) nextLabelEl.textContent = d.nextLabel;

  document.querySelectorAll('.lang-btn').forEach(b => {
    b.classList.toggle('active', b.id === 'lang-btn-' + currentLang);
  });
}

const LATEST_COUNT = 5;
const SEARCH_PAGE_SIZE = 10;
let allPosts = null;
let searchQuery = '';
let currentPage = 0;

async function fetchAllBlogPosts() {
  try {
    const res = await fetch('/search.json', { cache: 'no-store' });
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data) ? data.map(p => ({ name: p.title, url: p.url, date: p.date || '' })) : [];
  } catch (e) {
    return [];
  }
}

function renderPosts() {
  const listEl = document.getElementById('blog-list');
  const pagEl = document.getElementById('search-pagination');
  const d = C[currentLang];
  const posts = (allPosts || []).filter(p => p.url !== CURRENT_URL);

  if (!searchQuery) {
    pagEl.style.display = 'none';
    pagEl.innerHTML = '';
    const toShow = posts.slice(0, LATEST_COUNT);
    listEl.innerHTML = toShow.length
      ? toShow.map(p => '<a class="blog-item" href="' + p.url + '"><span class="blog-item-title">' + p.name + '</span>' + (p.date ? '<span class="blog-item-date">' + p.date + '</span>' : '') + '</a>').join('')
      : '<div class="blog-empty">' + d.empty + '</div>';
    return;
  }

  const q = searchQuery.toLowerCase();
  const results = posts.filter(p => p.name.toLowerCase().includes(q));

  if (!results.length) {
    listEl.innerHTML = '<div class="blog-empty">' + d.noResults + '</div>';
    pagEl.style.display = 'none';
    pagEl.innerHTML = '';
    return;
  }

  const start = currentPage * SEARCH_PAGE_SIZE;
  const pageItems = results.slice(start, start + SEARCH_PAGE_SIZE);
  listEl.innerHTML = pageItems.map(p =>
    '<a class="blog-item" href="' + p.url + '"><span class="blog-item-title">' + p.name + '</span>' + (p.date ? '<span class="blog-item-date">' + p.date + '</span>' : '') + '</a>'
  ).join('');

  const hasPrev = currentPage > 0;
  const hasNext = start + SEARCH_PAGE_SIZE < results.length;
  let pagHtml = '';
  if (hasPrev) pagHtml += '<button id="search-prev-btn">' + d.prevBtn + '</button>';
  if (hasNext) pagHtml += '<button id="search-next-btn">' + d.nextBtn + '</button>';
  pagEl.innerHTML = pagHtml;
  pagEl.style.display = pagHtml ? 'flex' : 'none';

  if (hasPrev) document.getElementById('search-prev-btn').addEventListener('click', () => { currentPage--; renderPosts(); });
  if (hasNext) document.getElementById('search-next-btn').addEventListener('click', () => { currentPage++; renderPosts(); });
}

async function initMorePosts() {
  const listEl = document.getElementById('blog-list');
  listEl.innerHTML = '<div class="blog-empty">' + C[currentLang].loading + '</div>';
  allPosts = await fetchAllBlogPosts();
  renderPosts();
}

document.getElementById('search-input').addEventListener('input', (e) => {
  searchQuery = e.target.value;
  currentPage = 0;
  renderPosts();
});

buildToc();
applyLang();
initMorePosts();

document.getElementById('footer-year').textContent = '© ' + new Date().getFullYear() + ' Ranekov';

(function() {
  const nav = document.querySelector('nav');
  function adjustNavOffset() {
    const h = nav.offsetHeight;
    document.body.style.paddingTop = h + 'px';
    document.documentElement.style.setProperty('--nav-height', h + 'px');
  }
  adjustNavOffset();
  window.addEventListener('resize', adjustNavOffset);
  window.addEventListener('load', adjustNavOffset);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(adjustNavOffset);
})();

(function() {
  const bar = document.getElementById('scroll-progress');
  if (!bar) return;
  function updateProgress() {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const pct = max > 0 ? Math.min(100, Math.max(0, (window.scrollY / max) * 100)) : 0;
    bar.style.width = pct + '%';
  }
  updateProgress();
  window.addEventListener('scroll', updateProgress, { passive: true });
  window.addEventListener('resize', updateProgress);
  window.addEventListener('load', updateProgress);
})();

fetch('https://api.github.com/repos/ranekov/ranekov.github.io/commits/main')
  .then(res => res.ok ? res.json() : null)
  .then(data => {
    const el = document.getElementById('footer-commit');
    if (data && data.sha) {
      el.textContent = data.sha.slice(0, 7);
    } else {
      el.textContent = 'unknown';
    }
  })
  .catch(() => {
    document.getElementById('footer-commit').textContent = 'unknown';
  });
