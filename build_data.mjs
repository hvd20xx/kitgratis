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
    s = parts.find((p) => p.length >= 8 && !/^(baru|promo|ready|cod|original|terlaris)\b/i.test(p)) || parts[0];
  }
  s = s.replace(/\b(BARU!|BARU|ORIGINAL|ORI|GARANSI RESMI|TERLARIS|BEST SELLER|COD|PROMO|MURAH|TERMURAH|READY STOCK|FREE ONGKIR)\b/gi, ' ');
  s = s.replace(/^[\s\-–—|:•!,.]+|[\s\-–—|:•!,.]+$/g, '');
  s = s.replace(/\s+/g, ' ').trim();

  if (s.length > 56) {
    const cut = s.slice(0, 56);
    const lastSpace = cut.lastIndexOf(' ');
    s = (lastSpace > 24 ? cut.slice(0, lastSpace) : cut).trim();
  }
  return s || String(raw || '').trim().slice(0, 56);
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
  if (/\b(lift rumah|stiker mobil|decal motor|oli mesin)\b/i.test(title)) return false;
  return true;
}

const NATAL_RE = /\b(natal|christmas|hampers|kado|gift\s*set|parfum|diffuser|aromaterapi|lilin|mug|tumbler|dompet|tas\s*selempang|tas\s*wanita|jam\s*tangan|tws|headphone|speaker|coffee\s*maker|espresso)\b/i;
const NATAL_BAN = /\b(kursi|mobil|stiker|oli|helm|kompor|vacuum|pel|jemuran|lemari|air\s*fryer|toilet|kamar\s*mandi|wc|bayi|mpasi|sampah|sapu|rak\s*sepatu)\b/i;

const LIBURAN_RE = /\b(koper|travel|ransel|bantal\s*leher|powerbank|power\s*bank|sunscreen|tripod|gimbal|adapter|sandal|kacamata|tumbler)\b/i;
const LIBURAN_BAN = /\b(air\s*fryer|oven|purifier|kompor|kursi|meja|panci|lemari|stiker|mobil|espresso|kopi|toilet|wc)\b/i;

const RAMADAN_RE = /\b(sajadah|mukena|koko|gamis|hijab|toples|lebaran|ramadan|hampers|air\s*fryer|oven|blender|chopper|food\s*container|setrika|steamer|panci|rice\s*cooker)\b/i;
const RAMADAN_BAN = /\b(smartwatch|keyboard|mouse|kursi|stiker|mobil|helm|proyektor|bayi|mpasi|toilet|wc)\b/i;

const WFH_RE = /\b(keyboard|mouse|monitor|kursi\s*kerja|kursi\s*ergonomis|meja\s*kerja|lampu\s*meja|ssd|webcam|mic|microphone|tws|earbuds|headphone|charger\s*gan)\b/i;
const GLOBAL_BAN = /\b(mobil|stiker|lift|toilet|wc)\b/i;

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

function toCompactCatalogItem(item, tags) {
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

  // Deduplicate near-identical cleaned titles (keep highest velocity)
  const sortedByScore = Array.from(byId.values()).sort(
    (a, b) => Number(b.payout_velocity_score || 0) - Number(a.payout_velocity_score || 0)
  );
  const seenTitleKeys = new Set();
  const allValid = [];
  for (const item of sortedByScore) {
    const key = cleanTitle(item.title).toLowerCase().replace(/[^a-z0-9\s]/g, '').replace(/\s+/g, ' ').trim().slice(0, 32);
    if (key.length >= 10 && seenTitleKeys.has(key)) continue;
    if (key.length >= 10) seenTitleKeys.add(key);
    allValid.push(item);
  }

  const taggedAll = allValid
    .map((item) => ({
      raw: item,
      tags: tagMoments(item),
    }))
    .filter((entry) => entry.tags.length > 0);

  const targetMoments = ['natal', 'liburan', 'ramadan', 'harian', 'wfh', 'sultan'];
  const selectedMap = new Map();

  for (const moment of targetMoments) {
    const matching = taggedAll
      .filter((e) => e.tags.includes(moment))
      .sort((a, b) => rankWithinMoment(b.raw, moment) - rankWithinMoment(a.raw, moment));

    for (const entry of matching.slice(0, 60)) {
      const id = String(entry.raw.item_id);
      if (!selectedMap.has(id)) {
        selectedMap.set(id, {
          ...toCompactCatalogItem(entry.raw, entry.tags),
          _rank: rankWithinMoment(entry.raw, moment),
        });
      }
    }
  }

  const catalog = Array.from(selectedMap.values())
    .sort((a, b) => b._rank - a._rank)
    .map(({ _rank, ...rest }) => rest);

  // Build 4 sponsor pools (top 40 high-velocity items each, cleaned titles)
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

  console.log('Valid unique consumer items (deduped):', allValid.length);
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
