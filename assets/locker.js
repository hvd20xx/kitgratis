(function () {
  'use strict';

  const TTL_MS = 24 * 60 * 60 * 1000;

  function getQueryParam(name) {
    try {
      return new URLSearchParams(window.location.search).get(name) || '';
    } catch {
      return '';
    }
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function pickSponsor(poolItems) {
    if (!Array.isArray(poolItems) || poolItems.length === 0) return null;
    const idx = Math.floor(Math.random() * poolItems.length);
    return poolItems[idx];
  }

  function getUnlockKey(packId) {
    return `kitgratis_frontdoor_${packId}`;
  }

  function isUnlocked(packId) {
    try {
      const raw = localStorage.getItem(getUnlockKey(packId));
      if (!raw) return false;
      const parsed = JSON.parse(raw);
      return Boolean(parsed && parsed.ts && Date.now() - parsed.ts < TTL_MS);
    } catch {
      return false;
    }
  }

  function markUnlocked(packId, sponsorUrl, src) {
    try {
      localStorage.setItem(
        getUnlockKey(packId),
        JSON.stringify({ ts: Date.now(), sponsorUrl, src: src || 'direct' })
      );
    } catch {
      // Ignore storage quota errors
    }
  }

  async function initFrontDoorGate(options) {
    const shell = document.getElementById(options.shellId || 'workspace-shell');
    const overlay = document.getElementById(options.overlayId || 'frontdoor-overlay');
    if (!shell || !overlay) return;

    const packId = options.packId || 'default';
    const poolName = options.pool || 'general';
    const dataPath = options.sponsorsPath || '../data/sponsors.json';
    const src = getQueryParam('src');

    if (isUnlocked(packId)) {
      shell.classList.remove('is-locked');
      overlay.hidden = true;
      return;
    }

    shell.classList.add('is-locked');
    overlay.hidden = false;

    let sponsorsData = null;
    try {
      const res = await fetch(dataPath, { cache: 'no-store' });
      if (res.ok) sponsorsData = await res.json();
    } catch {
      sponsorsData = null;
    }

    const poolItems = (sponsorsData && (sponsorsData[poolName] || sponsorsData.general)) || [];
    let currentSponsor = pickSponsor(poolItems);

    const bullets = Array.isArray(options.bullets) ? options.bullets : [];
    const bulletsHtml = bullets.map((b) => `<li>${escapeHtml(b)}</li>`).join('');

    overlay.innerHTML = `
      <div class="frontdoor-card" role="dialog" aria-modal="true" aria-labelledby="fd-title">
        <div class="fd-top">
          <span class="kicker" style="margin:0">1 Tool Interaktif + 2 File Siap Download</span>
          ${src ? `<span class="small muted">via @${escapeHtml(src)}</span>` : ''}
        </div>
        <h2 id="fd-title" style="margin:10px 0 6px">${escapeHtml(options.title || 'Buka Akses Web & File Gratis')}</h2>
        <p class="small muted" style="margin:0 0 12px">${escapeHtml(options.desc || 'Cukup klik 1x halaman sponsor Shopee (~4 detik) untuk membuka seluruh tool & file download gratis tanpa daftar email.')}</p>
        ${bulletsHtml ? `<ul class="fd-bullets">${bulletsHtml}</ul>` : ''}

        <div class="sponsor-preview">
          <div style="min-width:0;flex:1">
            <div class="small muted" style="font-size:11px;font-weight:700;letter-spacing:0.03em">SPONSOR SHOPEE HARI INI</div>
            <div style="font-weight:700;font-size:13.5px;margin-top:2px" id="fd-sponsor-title">
              ${currentSponsor ? escapeHtml(currentSponsor.t) : 'Produk Pilihan Shopee Mall'}
            </div>
            <div class="small muted" id="fd-sponsor-meta">
              ${currentSponsor ? `${escapeHtml(currentSponsor.pf)}${currentSponsor.m ? ' · Shopee Mall' : ''}` : 'Shopee Indonesia'}
            </div>
          </div>
          <button type="button" class="chip" id="fd-reroll-btn" title="Ganti sponsor lain">↻ Ganti</button>
        </div>

        <button type="button" class="btn btn-primary btn-full" id="fd-unlock-btn">
          Buka Akses Gratis via Shopee ↗
        </button>

        <div class="fd-progress-wrap" id="fd-progress-wrap" hidden>
          <div class="meter" style="margin-top:10px">
            <div class="meter-fill" id="fd-progress-bar" style="width:0%"></div>
          </div>
          <div class="small muted" id="fd-status-msg" style="margin-top:6px;text-align:center"></div>
        </div>
      </div>
    `;

    const rerollBtn = document.getElementById('fd-reroll-btn');
    const unlockBtn = document.getElementById('fd-unlock-btn');
    const titleEl = document.getElementById('fd-sponsor-title');
    const metaEl = document.getElementById('fd-sponsor-meta');
    const progressWrap = document.getElementById('fd-progress-wrap');
    const progressBar = document.getElementById('fd-progress-bar');
    const statusMsg = document.getElementById('fd-status-msg');

    if (rerollBtn) {
      rerollBtn.addEventListener('click', () => {
        if (poolItems.length <= 1) return;
        let next = pickSponsor(poolItems);
        if (currentSponsor && next && next.url === currentSponsor.url) {
          next = poolItems[(poolItems.indexOf(next) + 1) % poolItems.length];
        }
        currentSponsor = next;
        if (currentSponsor) {
          titleEl.textContent = currentSponsor.t;
          metaEl.textContent = `${currentSponsor.pf}${currentSponsor.m ? ' · Shopee Mall' : ''}`;
        }
      });
    }

    let timer = null;

    if (unlockBtn) {
      unlockBtn.addEventListener('click', () => {
        const targetUrl = (currentSponsor && currentSponsor.url) || 'https://shopee.co.id/';
        window.open(targetUrl, '_blank', 'noopener,noreferrer');

        const clickedAt = Date.now();
        let step = 0;
        const totalSteps = 4;

        unlockBtn.disabled = true;
        unlockBtn.textContent = 'Membuka Shopee...';
        progressWrap.hidden = false;
        progressBar.style.width = '18%';
        statusMsg.textContent = 'Memverifikasi kunjungan (~4 detik)...';

        function completeUnlock() {
          if (timer) clearInterval(timer);
          document.removeEventListener('visibilitychange', onVisChange);
          progressBar.style.width = '100%';
          statusMsg.textContent = 'Terbuka! Selamat memakai.';
          markUnlocked(packId, targetUrl, src);
          setTimeout(() => {
            shell.classList.remove('is-locked');
            overlay.hidden = true;
          }, 220);
        }

        const onVisChange = () => {
          if (!document.hidden && Date.now() - clickedAt >= 2000) {
            completeUnlock();
          }
        };
        document.addEventListener('visibilitychange', onVisChange);

        if (timer) clearInterval(timer);
        timer = setInterval(() => {
          step += 1;
          const pct = Math.min(95, 18 + step * 20);
          progressBar.style.width = `${pct}%`;
          if (step >= totalSteps) {
            completeUnlock();
          } else {
            statusMsg.textContent = `Membuka akses dalam ${totalSteps - step} detik...`;
          }
        }, 1000);
      });
    }
  }

  function initFeedbackForm(options) {
    const form = document.getElementById(options.formId || 'feedback-form');
    if (!form) return;
    const statusEl = document.getElementById(options.statusId || 'feedback-status');
    const storageKey = `kitgratis_feedback_${options.pageId || 'hub'}`;

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const input = form.querySelector('textarea, input[type="text"]');
      const val = input ? input.value.trim() : '';
      if (!val) {
        if (statusEl) {
          statusEl.innerHTML = '<div class="notice">Tulis saran dulu sebelum kirim ya.</div>';
        }
        return;
      }
      try {
        const existing = JSON.parse(localStorage.getItem(storageKey) || '[]');
        existing.push({ text: val, ts: new Date().toISOString() });
        localStorage.setItem(storageKey, JSON.stringify(existing.slice(-20)));
      } catch {
        // Ignore storage errors
      }
      if (input) input.value = '';
      if (statusEl) {
        statusEl.innerHTML =
          '<div class="ok-box">Saran tersimpan! Kalau lagi buka dari Threads, boleh banget sekalian drop idenya di kolom komentar biar cepat dibaca.</div>';
      }
    });
  }

  window.KitGratis = {
    initFrontDoorGate,
    initFeedbackForm,
    escapeHtml,
    getQueryParam,
  };
})();
