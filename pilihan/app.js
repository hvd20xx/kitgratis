(function () {
  'use strict';

  const { escapeHtml, getQueryParam, initFeedbackForm } = window.KitGratis;

  const TAG_LABELS = {
    natal: 'Natal & Kado',
    liburan: 'Liburan',
    ramadan: 'Ramadan',
    harian: 'Harian',
    wfh: 'WFH',
    sultan: 'High-End',
  };

  const PAGE_SIZE = 24;
  let allItems = [];
  let filteredItems = [];
  let visibleCount = PAGE_SIZE;

  let activeMoment = getQueryParam('m') || 'all';
  let searchQuery = '';
  let budgetMode = 'all';
  let sortMode = 'worth';
  let mallOnly = false;

  const gridEl = document.getElementById('product-grid');
  const countEl = document.getElementById('result-count');
  const loadMoreWrap = document.getElementById('load-more-wrap');
  const loadMoreBtn = document.getElementById('load-more-btn');
  const momentTabs = document.getElementById('moment-tabs');
  const searchInput = document.getElementById('search-input');
  const budgetSelect = document.getElementById('budget-select');
  const sortSelect = document.getElementById('sort-select');
  const mallCheck = document.getElementById('mall-only');

  function updateTabCounts() {
    if (!momentTabs) return;
    momentTabs.querySelectorAll('.chip').forEach((btn) => {
      const m = btn.getAttribute('data-moment');
      const base = btn.getAttribute('data-label') || btn.textContent;
      if (!btn.getAttribute('data-label')) btn.setAttribute('data-label', base);
      const count = m === 'all' ? allItems.length : allItems.filter((x) => (x.tags || []).includes(m)).length;
      btn.textContent = `${base} (${count})`;
    });
  }

  function applyFilters() {
    const q = searchQuery.trim().toLowerCase();

    filteredItems = allItems.filter((item) => {
      if (activeMoment !== 'all' && !(item.tags || []).includes(activeMoment)) {
        return false;
      }
      if (mallOnly && !item.m) {
        return false;
      }
      if (budgetMode === 'under150' && item.p >= 150000) return false;
      if (budgetMode === '150to500' && (item.p < 150000 || item.p > 500000)) return false;
      if (budgetMode === 'over500' && item.p <= 500000) return false;

      if (q) {
        const hay = `${item.t} ${item.n} ${(item.tags || []).join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (sortMode === 'rating') {
      filteredItems.sort((a, b) => b.r - a.r || b.m - a.m);
    } else if (sortMode === 'cheap') {
      filteredItems.sort((a, b) => a.p - b.p);
    } else if (sortMode === 'expensive') {
      filteredItems.sort((a, b) => b.p - a.p);
    }

    visibleCount = PAGE_SIZE;
    renderGrid();
  }

  function renderGrid() {
    if (!gridEl) return;

    if (filteredItems.length === 0) {
      gridEl.innerHTML =
        '<div class="card" style="grid-column:1/-1;text-align:center"><p class="muted">Belum ada barang yang cocok dengan filter ini. Coba ubah kata kunci atau filter budget.</p></div>';
      countEl.textContent = '0 barang ditemukan';
      loadMoreWrap.hidden = true;
      return;
    }

    const slice = filteredItems.slice(0, visibleCount);
    countEl.textContent = `Menampilkan ${slice.length} dari ${filteredItems.length} barang pilihan`;

    gridEl.innerHTML = slice
      .map((item) => {
        const tagHtml = (item.tags || [])
          .slice(0, 2)
          .map((t) => `<span class="tag-mini">${escapeHtml(TAG_LABELS[t] || t)}</span>`)
          .join('');
        return `
          <article class="product-card">
            <div class="product-thumb">
              <img src="${escapeHtml(item.img)}" alt="${escapeHtml(item.t)}" loading="lazy" />
              ${item.m ? '<span class="badge-mall">MALL</span>' : ''}
            </div>
            <div class="product-body">
              <div class="product-title">${escapeHtml(item.t)}</div>
              <div class="product-meta">
                <span>★ ${item.r}</span>
                <span>Terjual ${escapeHtml(item.s || '-')}</span>
              </div>
              <div class="product-price">${escapeHtml(item.pf)}</div>
              <div class="product-tags">${tagHtml}</div>
              <a class="btn btn-primary" style="margin-top:auto;padding:8px 10px;font-size:12.5px" href="${escapeHtml(item.url)}" target="_blank" rel="noopener noreferrer">
                Cek di Shopee →
              </a>
            </div>
          </article>
        `;
      })
      .join('');

    loadMoreWrap.hidden = visibleCount >= filteredItems.length;
  }

  function syncActiveTabUI() {
    if (!momentTabs) return;
    momentTabs.querySelectorAll('.chip').forEach((btn) => {
      btn.classList.toggle('active', btn.getAttribute('data-moment') === activeMoment);
    });
  }

  async function init() {
    initFeedbackForm({ pageId: 'pilihan' });
    syncActiveTabUI();

    if (momentTabs) {
      momentTabs.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-moment]');
        if (!btn) return;
        activeMoment = btn.getAttribute('data-moment') || 'all';
        syncActiveTabUI();
        applyFilters();
      });
    }

    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        searchQuery = e.target.value;
        applyFilters();
      });
    }

    if (budgetSelect) {
      budgetSelect.addEventListener('change', (e) => {
        budgetMode = e.target.value;
        applyFilters();
      });
    }

    if (sortSelect) {
      sortSelect.addEventListener('change', (e) => {
        sortMode = e.target.value;
        applyFilters();
      });
    }

    if (mallCheck) {
      mallCheck.addEventListener('change', (e) => {
        mallOnly = e.target.checked;
        applyFilters();
      });
    }

    if (loadMoreBtn) {
      loadMoreBtn.addEventListener('click', () => {
        visibleCount += PAGE_SIZE;
        renderGrid();
      });
    }

    try {
      const res = await fetch('../data/catalog.json', { cache: 'no-store' });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      allItems = await res.json();
      updateTabCounts();
      applyFilters();
    } catch (err) {
      countEl.textContent = 'Gagal memuat katalog';
      gridEl.innerHTML =
        '<div class="card" style="grid-column:1/-1"><p class="muted">Katalog gagal dimuat. Coba refresh halaman.</p></div>';
    }
  }

  init();
})();
