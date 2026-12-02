(function () {
  'use strict';

  const { initSponsorGate, initFeedbackForm } = window.KitGratis;

  const ATS_ITEMS = [
    'Layout 1 kolom bersih (tidak pakai desain Canva 2 kolom, ikon grafis, atau text-box bertumpuk).',
    'Tidak memakai progress bar / bintang untuk mengukur skill (tulis level jelas: Mahir / Menengah).',
    'Font standar terbaca mesin: Calibri, Arial, Helvetica, Georgia, atau Plus Jakarta Sans ukuran 10.5–11.5 pt.',
    'File disimpan sebagai PDF berbasis teks (bukan hasil scan/gambar) atau DOCX standar.',
    'Header cukup berisi Nama Lengkap, Kota/Domisili, No. WA, Email profesional, dan link LinkedIn/Portfolio.',
    'Summary singkat 2–3 baris langsung menyebut posisi target dan pencapaian inti.',
    'Pengalaman kerja / organisasi memakai bullet point dimulai dengan kata kerja aktif (Mengelola, Meningkatkan, Menyusun).',
    'Minimal ada 2–3 angka terukur pada pengalaman/proyek (contoh: "menangani 40+ klien/minggu", "efisiensi waktu 25%").',
    'Kata kunci (keywords) di bagian Skills sesuai dengan deskripsi lowongan yang dilamar.',
    'Nama file profesional: CV_NamaLengkap_Posisi.pdf (bukan CV_Revisi_Final_Fix2.pdf).',
  ];

  const HRD_SAMPLES = [
    {
      q: '1. "Ceritakan tentang diri Anda."',
      tip: 'Rumus: Sekarang -> Masa Lalu -> Masa Depan (maks. 60 detik). Jangan baca ulang KTP atau hobi masa kecil.',
      ans: 'Fokus pada latar belakang pendidikan/pengalaman terakhir, 1–2 pencapaian yang relevan dengan lowongan, lalu tutup dengan alasan tertarik melamar posisi tersebut.',
    },
    {
      q: '2. "Apa kelemahan terbesar Anda?"',
      tip: 'Jangan jawab "saya perfeksionis" tanpa bukti. Pilih kelemahan non-fatal dan jelaskan sistem perbaikannya.',
      ans: 'Contoh: Dulu sering sulit membagi waktu saat banyak deadline bersamaan -> sekarang rutin pakai time-blocking & checklist prioritas harian sehingga 6 bulan terakhir tidak pernah telat.',
    },
    {
      q: '3. "Kenapa keluar dari tempat kerja sebelumnya?"',
      tip: 'Pantang menjelekkan atasan atau perusahaan lama.',
      ans: 'Fokus ke pencarian tantangan baru, keselarasan jalur karir, atau kontribusi di skala tim yang lebih cocok dengan posisi yang dilamar sekarang.',
    },
    {
      q: '4. "Berapa ekspektasi gaji Anda?"',
      tip: 'Berikan rentang berbasis riset pasar, bukan angka asal.',
      ans: 'Sebutkan kisaran wajar posisi & kota tersebut, lalu tambahkan bahwa kamu terbuka berdiskusi menyesuaikan paket benefit dan tanggung jawab peran.',
    },
    {
      q: '5. "Kenapa kami harus memilih Anda?"',
      tip: 'Hubungkan kebutuhan di jobdesc dengan bukti nyata yang sudah kamu kerjakan.',
      ans: 'Sebutkan 2 skill inti yang diminta lowongan + 1 contoh hasil terukur dari pekerjaan/magang/organisasi sebelumnya.',
    },
  ];

  const checklistEl = document.getElementById('ats-checklist');
  const scoreEl = document.getElementById('ats-score');
  const barEl = document.getElementById('ats-bar');
  const verdictEl = document.getElementById('ats-verdict');
  const hrdEl = document.getElementById('hrd-preview');

  function updateScore() {
    const checked = checklistEl.querySelectorAll('input:checked').length;
    const pct = Math.round((checked / ATS_ITEMS.length) * 100);
    scoreEl.textContent = `${pct}%`;
    barEl.style.width = `${pct}%`;

    if (pct >= 80) {
      verdictEl.className = 'ok-box';
      verdictEl.textContent = `Mantap (${pct}%): Struktur CV kamu sudah sangat ramah ATS. Tinggal sesuaikan keywords per lowongan sebelum kirim.`;
    } else if (pct >= 50) {
      verdictEl.className = 'notice';
      verdictEl.textContent = `Lumayan (${pct}%): Masih ada beberapa hal teknis yang bikin parser ATS gagal baca. Rapikan pakai template di bawah.`;
    } else {
      verdictEl.className = 'notice';
      verdictEl.textContent = `Perlu Perombakan (${pct}%): Risiko CV tidak terbaca sistem ATS masih tinggi. Disarankan pakai layout 1 kolom bersih di paket template bawah.`;
    }
  }

  function renderChecklist() {
    checklistEl.innerHTML = ATS_ITEMS.map(
      (txt, idx) => `
      <label class="check-item">
        <input type="checkbox" data-idx="${idx}" ${idx < 3 ? 'checked' : ''} />
        <span class="small">${txt}</span>
      </label>`
    ).join('');

    checklistEl.addEventListener('change', updateScore);
    updateScore();
  }

  function renderHrd() {
    hrdEl.innerHTML = HRD_SAMPLES.map(
      (item) => `
      <div class="card" style="box-shadow:none;background:var(--bg)">
        <h3 style="margin-bottom:4px">${item.q}</h3>
        <div class="small" style="color:var(--accent);font-weight:700;margin-bottom:4px">Trik: ${item.tip}</div>
        <p class="small muted" style="margin:0">${item.ans}</p>
      </div>`
    ).join('');
  }

  function init() {
    renderChecklist();
    renderHrd();
    initFeedbackForm({ pageId: 'karir-ats' });

    initSponsorGate({
      packId: 'karir-ats',
      pool: 'karir_gaya',
      heading: '3. Download 3 Template CV ATS + 20 Contekan Interview HRD',
      subheading:
        'Buka link sponsor Shopee 1x (~4 detik) untuk membuka semua template CV ATS (Fresh Grad, Berpengalaman, Admin/Tech) & panduan jawab HRD.',
      files: [
        {
          title: 'Template_CV_ATS_Indonesia.html',
          desc: '3 variasi layout CV ATS 1-kolom siap edit langsung di browser & cetak ke PDF (atau salin ke Word/Docs).',
          href: '../downloads/Template_CV_ATS_Indonesia.html',
          download: '',
        },
        {
          title: 'Contekan_Interview_HRD.html',
          desc: '20 pertanyaan HRD & User paling sering keluar lengkap dengan skrip jawaban metode STAR.',
          href: '../downloads/Contekan_Interview_HRD.html',
          download: '',
        },
      ],
    });
  }

  init();
})();
