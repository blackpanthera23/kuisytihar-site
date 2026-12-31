// Opens one public page and collects the facts nilai.js needs, with the
// Workers runtime's own streaming parser (HTMLRewriter). The page itself is
// never returned or kept.
import { faktaKosong, SemakError, semakUrl } from './nilai.js';

export const MAX_BYTES = 2_000_000;
const MAX_SCRIPT = 400_000; // characters of inline script kept for the pixel check
const MAX_LINKS = 3_000;
const TIMEOUT_MS = 12_000;
const MAX_HOPS = 5;
const AGENT = 'Mozilla/5.0 (compatible; SemakWebsite/1.0)';
const META = new Set(['description', 'robots', 'googlebot', 'viewport']);

// Ends the stream at the limit, so a huge file costs no more than a normal page.
function had(max) {
  let size = 0;
  return new TransformStream({
    transform(chunk, controller) {
      size += chunk.byteLength;
      if (size > max) controller.terminate();
      else controller.enqueue(chunk);
    },
  });
}

export async function kumpul(response) {
  const f = faktaKosong();
  let titles = 0;
  let headings = 0;
  const rewriter = new HTMLRewriter()
    // SVG icons carry <title> too: only the first title in the head counts.
    .on('head > title', { element() { titles += 1; }, text(t) { if (titles === 1 && f.title.length < 1000) f.title += t.text; } })
    .on('meta[name][content]', { element(e) {
      const name = e.getAttribute('name').trim().toLowerCase();
      if (META.has(name) && f.meta[name] === undefined) f.meta[name] = e.getAttribute('content').slice(0, 2000);
    } })
    .on('h1', { element() { headings += 1; }, text(t) { if (headings === 1 && f.h1.length < 1000) f.h1 += t.lastInTextNode ? `${t.text} ` : t.text; } })
    .on('h1 img[alt]', { element(e) { if (headings === 1) f.h1Alt ||= e.getAttribute('alt').slice(0, 300); } })
    .on('a[href]', { element(e) { if (f.links.length < MAX_LINKS) f.links.push(e.getAttribute('href').trim().slice(0, 300)); } })
    .on('script', {
      element(e) { const src = e.getAttribute('src'); if (src && f.scripts.length < MAX_SCRIPT) f.scripts += `\n${src.slice(0, 500)}\n`; },
      text(t) { if (f.scripts.length < MAX_SCRIPT) f.scripts += t.text; },
    })
    .on('form textarea, form input[type="email" i], form input[type="tel" i]', { element() { f.borang = true; } })
    .on('p, h1, h2, h3, li', { text(t) { if (f.teks < 1000) f.teks += t.text.trim().length; } });
  const cut = new Response(response.body?.pipeThrough(had(MAX_BYTES)) ?? '', { headers: { 'content-type': response.headers.get('content-type') ?? 'text/html' } });
  await rewriter.transform(cut).body.pipeTo(new WritableStream());
  return f;
}

// Follows redirects by hand, so every hop passes the same address check.
export async function buka(start, { larang = [] } = {}) {
  let url = start;
  const signal = AbortSignal.timeout(TIMEOUT_MS);
  for (let hop = 0; hop <= MAX_HOPS; hop += 1) {
    semakUrl(url);
    if (larang.includes(url.hostname)) throw new SemakError('Alamat ini tak boleh disemak.');
    const began = performance.now();
    let response;
    try {
      response = await fetch(url, { redirect: 'manual', signal, headers: { 'user-agent': AGENT, accept: 'text/html,*/*;q=0.5', 'accept-language': 'ms,en;q=0.8' } });
    } catch (error) {
      if (signal.aborted || error.name === 'TimeoutError') throw new SemakError('Website ini tak menjawab dalam 12 saat. Cuba lagi sekejap.');
      throw new SemakError('Website ini tak dapat dibuka. Semak ejaan alamatnya.');
    }
    const masa = Math.round(performance.now() - began);
    const next = response.headers.get('location');
    if (response.status >= 300 && response.status < 400 && next) {
      await response.body?.cancel();
      try {
        url = new URL(next, url);
      } catch {
        throw new SemakError('Website ini melencong ke alamat yang rosak.');
      }
      continue;
    }
    const reject = async (message) => {
      await response.body?.cancel();
      throw new SemakError(message);
    };
    // 52x and 530 are how Cloudflare reports a name or server it cannot reach.
    if (response.status >= 520 && response.status <= 530) await reject('Website ini tak dapat dibuka. Semak ejaan alamatnya.');
    if ([401, 403, 429, 503].includes(response.status)) await reject(`Website ini menyekat semakan automatik (kod ${response.status}). Itu tak bermaksud ia rosak.`);
    if (!response.ok) await reject(`Website ini membalas dengan ralat ${response.status}.`);
    if (!/html/i.test(response.headers.get('content-type') ?? 'text/html')) await reject('Alamat ini bukan page website.');
    try {
      return { url: url.href, masa, robotsHeader: response.headers.get('x-robots-tag') ?? '', fakta: await kumpul(response) };
    } catch {
      throw new SemakError('Page ini terputus separuh jalan. Cuba lagi sekejap.');
    }
  }
  throw new SemakError('Website ini asyik melencong ke alamat lain.');
}
