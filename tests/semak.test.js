// @vitest-environment happy-dom
// /semak: the address rules and verdicts of the Worker (workers/semak/src/
// nilai.js) and the page's script (src/semak.js). Nothing goes to the network.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { bacaAlamat, faktaKosong, nilai, nyahkod, SemakError } from '../workers/semak/src/nilai.js';
import { alamatDariHash, ENDPOINT, hidupkan, lukis, tanya } from '../src/semak.js';

const root = resolve(import.meta.dirname, '..');
const baris = (r, id) => r.bahagian.flatMap((b) => b.baris).find((row) => row.id === id);
const semak = (fakta = {}, lain = {}) => nilai({ url: 'https://kedai.com/', masa: 200, ...lain, fakta: { ...faktaKosong(), teks: 900, ...fakta } });
const lengkap = {
  title: 'Kabinet dapur Shah Alam',
  h1: 'Kabinet dapur siap pasang',
  meta: { description: 'Ayat.', viewport: 'width=device-width, initial-scale=1' },
  links: ['https://wa.me/60123', 'tel:+60123'],
  scripts: 'fbq("init","1"); gtag("config","G-ABC1234")',
};

describe('the address', () => {
  it('accepts an ordinary public website', () => {
    expect(bacaAlamat(' kedai.com ').href).toBe('https://kedai.com/');
    expect(bacaAlamat('http://www.kedai.com.my/a#b').href).toBe('http://www.kedai.com.my/a');
  });

  it.each(['', 'kedai', 'localhost', 'http://127.0.0.1', 'http://2130706433/', 'http://[::1]/', 'file:///etc/passwd', 'https://a:b@kedai.com', 'kedai.com:8080', 'nas.local', 'x.internal', 'javascript:alert(1)'])('refuses %j', (address) => {
    expect(() => bacaAlamat(address)).toThrow(SemakError);
  });
});

describe('the verdicts', () => {
  it('has nothing to fix on a complete page', () => {
    const r = semak(lengkap);
    expect(r.baiki).toEqual([]);
    expect(baris(r, 'pixel').status).toBe('ada');
    expect(r.bahagian.flatMap((b) => b.baris)).toHaveLength(11);
  });

  it('puts what stops a sale soonest first', () => {
    expect(semak().baiki.map((item) => item.id)).toEqual(['wa', 'phone', 'h1', 'tajuk', 'ayat']);
    expect(semak({ meta: { robots: 'NOINDEX, follow' } }).baiki[0].id).toBe('index');
    expect(semak({}, { robotsHeader: 'noindex' }).baiki[0].id).toBe('index');
  });

  it('asks for WhatsApp only when no other contact is there', () => {
    expect(baris(semak({ links: ['mailto:a@kedai.com'] }), 'wa').status).toBe('taksure');
    expect(baris(semak({ links: ['/cdn-cgi/l/email-protection#a1b2'] }), 'lain').kata).toBe('Jumpa: emel.');
    for (const link of ['/contact-us', 'https://a.com/hubungi-kami/', '#contact', '/contact.html?x=1']) expect(baris(semak({ links: [link] }), 'lain').kata).toBe('Jumpa: page hubungi.');
    expect(baris(semak({ links: ['/contact-lens-murah'] }), 'wa').status).toBe('baiki');
    expect(baris(semak({ links: ['https://kedai.com/wa.me.html'] }), 'wa').status).toBe('baiki');
  });

  it('says "Tak pasti" for what the code cannot show', () => {
    const js = semak({ teks: 0, scripts: '/app.js' });
    expect(js.kosong).toBe(true);
    expect(js.baiki.map((item) => item.id)).toEqual(['phone']);
    expect(semak({ teks: 5 }).kosong).toBe(false);
    expect(baris(semak({ scripts: 'GTM-ABCD12' }), 'pixel').status).toBe('taksure');
  });

  it('decodes entities once', () => {
    expect(nyahkod('A &amp; B &#8211; &#x41; &amp;lt; &foo; &#0;')).toBe('A & B – A &lt; &foo;  ');
  });
});

describe('the page', () => {
  const main = /<main[\s\S]*<\/main>/.exec(readFileSync(resolve(root, 'semak.html'), 'utf8'))[0];
  const kirim = async (alamat) => {
    document.querySelector('#alamat').value = alamat;
    document.querySelector('form').dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }));
    await new Promise((done) => setTimeout(done, 0));
  };

  beforeEach(() => {
    document.body.innerHTML = main;
    location.hash = '';
    Element.prototype.scrollIntoView = () => {};
  });

  it('keeps the button off until the script runs', () => {
    expect(document.querySelector('[data-hantar]').disabled).toBe(true);
    hidupkan(document, { ask: vi.fn() });
    expect(document.querySelector('[data-hantar]').disabled).toBe(false);
  });

  it('draws the answer and never runs what the checked site wrote', async () => {
    const jahat = '<img src=x onerror=alert(1)>';
    hidupkan(document, { ask: async () => semak({ ...lengkap, title: jahat, h1: jahat }) });
    await kirim('kedai.com');
    expect(document.querySelector('[data-hasil]').hidden).toBe(false);
    expect(document.querySelector('[data-h="g-tajuk"]').textContent).toBe(jahat);
    expect(document.querySelector('[data-hasil] img')).toBeNull();
    expect(document.querySelectorAll('.jalan__senarai ul > li')).toHaveLength(11);
    expect(location.hash).toBe('#kedai.com');
  });

  it('shows the reason and returns to the field when a check fails', async () => {
    hidupkan(document, { ask: async () => ({ ralat: 'Tak jumpa.' }) });
    await kirim('x');
    expect(document.querySelector('[role="alert"]').textContent).toBe('Tak jumpa.');
    expect(document.querySelector('#alamat').getAttribute('aria-invalid')).toBe('true');
    expect(document.querySelector('[data-hasil]').hidden).toBe(true);
  });

  it('folds the fixes after the third', () => {
    lukis(semak());
    expect(document.querySelectorAll('.putusan ol > li')).toHaveLength(5);
    expect(document.querySelector('.putusan summary').textContent).toBe('Lagi 2 untuk dibaiki');
  });

  it('reads an address, not its own anchors, from the hash', () => {
    expect(alamatDariHash('#kedai.com')).toBe('kedai.com');
    for (const hash of ['', '#data', '#kaki_lagi', '#%E0%A4%A']) expect(alamatDariHash(hash)).toBeNull();
  });
});

describe('the request', () => {
  it('carries the address in the body, never in the URL', async () => {
    const fetchImpl = vi.fn(async () => new Response(JSON.stringify(semak())));
    await tanya('kedai.com', { fetchImpl });
    const [url, init] = fetchImpl.mock.calls[0];
    expect(url).toBe(ENDPOINT);
    expect(JSON.parse(init.body)).toEqual({ alamat: 'kedai.com' });
  });

  it('turns every failure into one sentence', async () => {
    for (const fetchImpl of [async () => { throw new TypeError('x'); }, async () => new Response('<html>'), async () => new Response('{}')]) {
      expect((await tanya('a.com', { fetchImpl })).ralat).toMatch(/Cuba lagi/);
    }
  });
});

it('the Worker keeps the promise on the page: no storage, no logs', () => {
  const config = readFileSync(resolve(root, 'workers/semak/wrangler.jsonc'), 'utf8');
  expect(config).toContain('"observability": { "enabled": false }');
  expect(config).not.toMatch(/kv_namespaces|d1_databases|r2_buckets|analytics_engine|queues|durable_objects|logpush/);
});
