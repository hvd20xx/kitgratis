(function () {
  'use strict';

  const { initSponsorGate, initFeedbackForm } = window.KitGratis;

  const MODES = {
    kos: { needs: 0.55, wants: 0.2, save: 0.25, label: 'Mode Hemat Anak Kos' },
    balanced: { needs: 0.5, wants: 0.3, save: 0.2, label: 'Rule 50/30/20' },
    aggressive: { needs: 0.45, wants: 0.15, save: 0.4, label: 'Kejar Dana Darurat' },
  };

  const RECIPES = [
    {
      title: '1. Ayam Suwir Kemangi Pedas (3 Porsi)',
      cost: '±Rp11.000 / porsi',
      time: '20 menit',
      desc: 'Dada ayam 250g direbus lalu suwir, tumis bawang merah/putih, cabai rawit, daun kemangi, dan sedikit kecap asin. Tahan 3 hari di kulkas dalam food container.',
    },
    {
      title: '2. Telur Balado Kentang Dadu (3 Porsi)',
      cost: '±Rp8.500 / porsi',
      time: '20 menit',
      desc: '4 butir telur rebus + 2 kentang potong dadu. Tumis bumbu halus cabai merah, bawang, tomat, gula merah. Lauk penyelamat minggu tua.',
    },
    {
      title: '3. Tumis Buncis Tahu Kecap (2 Porsi)',
      cost: '±Rp7.000 / porsi',
      time: '12 menit',
      desc: 'Tahu putih potong dadu goreng sebentar, tumis bareng buncis iris serong, bawang putih geprek, saus tiram, dan merica.',
    },
    {
      title: '4. Nasi Goreng Kampung Bumbu Iris (2 Porsi)',
      cost: '±Rp9.000 / porsi',
      time: '10 menit',
      desc: 'Manfaatkan nasi sisa semalam, telur orak-arik, kol iris, bawang merah, terasi bakar sejumput, dan kecap manis.',
    },
    {
      title: '5. Sop Bakso Wortel Bening (3 Porsi)',
      cost: '±Rp9.500 / porsi',
      time: '15 menit',
      desc: 'Cukup pakai 1 panci listrik/kompor: air mendidih + bawang putih geprek, wortel, kentang, bakso sapi, daun bawang, pala bubuk sedikit.',
    },
  ];

  const incomeEl = document.getElementById('income-input');
  const modeEl = document.getElementById('mode-select');
  const rentEl = document.getElementById('rent-input');
  const daysEl = document.getElementById('days-input');
  const statsEl = document.getElementById('budget-stats');
  const barsEl = document.getElementById('budget-bars');
  const recipeEl = document.getElementById('recipe-preview');

  function fmtRp(n) {
    return 'Rp' + Math.max(0, Math.round(n)).toLocaleString('id-ID');
  }

  function renderCalculator() {
    const income = Math.max(0, Number(incomeEl.value) || 0);
    const rent = Math.max(0, Number(rentEl.value) || 0);
    const days = Math.min(31, Math.max(1, Number(daysEl.value) || 30));
    const ratio = MODES[modeEl.value] || MODES.kos;

    const needsBudget = income * ratio.needs;
    const wantsBudget = income * ratio.wants;
    const saveBudget = income * ratio.save;
    const livingAfterRent = Math.max(0, needsBudget - rent);
    const dailyFoodBudget = livingAfterRent / days;

    statsEl.innerHTML = `
      <div class="stat-box">
        <div class="stat-label">Jatah Makan &amp; Harian / Hari</div>
        <div class="stat-value" style="color:var(--accent)">${fmtRp(dailyFoodBudget)}</div>
      </div>
      <div class="stat-box">
        <div class="stat-label">Target Tabungan / Bulan</div>
        <div class="stat-value">${fmtRp(saveBudget)}</div>
      </div>
      <div class="stat-box">
        <div class="stat-label">Dana Jajan / Self-Reward</div>
        <div class="stat-value">${fmtRp(wantsBudget)}</div>
      </div>
    `;

    const rows = [
      {
        name: `Kebutuhan Pokok (${Math.round(ratio.needs * 100)}%) — termasuk kos ${fmtRp(rent)}`,
        val: needsBudget,
        pct: ratio.needs * 100,
      },
      {
        name: `Jajan & Hiburan (${Math.round(ratio.wants * 100)}%)`,
        val: wantsBudget,
        pct: ratio.wants * 100,
      },
      {
        name: `Tabungan & Dana Darurat (${Math.round(ratio.save * 100)}%)`,
        val: saveBudget,
        pct: ratio.save * 100,
      },
    ];

    barsEl.innerHTML = rows
      .map(
        (r) => `
      <div>
        <div style="display:flex;justify-content:space-between;font-size:13px;font-weight:700">
          <span>${r.name}</span>
          <span>${fmtRp(r.val)}</span>
        </div>
        <div class="meter"><div class="meter-fill" style="width:${r.pct}%"></div></div>
      </div>`
      )
      .join('');
  }

  function renderRecipes() {
    recipeEl.innerHTML = RECIPES.map(
      (r) => `
      <div class="card" style="box-shadow:none;background:var(--bg)">
        <h3 style="margin-bottom:4px">${r.title}</h3>
        <div class="small" style="color:var(--accent);font-weight:700;margin-bottom:6px">${r.cost} · ${r.time}</div>
        <p class="small muted" style="margin:0">${r.desc}</p>
      </div>`
    ).join('');
  }

  function init() {
    [incomeEl, modeEl, rentEl, daysEl].forEach((el) => {
      if (el) el.addEventListener('input', renderCalculator);
    });
    renderCalculator();
    renderRecipes();
    initFeedbackForm({ pageId: 'anti-boncos' });

    initSponsorGate({
      packId: 'anti-boncos',
      pool: 'kos_dapur',
      heading: '3. Download Tracker Gaji CSV + Ebook 30 Resep Meal Prep',
      subheading:
        'Buka halaman sponsor Shopee 1x (~4 detik) untuk mengaktifkan tombol download kedua file gratis di bawah.',
      files: [
        {
          title: 'Tracker_Gaji_Anti_Boncos.csv',
          desc: 'Template pengeluaran harian, kategori 50/30/20, dan log tabungan. Langsung buka di Excel atau Google Sheets.',
          href: '../downloads/Tracker_Gaji_Anti_Boncos.csv',
          download: 'Tracker_Gaji_Anti_Boncos.csv',
        },
        {
          title: '30_Resep_Meal_Prep_Hemat.html',
          desc: 'Ebook rapi berisi 30 resep hemat anak kos + daftar belanja mingguan (bisa langsung Ctrl+P -> Save as PDF).',
          href: '../downloads/30_Resep_Meal_Prep_Hemat.html',
          download: '',
        },
      ],
    });
  }

  init();
})();
