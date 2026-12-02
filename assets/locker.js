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

  function pickSponsor(poolItems) {
    if (!Array.isArray(poolItems) || poolItems.length === 0) return null;
    const idx = Math.floor(Math.random() * poolItems.length);
    return poolItems[idx];
  }

  function getUnlockKey(packId) {
    return `kitgratis_unlock_${packId}`;
  }

  function isUnlocked(packId) {
    try {
      const raw = localStorage.getItem(getUnlockKey(packId));
      if (!raw) return false;
      const parsed = JSON.parse(raw);
      if (!parsed || !parsed.ts) return false;
      return Date.now() - parsed.ts < TTL_MS;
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

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  async function initSponsorGate(options) {
    const container = document.getElementById(options.containerId || 'sponsor-gate');
    if (!container) return;

    const packId = options.packId || 'default';
    const poolName = options.pool || 'general';
    const files = Array.isArray(options.files) ? options.files : [];
    const dataPath = options.sponsorsPath || '../data/sponsors.json';
    const src = getQueryParam('src');

    let sponsorsData = null;
    try {
      const res = await fetch(dataPath, { cache: 'no-store' });
      if (res.ok) sponsorsData = await res.json();
    } catch {
      sponsorsData = null;
    }

    const poolItems =
      (sponsorsData && (sponsorsData[poolName] || sponsorsData.general)) || [];
    let currentSponsor = pickSponsor(poolItems);

    const unlockedInitially = isUnlocked(packId);

    const fileCardsHtml = files
      .map(
        (f, i) => `
      <div class="download-item">
        <div>
          <div style="font-weight:700;font-size:14px">${escapeHtml(f.title)}</div>
          <div class="small muted" style="margin-top:4px">${escapeHtml(f.desc)}</div>
        </div>
        <a
          class="btn ${unlockedInitially ? 'btn-success' : 'btn-disabled'}"
          data-gate-download="${i}"
          href="${escapeHtml(f.href)}"
          ${f.download ? `download="${escapeHtml(f.download)}"` : ''}
          target="_blank"
          rel="noopener"
        >${unlockedInitially ? 'Download / Buka File →' : 'Terkunci (Klik Langkah 1 dulu)'}</a>
      </div>`
      )
      .join('');

    container.innerHTML = `
      <div class="gate-box">
        <div class="gate-header">
          <div>
            <h3 style="margin:0">${escapeHtml(options.heading || 'Ambil Paket File Lengkap (Gratis)')}</h3>
            <div class="small muted">${escapeHtml(options.subheading || '100% gratis tanpa daftar email. Cukup bantu klik 1 sponsor Shopee untuk membuka semua tombol download.')}</div>
          </div>
          <span class="gate-badge ${unlockedInitially ? 'unlocked' : ''}" id="gate-status-badge">
            ${unlockedInitially ? '✓ Terbuka (24 Jam)' : '🔒 Belum Terbuka'}
          </span>
        </div>

        <div class="sponsor-preview" id="gate-sponsor-preview">
          <div>
            <div class="small muted">Sponsor Pilihan Hari Ini ${src ? `(via @${escapeHtml(src)})` : ''}</div>
            <div style="font-weight:700;font-size:14px" id="gate-sponsor-title">
              ${currentSponsor ? escapeHtml(currentSponsor.t) : 'Rekomendasi Pilihan Shopee Mall'}
            </div>
            <div class="small muted" id="gate-sponsor-meta">
              ${currentSponsor ? `${escapeHtml(currentSponsor.pf)}${currentSponsor.m ? ' · Shopee Mall' : ''}` : 'Shopee Indonesia'}
            </div>
          </div>
          <button type="button" class="chip" id="gate-reroll-btn" title="Ganti produk sponsor lain">↻ Ganti Sponsor</button>
        </div>

        <div class="gate-actions">
          <button type="button" class="btn btn-primary" id="gate-step1-btn">
            ${unlockedInitially ? '✓ Sponsor Sudah Diklik (Klik Lagi Jika Mau Cek)' : '1. Buka Link Sponsor di Shopee (Dukung Gratis)'}
          </button>
          <span class="small muted" id="gate-timer-msg" style="align-self:center">
            ${unlockedInitially ? 'Semua file siap diunduh di bawah.' : 'Setelah halaman Shopee terbuka ~4 detik, tombol download otomatis aktif.'}
          </span>
        </div>

        <div class="download-list">
          ${fileCardsHtml}
        </div>
      </div>
    `;

    const rerollBtn = document.getElementById('gate-reroll-btn');
    const step1Btn = document.getElementById('gate-step1-btn');
    const titleEl = document.getElementById('gate-sponsor-title');
    const metaEl = document.getElementById('gate-sponsor-meta');
    const badgeEl = document.getElementById('gate-status-badge');
    const timerMsg = document.getElementById('gate-timer-msg');
    const downloadBtns = container.querySelectorAll('[data-gate-download]');

    function setUnlockedUI() {
      badgeEl.textContent = '✓ Terbuka (24 Jam)';
      badgeEl.classList.add('unlocked');
      step1Btn.textContent = '✓ Sponsor Terverifikasi — File Terbuka';
      timerMsg.textContent = 'Terima kasih! Semua file di bawah sekarang bisa langsung didownload.';
      downloadBtns.forEach((btn) => {
        btn.classList.remove('btn-disabled');
        btn.classList.add('btn-success');
        btn.textContent = 'Download / Buka File →';
      });
    }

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

    let countdownTimer = null;

    if (step1Btn) {
      step1Btn.addEventListener('click', () => {
        const targetUrl =
          (currentSponsor && currentSponsor.url) || 'https://shopee.co.id/';
        window.open(targetUrl, '_blank', 'noopener,noreferrer');

        if (isUnlocked(packId)) {
          setUnlockedUI();
          return;
        }

        const clickedAt = Date.now();
        let remaining = 4;
        if (countdownTimer) clearInterval(countdownTimer);
        step1Btn.disabled = true;
        timerMsg.textContent = `Membuka Shopee... verifikasi otomatis dalam ${remaining} detik`;

        function completeUnlock() {
          if (countdownTimer) clearInterval(countdownTimer);
          step1Btn.disabled = false;
          markUnlocked(packId, targetUrl, src);
          setUnlockedUI();
        }

        const onVisChange = () => {
          if (!document.hidden && Date.now() - clickedAt >= 2000) {
            document.removeEventListener('visibilitychange', onVisChange);
            completeUnlock();
          }
        };
        document.addEventListener('visibilitychange', onVisChange);

        countdownTimer = setInterval(() => {
          remaining -= 1;
          if (remaining <= 0) {
            document.removeEventListener('visibilitychange', onVisChange);
            completeUnlock();
          } else {
            timerMsg.textContent = `Membuka Shopee... verifikasi otomatis dalam ${remaining} detik`;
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
          '<div class="ok-box">Saran tersimpan! Kalau lagi buka dari Threads, boleh banget sekalian drop idenya di kolom komentar biar bisa langsung dibaca & dikerjain.</div>';
      }
    });
  }

  window.KitGratis = {
    initSponsorGate,
    initFeedbackForm,
    escapeHtml,
    getQueryParam,
  };
})();
