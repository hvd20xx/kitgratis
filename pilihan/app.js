(function () {
  'use strict';

  const { escapeHtml, getQueryParam, initFeedbackForm } = window.KitGratis;

  const MOMENT_NAMES = {
    all: 'Semua Momen',
    natal: 'Kado & Natal',
    liburan: 'Liburan & Travel',
    ramadan: 'Dapur & Hari Raya',
    harian: 'Kos & Harian',
    wfh: 'WFH & Tech',
    sultan: 'Upgrade',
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
  const budgetChips = document.getElementById('budget-chips');
  const searchInput = document.getElementById('search-input');
  const sortSelect = document.getElementById('sort-select');
  const mallCheck = document.getElementById('mall-only');
  const spotlightSection = document.getElementById('spotlight-section');
  const spotlightGrid = document.getElementById('spotlight-grid');
  const spotlightLabel = document.getElementById('spotlight-label');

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

  function getTierForItem(item, moment) {
    const tiers = item.tiers || {};
    if (moment !== 'all') return tiers[moment] || '';
    return tiers.natal || tiers.liburan || tiers.ramadan || tiers.wfh || tiers.harian || '';
  }

  function renderSpotlight() {
    if (!spotlightSection || !spotlightGrid) return;
    if (searchQuery.trim() || budgetMode !== 'all') {
      spotlightSection.hidden = true;
      return;
    }

    const pool = activeMoment === 'all'
      ? allItems
      : allItems.filter((x) => (x.tags || []).includes(activeMoment));

    const wantedTiers = ['Pilihan Utama', 'Paling Hemat', 'Versi Upgrade'];
    const picks = [];
    const pickedIds = new Set();

    for (const wanted of wantedTiers) {
      const found = pool.find((x) => {
        if (pickedIds.has(x.id)) return false;
        if (activeMoment === 'all') {
          return Object.values(x.tiers || {}).includes(wanted);
        }
        return (x.tiers || {})[activeMoment] === wanted;
      });
      if (found) {
        pickedIds.add(found.id);
        picks.push({ item: found, badge: wanted });
      }
    }

    if (picks.length === 0) {
      spotlightSection.hidden = true;
      return;
    }

    spotlightSection.hidden = false;
    spotlightLabel.textContent = MOMENT_NAMES[activeMoment] || 'Pilihan Editor';
    spotlightGrid.innerHTML = picks
      .map(
        ({ item, badge }) => `
        <a class="spotlight-card" href="${escapeHtml(item.url)}" target="_blank" rel="noopener noreferrer">
          <img class="spotlight-thumb" src="${escapeHtml(item.img)}" alt="${escapeHtml(item.t)}" loading="lazy" />
          <div style="min-width:0;flex:1">
            <span class="tier-pill">${escapeHtml(badge)}</span>
            <div style="font-weight:700;font-size:13px;line-height:1.3;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden">${escapeHtml(item.t)}</div>
            <div class="small muted" style="font-size:11.5px;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${escapeHtml(item.note || '')}</div>
            <div style="font-weight:800;font-size:13.5px;color:var(--accent);margin-top:4px">${escapeHtml(item.pf)} · ★ ${item.r}</div>
          </div>
        </a>`
      )
      .join('');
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
      if (budgetMode === 'under200' && item.p >= 200000) return false;
      if (budgetMode === '200to500' && (item.p < 200000 || item.p > 500000)) return false;
      if (budgetMode === 'over500' && item.p <= 500000) return false;

      if (q) {
        const hay = `${item.t} ${item.note || ''} ${item.n} ${(item.tags || []).join(' ')}`.toLowerCase();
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
    renderSpotlight();
    renderGrid();
  }

  function renderGrid() {
    if (!gridEl) return;

    if (filteredItems.length === 0) {
      gridEl.innerHTML =
        '<div class="card" style="grid-column:1/-1;text-align:center"><p class="muted">Belum ada barang yang cocok dengan filter ini. Coba ganti kata kunci atau budget.</p></div>';
      countEl.textContent = '0 barang';
      loadMoreWrap.hidden = true;
      return;
    }

    const slice = filteredItems.slice(0, visibleCount);
    countEl.textContent = `${slice.length} dari ${filteredItems.length} barang`;

    gridEl.innerHTML = slice
      .map((item) => {
        const tier = getTierForItem(item, activeMoment);
        const cornerBadge = tier || (item.m ? 'Mall' : '');
        return `
          <article class="product-card">
            <div class="product-thumb">
              <img src="${escapeHtml(item.img)}" alt="${escapeHtml(item.t)}" loading="lazy" />
              ${cornerBadge ? `<span class="badge-mall">${escapeHtml(cornerBadge)}</span>` : ''}
            </div>
            <div class="product-body">
              <div class="product-title">${escapeHtml(item.t)}</div>
              <div class="product-note">${escapeHtml(item.note || '')}</div>
              <div class="product-foot">
                <span class="product-price">${escapeHtml(item.pf)}</span>
                <span class="product-rating">★ ${item.r}</span>
              </div>
              <a class="btn btn-ghost-accent" style="margin-top:auto;padding:8px 10px;font-size:12.5px" href="${escapeHtml(item.url)}" target="_blank" rel="noopener noreferrer">
                Cek di Shopee ↗
              </a>
            </div>
          </article>
        `;
      })
      .join('');

    loadMoreWrap.hidden = visibleCount >= filteredItems.length;
  }

  function syncActiveTabUI() {
    if (momentTabs) {
      momentTabs.querySelectorAll('.chip').forEach((btn) => {
        btn.classList.toggle('active', btn.getAttribute('data-moment') === activeMoment);
      });
    }
    if (budgetChips) {
      budgetChips.querySelectorAll('.chip').forEach((btn) => {
        btn.classList.toggle('active', btn.getAttribute('data-budget') === budgetMode);
      });
    }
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

    if (budgetChips) {
      budgetChips.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-budget]');
        if (!btn) return;
        budgetMode = btn.getAttribute('data-budget') || 'all';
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
      countEl.textContent = 'Gagal memuat kurasi';
      gridEl.innerHTML =
        '<div class="card" style="grid-column:1/-1"><p class="muted">Katalog gagal dimuat. Coba refresh halaman.</p></div>';
    }
  }

  init();
})();
