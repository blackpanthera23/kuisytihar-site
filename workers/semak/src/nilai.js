// Semak website: the address rules and the verdicts. Pure, so the tests run it
// in Node. src/baca.js collects the facts about a page; nilai() turns them into
// what the visitor reads. Only the words here reach the page, plus the checked
// site's own title, description and heading, which src/semak.js sets as text.

export class SemakError extends Error {}

// "kedai.com/apa" -> https://kedai.com/apa. Only ordinary public host names.
export function bacaAlamat(input) {
  const text = String(input ?? '').trim();
  if (text === '') throw new SemakError('Masukkan alamat website dulu, contohnya kedaianda.com.');
  let url;
  try {
    url = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(text) ? text : `https://${text}`);
  } catch {
    throw new SemakError('Alamat ini tak lengkap. Cuba macam ini: kedaianda.com.');
  }
  semakUrl(url);
  url.hash = '';
  return url;
}

export function semakUrl(url) {
  const host = url.hostname.toLowerCase().replace(/\.$/, '');
  const ok =
    /^https?:$/.test(url.protocol) && url.port === '' && !url.username && !url.password &&
    /^(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+(?:[a-z]{2,}|xn--[a-z0-9-]+)$/.test(host) &&
    !/\.(?:local|localhost|internal|test|example|invalid|onion|arpa|lan|home)$/.test(host);
  if (!ok) throw new SemakError('Alamat ini tak lengkap. Cuba macam ini: kedaianda.com.');
}

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', ndash: '–', mdash: '—', hellip: '…', copy: '©', reg: '®', trade: '™', lsquo: '‘', rsquo: '’', ldquo: '“', rdquo: '”', bull: '•', middot: '·' };

// HTMLRewriter hands over text and attributes with their entities undecoded.
export function nyahkod(text) {
  return String(text ?? '').replace(/&(?:#(\d{1,7})|#x([\da-f]{1,6})|([a-z]+));?/gi, (all, dec, hex, name) => {
    if (name) return ENTITIES[name.toLowerCase()] ?? all;
    const code = dec ? Number(dec) : Number.parseInt(hex, 16);
    return code > 0 && code <= 0x10ffff && !(code >= 0xd800 && code <= 0xdfff) ? String.fromCodePoint(code) : ' ';
  });
}

const kemas = (text) => nyahkod(text).replace(/\s+/g, ' ').trim();
const potong = (text, max) => (text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text);

const WHATSAPP = /(?:\/\/(?:www\.)?(?:wa\.me|wa\.link|wasap\.my|(?:api|web|chat)\.whatsapp\.com|whatsapp\.com\/(?:send|channel))\b|^whatsapp:)/i;
// Cloudflare hides addresses from robots by rewriting mailto: links to the
// second form, so this Worker sees that one on many sites.
const EMEL = /^mailto:|\/cdn-cgi\/l\/email-protection/i;
const HUBUNGI = /[/#](?:contact|hubungi)(?:[-_]?(?:us|kami|saya))?(?:\.\w+)?\/?(?:[?#]|$)/i;
const PIXELS = [
  ['Meta', /connect\.facebook\.net\/[^"']*fbevents|\bfbq\s*\(\s*['"]init/i],
  ['TikTok', /analytics\.tiktok\.com|\bttq\.load\s*\(/i],
  ['Google Ads', /['"/=]AW-\d{6,}/],
];
const GTM = /googletagmanager\.com\/gtm\.js|\bGTM-[A-Z0-9]{4,}\b/;
const GA = /googletagmanager\.com\/gtag\/js\?id=G|['"]G-[A-Z0-9]{6,}['"]|google-analytics\.com\/(?:analytics|ga)\.js/;

// The facts baca() starts from, and what nilai() expects.
export const faktaKosong = () => ({ title: '', h1: '', h1Alt: '', meta: {}, links: [], scripts: '', borang: false, teks: 0 });

// status: "ada" (fine), "baiki" (fix), "taksure" (this reading cannot tell).
export function nilai({ url, masa, robotsHeader = '', fakta }) {
  const { links, scripts } = fakta;
  const meta = (name) => kemas(fakta.meta[name]);
  const title = kemas(fakta.title);
  const description = meta('description');
  const h1 = kemas(fakta.h1) || kemas(fakta.h1Alt);
  // A page drawn by JavaScript is nearly empty here: "not found" would be a guess.
  const kosong = fakta.teks < 200 && scripts.trim() !== '';
  const tiada = (row, sebab) => (kosong ? { ...row, status: 'taksure', kata: `${sebab} Page ini dilukis oleh JavaScript, jadi alat ini tak nampak semuanya.`, buat: null } : row);
  const gtm = GTM.test(scripts);
  const pixels = PIXELS.filter(([, pattern]) => pattern.test(scripts)).map(([name]) => name);
  const noindex = /\b(?:noindex|none)\b/i.test(`${meta('robots')} ${meta('googlebot')} ${robotsHeader}`);
  const wa = links.some((href) => WHATSAPP.test(href));
  const lain = [links.some((h) => /^tel:/i.test(h)) && 'telefon', links.some((h) => EMEL.test(h)) && 'emel', fakta.borang && 'borang', links.some((h) => HUBUNGI.test(h)) && 'page hubungi'].filter(Boolean);
  const https = url.startsWith('https:');

  const google = [
    noindex
      ? { id: 'index', status: 'baiki', nama: 'Google dilarang masuk', kata: 'Page ini ada arahan noindex. Google takkan paparkan page ini dalam carian.', buat: 'Buang arahan noindex, kecuali anda memang nak sorokkan page ini.' }
      : { id: 'index', status: 'ada', nama: 'Google boleh masuk', kata: 'Tiada arahan noindex pada page ini.', buat: null },
    title === ''
      ? tiada({ id: 'tajuk', status: 'baiki', nama: 'Tiada tajuk untuk Google', kata: 'Tag title kosong, jadi Google kena teka tajuk sendiri.', buat: 'Tulis apa anda jual dan di mana, dalam lebih kurang 60 aksara.' }, 'Tajuk tak jumpa.')
      : title.length > 65
        ? { id: 'tajuk', status: 'baiki', nama: 'Tajuk mungkin terpotong', kata: `Tajuk ini ${title.length} aksara. Hujungnya mungkin tak nampak di Google.`, buat: 'Letak apa anda jual di depan, dan pendekkan.' }
        : { id: 'tajuk', status: 'ada', nama: 'Ada tajuk untuk Google', kata: `${title.length} aksara, jadi biasanya muat.`, buat: null },
    description === ''
      ? tiada({ id: 'ayat', status: 'baiki', nama: 'Tiada ayat bawah tajuk', kata: 'Google akan ambil mana-mana ayat dari page anda.', buat: 'Tulis satu atau dua ayat: untuk siapa, apa mereka dapat, apa nak buat.' }, 'Ayat ringkasan tak jumpa.')
      : { id: 'ayat', status: 'ada', nama: 'Ada ayat bawah tajuk', kata: 'Google boleh guna ayat ini, walaupun kadang-kadang ia pilih ayat lain.', buat: null },
  ];
  const buka = [
    https
      ? { id: 'https', status: 'ada', nama: 'Sambungan selamat', kata: 'Page dibuka dengan https.', buat: null }
      : { id: 'https', status: 'baiki', nama: 'Sambungan tak selamat', kata: 'Page dibuka tanpa https. Browser boleh tunjuk amaran kepada pelawat.', buat: 'Minta hosting anda hidupkan SSL dan lencongkan semua ke https.' },
    /width\s*=\s*device-width/i.test(meta('viewport'))
      ? { id: 'phone', status: 'ada', nama: 'Disediakan untuk phone', kata: 'Page ikut lebar skrin phone. Rupa sebenar tetap kena tengok sendiri.', buat: null }
      : { id: 'phone', status: 'baiki', nama: 'Belum disediakan untuk phone', kata: 'Page tak ikut lebar skrin, jadi tulisan boleh jadi terlalu kecil.', buat: 'Tambah tag viewport, kemudian tengok page itu di phone anda.' },
    masa <= 800
      ? { id: 'masa', status: 'ada', nama: 'Server cepat menjawab', kata: `${masa} ms sebelum page mula sampai.`, buat: null }
      : masa <= 1800
        ? { id: 'masa', status: 'taksure', nama: 'Server sederhana laju', kata: `${masa} ms sebelum page mula sampai, dalam satu bacaan. Semak sekali lagi untuk pasti.`, buat: null }
        : { id: 'masa', status: 'baiki', nama: 'Server lambat menjawab', kata: `${(masa / 1000).toFixed(1)} saat sebelum page mula sampai, dalam satu bacaan.`, buat: 'Semak sekali lagi. Kalau masih lambat, tanya hosting anda tentang cache.' },
    h1 === ''
      ? tiada({ id: 'h1', status: 'baiki', nama: 'Tiada tajuk utama', kata: 'Page ini tak ada tajuk besar (H1) yang boleh dibaca.', buat: 'Tulis satu ayat di atas sekali: apa anda jual, untuk siapa.' }, 'Tajuk utama tak jumpa.')
      : { id: 'h1', status: 'ada', nama: 'Ada tajuk utama', kata: `Yang orang baca dulu: “${potong(h1, 110)}”. Faham tak apa anda jual?`, buat: null },
  ];
  const hubungi = [
    wa
      ? { id: 'wa', status: 'ada', nama: 'Ada link WhatsApp', kata: 'Orang boleh terus mula chat dari page ini.', buat: null }
      : lain.length > 0
        ? { id: 'wa', status: 'taksure', nama: 'Link WhatsApp tak jumpa', kata: 'Tak jadi masalah kalau anda memang tak guna WhatsApp. Butang dari plugin pun mungkin tak kelihatan pada alat ini.', buat: null }
        : tiada({ id: 'wa', status: 'baiki', nama: 'Cara hubungi tak jumpa', kata: 'Alat ini tak jumpa link WhatsApp, telefon, emel atau borang.', buat: 'Letak link WhatsApp, telefon, emel atau borang di page utama.' }, 'Link WhatsApp tak jumpa.'),
    lain.length > 0
      ? { id: 'lain', status: 'ada', nama: 'Ada cara lain untuk hubungi', kata: `Jumpa: ${lain.join(', ')}.`, buat: null }
      : tiada({ id: 'lain', status: 'taksure', nama: 'Cara lain tak jumpa', kata: 'Tiada link telefon, emel atau borang pada page ini.', buat: null }, 'Telefon, emel dan borang tak jumpa.'),
  ];
  const ukur = [
    pixels.length > 0
      ? { id: 'pixel', status: 'ada', nama: 'Ada pixel iklan', kata: `Jumpa: ${pixels.join(', ')}. Ini tak bermaksud event dia betul.`, buat: null }
      : gtm
        ? { id: 'pixel', status: 'taksure', nama: 'Pixel iklan mungkin dalam Tag Manager', kata: 'Page ini guna Google Tag Manager. Apa yang ada di dalamnya tak nampak dari luar.', buat: null }
        : { id: 'pixel', status: 'taksure', nama: 'Pixel iklan tak jumpa', kata: 'Kalau anda tak run iklan ke website, ini tak jadi masalah. Kalau anda run, iklan itu tak dapat belajar siapa yang bertindak di sini.', buat: null },
    GA.test(scripts) || gtm
      ? { id: 'ga', status: 'ada', nama: 'Ada alat kira pelawat', kata: gtm && !GA.test(scripts) ? 'Jumpa Google Tag Manager.' : 'Jumpa Google Analytics.', buat: null }
      : { id: 'ga', status: 'taksure', nama: 'Google Analytics tak jumpa', kata: 'Mungkin anda guna alat lain. Kalau tak ada langsung, anda tak tahu page mana yang orang baca.', buat: null },
  ];

  const bahagian = [
    { id: 'google', nama: 'Jumpa di Google', baris: google },
    { id: 'buka', nama: 'Buka page', baris: buka },
    { id: 'hubungi', nama: 'Nak hubungi anda', baris: hubungi },
    { id: 'ukur', nama: 'Anda nak tahu iklan jadi ke tak', baris: ukur },
  ];
  // What to fix first: whatever stops a sale soonest.
  const susunan = ['index', 'https', 'wa', 'lain', 'phone', 'masa', 'h1', 'tajuk', 'ayat'];
  const baiki = bahagian.flatMap((b) => b.baris).filter((r) => r.status === 'baiki').sort((a, b) => susunan.indexOf(a.id) - susunan.indexOf(b.id));
  return {
    url,
    host: new URL(url).hostname.replace(/^www\./, ''),
    google: { tajuk: potong(title, 65), ayat: potong(description, 160) },
    kosong,
    baiki: baiki.map(({ id, nama, buat }) => ({ id, nama, buat })),
    bahagian,
  };
}
