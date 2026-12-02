import fs from 'node:fs';
import path from 'node:path';

const ROOT_DIR = 'e:\\cc';
const WEB_DIR = path.join(ROOT_DIR, 'kitgratis_web');
const OUT_DIR = path.join(WEB_DIR, 'data');

const REG_PATH = path.join(ROOT_DIR, 'high_comm_daily_winners.json');
const HI_PATH = path.join(ROOT_DIR, 'shopee_highend_high_comm.json');

function loadJsonIfExists(filePath) {
  if (!fs.existsSync(filePath)) return [];
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function cleanTitle(raw) {
  let s = String(raw || '').trim();
  s = s.replace(/\[[^\]]*\]/g, ' ');
  s = s.replace(/\(([^)]*(garansi|resmi|promo|ori|original|voucher|diskon|free|bonus|cod|murah|terlaris|new|ready)[^)]*)\)/gi, ' ');
  const parts = s.split(/\s*(?:\||—|–|\s-\s)\s*/).map((p) => p.trim()).filter(Boolean);
  if (parts.length > 0) {
    const firstGoodIdx = parts.findIndex((p) => p.length >= 6 && !/^(baru|promo|ready|cod|original|terlaris)\b/i.test(p));
    const idx = firstGoodIdx >= 0 ? firstGoodIdx : 0;
    s = parts[idx];
    if (s.length < 20 && parts[idx + 1] && !/^(baru|promo|ready|cod|original|terlaris)\b/i.test(parts[idx + 1])) {
      s = `${s} - ${parts[idx + 1]}`;
    }
  }
  s = s.replace(/\b(BARU!|BARU|ORIGINAL|ORI|GARANSI RESMI|TERLARIS|BEST SELLER|COD|PROMO|MURAH|TERMURAH|READY STOCK|FREE ONGKIR)\b/gi, ' ');
  s = s.replace(/^[\s\-–—|:•!,.]+|[\s\-–—|:•!,.]+$/g, '');
  s = s.replace(/\s+/g, ' ').trim();

  if (s.length > 52) {
    const cut = s.slice(0, 52);
    const lastSpace = cut.lastIndexOf(' ');
    s = (lastSpace > 22 ? cut.slice(0, lastSpace) : cut).trim();
  }
  return s || String(raw || '').trim().slice(0, 52);
}

function isValidConsumerItem(item) {
  if (!item || typeof item !== 'object') return false;
  const url = String(item.affiliate_link || '').trim();
  const img = String(item.image_url || '').trim();
  const title = String(item.title || '').trim();
  const price = Number(item.price_idr || 0);
  if (!url.startsWith('https://s.shopee.co.id/')) return false;
  if (!img.startsWith('http')) return false;
  if (!title || title.length < 4) return false;
  if (!Number.isFinite(price) || price < 30000 || price > 8000000) return false;
  if (/\b(lift rumah|stiker|decal|oli mesin|mobil|motor|helm|toilet|wc|bayi|mpasi)\b/i.test(title)) return false;
  return true;
}

const NATAL_RE = /\b(natal|christmas|hampers|kado|gift\s*set|parfum|diffuser|aromaterapi|lilin|mug|tumbler|dompet|tas\s*selempang|tas\s*wanita|jam\s*tangan|tws|headphone|speaker|coffee\s*maker|espresso)\b/i;
const NATAL_BAN = /\b(kursi|mobil|motor|stiker|oli|helm|kompor|vacuum|pel|jemuran|lemari|air\s*fryer|toilet|kamar\s*mandi|wc|bayi|mpasi|sampah|sapu|rak\s*sepatu)\b/i;

const LIBURAN_RE = /\b(koper|travel|ransel|bantal\s*leher|powerbank|power\s*bank|sunscreen|tripod|gimbal|adapter|sandal|kacamata|tumbler)\b/i;
const LIBURAN_BAN = /\b(air\s*fryer|oven|purifier|kompor|kursi|meja|panci|lemari|stiker|mobil|motor|espresso|kopi|toilet|wc|bayi|mpasi)\b/i;

const RAMADAN_RE = /\b(sajadah|mukena|koko|gamis|hijab|toples|lebaran|ramadan|hampers|air\s*fryer|oven|blender|chopper|food\s*container|setrika|steamer|panci|rice\s*cooker)\b/i;
const RAMADAN_BAN = /\b(smartwatch|keyboard|mouse|kursi|stiker|mobil|motor|helm|proyektor|bayi|mpasi|toilet|wc)\b/i;

const WFH_RE = /\b(keyboard|mouse|monitor|kursi\s*kerja|kursi\s*ergonomis|meja\s*kerja|lampu\s*meja|ssd|webcam|mic|microphone|tws|earbuds|headphone|charger\s*gan)\b/i;
const GLOBAL_BAN = /\b(mobil|motor|stiker|helm|oli|lift|toilet|wc|bayi|mpasi)\b/i;

function tagMoments(item) {
  const text = `${item.title || ''} ${item.keyword || ''}`.toLowerCase();
  const niche = String(item.niche || '');
  const price = Number(item.price_idr || 0);
  const estComm = Number(item.est_commission_idr || 0);
  const tags = new Set();

  if (price >= 60000 && price <= 1500000 && NATAL_RE.test(text) && !NATAL_BAN.test(text)) {
    tags.add('natal');
  }
  if (LIBURAN_RE.test(text) && !LIBURAN_BAN.test(text)) {
    tags.add('liburan');
  }
  if (RAMADAN_RE.test(text) && !RAMADAN_BAN.test(text)) {
    tags.add('ramadan');
  }
  if ((niche === 'A4_KosKita' || niche === 'A2_DapurKita' || niche === 'A3_KulitKita') && price <= 650000 && !GLOBAL_BAN.test(text)) {
    tags.add('harian');
  }
  if ((niche === 'A1_Gadget' || WFH_RE.test(text)) && !GLOBAL_BAN.test(text)) {
    tags.add('wfh');
  }
  if (price >= 500000 && price <= 7000000 && estComm >= 50000 && !GLOBAL_BAN.test(text)) {
    tags.add('sultan');
  }

  return Array.from(tags);
}

function buildCuratedNote(item) {
  const t = String(item.title || '').toLowerCase();
  if (/air fryer/.test(t)) return 'Masak praktis low watt, aman buat listrik rumah atau kos.';
  if (/oven|toaster/.test(t)) return 'Panggang praktis & hemat daya, cocok buat menu keluarga.';
  if (/panci|wajan|cookware|grill pan/.test(t)) return 'Anti lengket & awet buat masak harian sampai stok lebaran.';
  if (/blender|chopper|juicer/.test(t)) return 'Halusin bumbu atau bikin jus cepat tanpa ribet.';
  if (/coffee|espresso|kettle/.test(t)) return 'Seduh kopi ala kafe dari rumah tanpa keluar biaya harian.';
  if (/setrika|steamer/.test(t)) return 'Rapiin baju cepat sebelum berangkat kerja atau mudik.';
  if (/tripod|gimbal/.test(t)) return 'Bikin rekaman video jalan-jalan atau konten tetap stabil.';
  if (/powerbank|power bank/.test(t)) return 'Fast charging ringkas, aman dibawa traveling seharian.';
  if (/charger gan|adapter/.test(t)) return 'Satu kepala charger ringkas buat laptop & HP sekaligus.';
  if (/koper|ransel|tote bag|\btas\b/.test(t)) return 'Muat banyak tapi tetap ringan dibawa commuting & liburan.';
  if (/parfum|diffuser|aromaterapi|lilin/.test(t)) return 'Wangi tahan lama & kemasannya rapi, aman buat kado.';
  if (/dompet|jam tangan|smartwatch/.test(t)) return 'Kesan rapi & kepake tiap hari, cocok untuk hadiah.';
  if (/tumbler|botol minum/.test(t)) return 'Stainless tahan suhu lama, wajib bawa pas jalan & kerja.';
  if (/tws|earbuds|headphone|speaker/.test(t)) return 'Audio jernih buat meeting, fokus kerja, atau denger musik.';
  if (/keyboard|mouse|webcam|mic|\bssd\b/.test(t)) return 'Bikin setup meja kerja lebih rapi, cepat, dan nyaman.';
  if (/kursi/.test(t)) return 'Duduk lama lebih nyaman, bantu jaga postur pas WFH.';
  if (/purifier|humidifier/.test(t)) return 'Bantu jaga udara kamar tetap segar & minim debu.';
  if (/vacuum|\bpel\b|\bmop\b/.test(t)) return 'Bersih-bersih kamar atau rumah jadi jauh lebih enteng.';
  if (/pisau|food container|toples/.test(t)) return 'Bantu dapur lebih terorganisir & stok meal prep awet.';
  if (/sunscreen|skincare|serum|facial/.test(t)) return 'Ringan dipakai harian dan praktis masuk pouch travel.';
  if (/sprei|bantal|cotton|selimut|handuk/.test(t)) return 'Bahan adem & lembut biar istirahat malam lebih nyenyak.';
  if (item.is_official_shop && Number(item.rating || 0) >= 4.85) {
    return 'Dari Official Store dengan rating tinggi & ulasan solid.';
  }
  return 'Banyak dipilih pembeli dengan rating stabil di atas 4.7.';
}

function rankWithinMoment(item, moment) {
  const accessiblePrice = item.price_idr >= 35000 && item.price_idr <= 500000 ? 1 : 0;
  const mall = item.is_official_shop ? 1 : 0;
  const ratingBoost = Number(item.rating || 0) >= 4.85 ? 1 : 0;
  const baseVelocity = Math.log10(Math.max(10, Number(item.payout_velocity_score || 10)));
  if (moment === 'sultan') {
    return (mall * 100) + baseVelocity * 10;
  }
  return (accessiblePrice * 300) + (mall * 120) + (ratingBoost * 40) + baseVelocity;
}

function toCompactCatalogItem(item, tags, tiersByMoment) {
  return {
    id: String(item.item_id),
    t: cleanTitle(item.title),
    p: Math.round(Number(item.price_idr)),
    pf: String(item.price_formatted || `Rp${Math.round(Number(item.price_idr)).toLocaleString('id-ID')}`),
    r: Number(Number(item.rating || 4.8).toFixed(2)),
    s: String(item.sold_text || item.sold || ''),
    m: item.is_official_shop ? 1 : 0,
    img: String(item.image_url).trim(),
    url: String(item.affiliate_link).trim(),
    n: String(item.niche || ''),
    note: buildCuratedNote(item).slice(0, 68),
    tiers: tiersByMoment[String(item.item_id)] || {},
    tags,
  };
}

function toSponsorItem(item) {
  return {
    t: cleanTitle(item.title),
    url: String(item.affiliate_link).trim(),
    pf: String(item.price_formatted || `Rp${Math.round(Number(item.price_idr)).toLocaleString('id-ID')}`),
    m: item.is_official_shop ? 1 : 0,
  };
}

function main() {
  const regRaw = loadJsonIfExists(REG_PATH);
  const hiRaw = loadJsonIfExists(HI_PATH);

  const byId = new Map();
  for (const raw of [...regRaw, ...hiRaw]) {
    if (!isValidConsumerItem(raw)) continue;
    const id = String(raw.item_id);
    const prev = byId.get(id);
    const score = Number(raw.payout_velocity_score || 0);
    if (!prev || score > Number(prev.payout_velocity_score || 0)) {
      byId.set(id, raw);
    }
  }

  const sortedByScore = Array.from(byId.values()).sort(
    (a, b) => Number(b.payout_velocity_score || 0) - Number(a.payout_velocity_score || 0)
  );

  // Strict dedup: normalized 16-char prefix AND same shop_id + similar price/title
  const seenPrefixes = new Set();
  const seenShopBuckets = new Set();
  const allValid = [];

  for (const item of sortedByScore) {
    const cleaned = cleanTitle(item.title);
    const alnum = cleaned.toLowerCase().replace(/[^a-z0-9]/g, '');
    const prefix16 = alnum.slice(0, 16);
    const shopBucket = `${item.shop_id}_${alnum.slice(0, 12)}_${Math.round(Number(item.price_idr) / 50000)}`;

    if (prefix16.length >= 10 && seenPrefixes.has(prefix16)) continue;
    if (seenShopBuckets.has(shopBucket)) continue;

    if (prefix16.length >= 10) seenPrefixes.add(prefix16);
    seenShopBuckets.add(shopBucket);
    allValid.push(item);
  }

  const taggedAll = allValid
    .map((item) => ({
      raw: item,
      tags: tagMoments(item),
    }))
    .filter((entry) => entry.tags.length > 0);

  const targetMoments = ['natal', 'liburan', 'ramadan', 'harian', 'wfh', 'sultan'];
  const selectedRawById = new Map();
  const tiersByItemId = {};

  function setTier(itemId, moment, label) {
    if (!tiersByItemId[itemId]) tiersByItemId[itemId] = {};
    tiersByItemId[itemId][moment] = label;
  }

  for (const moment of targetMoments) {
    const matching = taggedAll
      .filter((e) => e.tags.includes(moment))
      .sort((a, b) => rankWithinMoment(b.raw, moment) - rankWithinMoment(a.raw, moment))
      .slice(0, 24);

    if (matching.length > 0) {
      setTier(String(matching[0].raw.item_id), moment, 'Pilihan Utama');

      const hemat = matching.find(
        (e, i) => i > 0 && Number(e.raw.price_idr) < 250000 && Number(e.raw.rating || 0) >= 4.8
      ) || matching.find((e, i) => i > 0 && Number(e.raw.price_idr) < 350000);
      if (hemat) {
        setTier(String(hemat.raw.item_id), moment, 'Paling Hemat');
      }

      const upgrade = matching
        .filter((e, i) => i > 0 && String(e.raw.item_id) !== String(hemat?.raw?.item_id))
        .sort((a, b) => (b.raw.is_official_shop ? 1 : 0) - (a.raw.is_official_shop ? 1 : 0) || b.raw.price_idr - a.raw.price_idr)[0];
      if (upgrade) {
        setTier(String(upgrade.raw.item_id), moment, 'Versi Upgrade');
      }
    }

    for (const entry of matching) {
      const id = String(entry.raw.item_id);
      if (!selectedRawById.has(id)) {
        selectedRawById.set(id, {
          entry,
          rank: rankWithinMoment(entry.raw, moment),
        });
      }
    }
  }

  const catalog = Array.from(selectedRawById.values())
    .sort((a, b) => b.rank - a.rank)
    .map(({ entry }) => toCompactCatalogItem(entry.raw, entry.tags, tiersByItemId));

  // Build 4 sponsor pools (top 40 high-velocity items each)
  const hiIds = new Set(hiRaw.filter(isValidConsumerItem).map((x) => String(x.item_id)));

  const kosDapur = allValid
    .filter((x) => (x.niche === 'A4_KosKita' || x.niche === 'A2_DapurKita') && x.price_idr <= 1500000)
    .slice(0, 40)
    .map(toSponsorItem);

  const karirGaya = allValid
    .filter((x) => (x.niche === 'A5_GayaKita' || x.niche === 'A1_Gadget') && x.price_idr <= 1500000)
    .slice(0, 40)
    .map(toSponsorItem);

  const kreatorPrimary = allValid.filter(
    (x) =>
      Number(x.price_idr) >= 200000 &&
      Number(x.price_idr) <= 4000000 &&
      (x.niche === 'A1_Gadget' || hiIds.has(String(x.item_id)))
  );
  const kreatorHighend = [
    ...kreatorPrimary.filter((x) => x.niche === 'A1_Gadget'),
    ...kreatorPrimary.filter((x) => x.niche !== 'A1_Gadget'),
  ]
    .slice(0, 40)
    .map(toSponsorItem);

  const general = allValid
    .filter((x) => x.price_idr <= 1500000)
    .slice(0, 40)
    .map(toSponsorItem);

  const sponsors = {
    kos_dapur: kosDapur,
    karir_gaya: karirGaya,
    kreator_highend: kreatorHighend,
    general,
  };

  fs.mkdirSync(OUT_DIR, { recursive: true });
  fs.writeFileSync(path.join(OUT_DIR, 'catalog.json'), JSON.stringify(catalog), 'utf8');
  fs.writeFileSync(path.join(OUT_DIR, 'sponsors.json'), JSON.stringify(sponsors), 'utf8');

  const momentCounts = {};
  for (const m of targetMoments) {
    momentCounts[m] = catalog.filter((c) => c.tags.includes(m)).length;
  }

  console.log('Valid unique consumer items (strict dedup):', allValid.length);
  console.log('Catalog items written:', catalog.length);
  console.log('Moment counts:', momentCounts);
  console.log('Sponsor pools:', {
    kos_dapur: kosDapur.length,
    karir_gaya: karirGaya.length,
    kreator_highend: kreatorHighend.length,
    general: general.length,
  });
}

main();
