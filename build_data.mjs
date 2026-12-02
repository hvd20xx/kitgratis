import fs from 'node:fs';
import path from 'node:path';

const ROOT_DIR = 'e:\\cc';
const OUT_DIR = path.join(ROOT_DIR, 'kitgratis_web', 'data');

const REG_PATH = path.join(ROOT_DIR, 'high_comm_daily_winners.json');
const HI_PATH = path.join(ROOT_DIR, 'shopee_highend_high_comm.json');

function loadJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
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
  if (!Number.isFinite(price) || price < 40000 || price > 8000000) return false;
  return true;
}

function tagMoments(item) {
  const text = `${item.title || ''} ${item.keyword || ''} ${item.cekracun_cat || ''}`.toLowerCase();
  const niche = String(item.niche || '');
  const price = Number(item.price_idr || 0);
  const estComm = Number(item.est_commission_idr || 0);
  const rating = Number(item.rating || 0);
  const isMall = Boolean(item.is_official_shop);
  const tags = new Set();

  if (/(parfum|kado|gift|hampers|jam tangan|sepatu|sneaker|tas|dompet|kopi|espresso|dekor|lampu tidur|aroma|reed diffuser|speaker|earphone|tws|headphone|smartwatch|tumbler|cangkir|mug|sweater|jaket|kemeja|blazer)/.test(text)) {
    tags.add('natal');
  }
  if (/(powerbank|power bank|charger|gan|koper|ransel|tas|tripod|kamera|sunscreen|sunblock|skincare|travel|tumbler|botol minum|sandal|topi|jas hujan|neck pillow|action cam|kipas mini|fan portable|car holder)/.test(text)) {
    tags.add('liburan');
  }
  if (/(dapur|air fryer|blender|chopper|panci|wajan|pan|kompor|rice cooker|oven|toaster|food container|toples|wadah|setrika|steamer|baju|gamis|koko|mukena|sajadah|hijab|karpet|sprei|vacuum|pel|mop)/.test(text)) {
    tags.add('ramadan');
  }
  if (niche === 'A1_Gadget' || /(keyboard|mouse|monitor|meja|kursi|lampu belajar|desk|ssd|usb hub|webcam|mic|microphone|stand|laptop|tablet|router|speaker|earphone|headset|tws|charger)/.test(text)) {
    tags.add('wfh');
  }
  if (niche === 'A4_KosKita' || niche === 'A2_DapurKita' || niche === 'A3_KulitKita') {
    tags.add('harian');
  }
  if (price >= 500000 && estComm >= 50000) {
    tags.add('sultan');
  }

  // Fallback so every item belongs to at least one moment tab
  if (!tags.has('natal') && !tags.has('liburan') && !tags.has('ramadan')) {
    tags.add('harian');
    if (isMall && rating >= 4.8 && price >= 100000) {
      tags.add('natal');
    }
  }

  return Array.from(tags);
}

function toCompactCatalogItem(item, tags) {
  return {
    id: String(item.item_id),
    t: String(item.title).trim(),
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
    t: String(item.title).trim(),
    url: String(item.affiliate_link).trim(),
    pf: String(item.price_formatted || `Rp${Math.round(Number(item.price_idr)).toLocaleString('id-ID')}`),
    m: item.is_official_shop ? 1 : 0,
  };
}

function main() {
  const regRaw = loadJson(REG_PATH);
  const hiRaw = loadJson(HI_PATH);

  const byId = new Map();
  for (const raw of [...regRaw, ...hiRaw]) {
    if (!isValidConsumerItem(raw)) continue;
    const id = String(raw.item_id);
    const prev = byId.get(id);
    const score = Number(raw.payout_velocity_score || raw.conversion_score || 0);
    if (!prev || score > Number(prev.payout_velocity_score || prev.conversion_score || 0)) {
      byId.set(id, raw);
    }
  }

  const allValid = Array.from(byId.values()).sort(
    (a, b) => Number(b.payout_velocity_score || 0) - Number(a.payout_velocity_score || 0)
  );

  // Build balanced ~360-item catalog across moments
  const taggedAll = allValid.map((item) => ({
    raw: item,
    tags: tagMoments(item),
    compact: null,
  }));
  for (const entry of taggedAll) {
    entry.compact = toCompactCatalogItem(entry.raw, entry.tags);
  }

  const targetMoments = ['natal', 'liburan', 'ramadan', 'harian', 'wfh', 'sultan'];
  const selectedIds = new Set();
  const catalog = [];

  // Reserve up to 55 top items per moment first so every tab has rich coverage
  for (const moment of targetMoments) {
    let added = 0;
    for (const entry of taggedAll) {
      if (added >= 55) break;
      if (selectedIds.has(entry.compact.id)) continue;
      if (entry.tags.includes(moment)) {
        selectedIds.add(entry.compact.id);
        catalog.push(entry.compact);
        added += 1;
      }
    }
  }

  // Fill remaining slots up to 360 with highest velocity items
  for (const entry of taggedAll) {
    if (catalog.length >= 360) break;
    if (selectedIds.has(entry.compact.id)) continue;
    selectedIds.add(entry.compact.id);
    catalog.push(entry.compact);
  }

  // Build 4 sponsor pools (top 40 high-velocity items each)
  const hiIds = new Set(hiRaw.filter(isValidConsumerItem).map((x) => String(x.item_id)));

  const kosDapur = allValid
    .filter((x) => x.niche === 'A4_KosKita' || x.niche === 'A2_DapurKita')
    .slice(0, 40)
    .map(toSponsorItem);

  const karirGaya = allValid
    .filter((x) => x.niche === 'A5_GayaKita' || x.niche === 'A1_Gadget')
    .slice(0, 40)
    .map(toSponsorItem);

  const kreatorPrimary = allValid.filter(
    (x) =>
      Number(x.price_idr) >= 200000 &&
      (x.niche === 'A1_Gadget' || hiIds.has(String(x.item_id)))
  );
  const kreatorGadgetFirst = [
    ...kreatorPrimary.filter((x) => x.niche === 'A1_Gadget'),
    ...kreatorPrimary.filter((x) => x.niche !== 'A1_Gadget'),
  ];
  const kreatorHighend = kreatorGadgetFirst.slice(0, 40).map(toSponsorItem);

  const general = allValid.slice(0, 40).map(toSponsorItem);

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

  console.log('Valid unique consumer items:', allValid.length);
  console.log('Catalog items written:', catalog.length);
  console.log('Catalog moment distribution:', momentCounts);
  console.log('Sponsor pool counts:', {
    kos_dapur: kosDapur.length,
    karir_gaya: karirGaya.length,
    kreator_highend: kreatorHighend.length,
    general: general.length,
  });

  const maxPrice = Math.max(...catalog.map((c) => c.p));
  const invalidUrls = catalog.filter((c) => !c.url.startsWith('https://s.shopee.co.id/')).length;
  console.log('Max price in catalog:', maxPrice, 'Invalid URLs:', invalidUrls);
}

main();
