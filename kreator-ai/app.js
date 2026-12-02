(function () {
  'use strict';

  const { initSponsorGate, initFeedbackForm } = window.KitGratis;

  const FORMAT_SPECS = {
    asmr: {
      camera: 'close-up tactile shot, sharp focus on surface texture and hand interaction',
      audio: 'crisp natural ASMR foley audio, subtle mechanical clicks and ambient room tone, zero background music',
      style: 'photorealistic commercial product macro, 4k clean motion, no text overlays, no watermarks',
    },
    broll: {
      camera: 'cinematic depth of field, gentle parallax motion, 35mm filmic lens feel',
      audio: 'soft natural environmental ambience, clean organic soundscape',
      style: 'high-craft editorial visual, realistic physics, rich shadows, no text overlays',
    },
    faceless: {
      camera: 'clean atmospheric wide-to-medium frame leaving negative space in upper third for captions',
      audio: 'subtle atmospheric drone and crisp sound cue on focal movement',
      style: 'cohesive moody storytelling frame, high contrast subject separation, no distorted faces',
    },
    ugc: {
      camera: 'authentic creator desk POV, natural smartphone stabilization, engaging first-second motion',
      audio: 'real room acoustic foley, natural unboxing and handling sound',
      style: 'believable everyday lifestyle aesthetic, natural skin/material textures, no artificial CGI gloss',
    },
  };

  const LIGHTING_SPECS = {
    morning: 'soft warm morning sunlight streaming from side window with gentle dust motes',
    studio: 'diffused softbox studio key light with clean neutral background and soft contact shadows',
    moody: 'dramatic low-key lighting with subtle warm rim light carving the silhouette',
    outdoor: 'golden hour natural backlight with gentle lens warmth and crisp details',
  };

  const tabContainer = document.getElementById('tool-tabs');
  const panelAi = document.getElementById('panel-ai');
  const panelTr = document.getElementById('panel-trading');

  const aiFormat = document.getElementById('ai-format');
  const aiLighting = document.getElementById('ai-lighting');
  const aiRatio = document.getElementById('ai-ratio');
  const aiSubject = document.getElementById('ai-subject');
  const aiOutput = document.getElementById('ai-output');
  const copyBtn = document.getElementById('copy-prompt-btn');

  const trEquity = document.getElementById('tr-equity');
  const trRisk = document.getElementById('tr-risk');
  const trEntry = document.getElementById('tr-entry');
  const trSl = document.getElementById('tr-sl');
  const trTp = document.getElementById('tr-tp');
  const trStats = document.getElementById('tr-stats');

  function renderPrompt() {
    const spec = FORMAT_SPECS[aiFormat.value] || FORMAT_SPECS.asmr;
    const light = LIGHTING_SPECS[aiLighting.value] || LIGHTING_SPECS.morning;
    const subj = (aiSubject.value || '').trim() || 'minimalist gadget on clean desk';
    const ratio = aiRatio.value;

    const prompt = [
      `Subject: ${subj}.`,
      `Camera & Framing: ${ratio}; ${spec.camera}.`,
      `Lighting: ${light}.`,
      `Audio: ${spec.audio}.`,
      `Quality: ${spec.style}.`,
    ].join('\n');

    aiOutput.textContent = prompt;
  }

  function fmtNum(n) {
    if (!Number.isFinite(n)) return '-';
    if (Math.abs(n) >= 1000) {
      return Math.round(n).toLocaleString('id-ID');
    }
    return Number(n.toFixed(4)).toString();
  }

  function renderTrading() {
    const equity = Math.max(0, Number(trEquity.value) || 0);
    const riskPct = Math.max(0, Number(trRisk.value) || 0);
    const entry = Number(trEntry.value) || 0;
    const sl = Number(trSl.value) || 0;
    const tp = Number(trTp.value) || 0;

    const riskAmount = equity * (riskPct / 100);
    const slDist = Math.abs(entry - sl);
    const tpDist = Math.abs(tp - entry);

    const units = slDist > 0 ? riskAmount / slDist : 0;
    const posValue = units * entry;
    const rr = slDist > 0 ? tpDist / slDist : 0;

    trStats.innerHTML = `
      <div class="stat-box">
        <div class="stat-label">Maks. Risiko Uang (${riskPct}%)</div>
        <div class="stat-value" style="color:var(--accent)">${fmtNum(riskAmount)}</div>
      </div>
      <div class="stat-box">
        <div class="stat-label">Ukuran Posisi (Unit / Nilai)</div>
        <div class="stat-value">${fmtNum(units)} unit</div>
        <div class="small muted">Nilai: ${fmtNum(posValue)}</div>
      </div>
      <div class="stat-box">
        <div class="stat-label">Risk : Reward Ratio</div>
        <div class="stat-value">1 : ${rr > 0 ? rr.toFixed(2) : '-'}</div>
        <div class="small muted">${rr >= 2 ? 'Layak secara R:R' : 'R:R tipis (< 1:2)'}</div>
      </div>
    `;
  }

  function init() {
    if (tabContainer) {
      tabContainer.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-tab]');
        if (!btn) return;
        const tab = btn.getAttribute('data-tab');
        tabContainer.querySelectorAll('.chip').forEach((c) => {
          c.classList.toggle('active', c.getAttribute('data-tab') === tab);
        });
        panelAi.hidden = tab !== 'ai';
        panelTr.hidden = tab !== 'trading';
      });
    }

    [aiFormat, aiLighting, aiRatio, aiSubject].forEach((el) => {
      if (el) el.addEventListener('input', renderPrompt);
    });
    renderPrompt();

    if (copyBtn) {
      copyBtn.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(aiOutput.textContent);
          copyBtn.textContent = '✓ Tersalin!';
          setTimeout(() => {
            copyBtn.textContent = 'Salin Prompt';
          }, 1800);
        } catch {
          copyBtn.textContent = 'Salin manual (Ctrl+C)';
        }
      });
    }

    [trEquity, trRisk, trEntry, trSl, trTp].forEach((el) => {
      if (el) el.addEventListener('input', renderTrading);
    });
    renderTrading();

    initFeedbackForm({ pageId: 'kreator-ai' });

    initSponsorGate({
      packId: 'kreator-ai',
      pool: 'kreator_highend',
      heading: 'Download Pack 50 Prompt Video AI + Template Jurnal Trading',
      subheading:
        'Buka link sponsor Shopee 1x (~4 detik) untuk mengaktifkan tombol download 50 Prompt Video AI & CSV Trading Journal.',
      files: [
        {
          title: '50_Prompt_Video_AI_UGC_Faceless.txt',
          desc: '50 prompt siap pakai untuk Kling, Veo, Hailuo & Flow (ASMR produk, unboxing, B-Roll, dan faceless hook).',
          href: '../downloads/50_Prompt_Video_AI_UGC_Faceless.txt',
          download: '50_Prompt_Video_AI_UGC_Faceless.txt',
        },
        {
          title: 'Trading_Journal_Template.csv',
          desc: 'Template jurnal trading lengkap (pair, setup, emosi, R:R, PnL) + 3 contoh log siap buka di Excel/Sheets.',
          href: '../downloads/Trading_Journal_Template.csv',
          download: 'Trading_Journal_Template.csv',
        },
      ],
    });
  }

  init();
})();
