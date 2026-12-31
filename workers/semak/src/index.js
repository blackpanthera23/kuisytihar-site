// semak.kuisytihar.com: the one job of this Worker is to answer the form on
// kuisytihar.com/semak. POST { "alamat": "kedai.com" } -> the verdicts as JSON.
//
// The address travels in the body, not in the URL, and nothing is written
// anywhere: no storage binding, no console output of an address, and
// observability is off in wrangler.jsonc. The visitor's IP address is used
// only as the rate limiter's key.
import { bacaAlamat, nilai, SemakError } from './nilai.js';
import { buka } from './baca.js';

const MAX_BODY = 2_000;

export default {
  async fetch(request, env) {
    const origin = request.headers.get('origin');
    const allowed = env.ORIGIN.split(' ').includes(origin);
    const headers = {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
      'x-content-type-options': 'nosniff',
      'x-robots-tag': 'noindex',
      vary: 'Origin',
      ...(allowed ? { 'access-control-allow-origin': origin } : {}),
    };
    const send = (status, body, extra = {}) => new Response(JSON.stringify(body), { status, headers: { ...headers, ...extra } });

    if (!allowed) return send(403, { ralat: 'Guna borang di kuisytihar.com/semak.' });
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: { ...headers, 'access-control-allow-methods': 'POST', 'access-control-allow-headers': 'content-type', 'access-control-max-age': '86400' } });
    }
    if (request.method !== 'POST') return send(405, { ralat: 'Guna borang di kuisytihar.com/semak.' }, { allow: 'POST' });

    const ip = request.headers.get('cf-connecting-ip') ?? 'tiada';
    if (!(await env.HAD_ORANG.limit({ key: ip })).success || !(await env.HAD_SEMUA.limit({ key: 'semua' })).success) {
      return send(429, { ralat: 'Terlalu banyak semakan sekarang. Tunggu seminit, kemudian cuba lagi.' }, { 'retry-after': '60' });
    }

    try {
      if (Number(request.headers.get('content-length') ?? 0) > MAX_BODY) throw new SemakError('Alamat ini terlalu panjang.');
      let alamat;
      try {
        alamat = JSON.parse((await request.text()).slice(0, MAX_BODY))?.alamat;
      } catch {
        alamat = '';
      }
      return send(200, nilai(await buka(bacaAlamat(alamat), { larang: [new URL(request.url).hostname] })));
    } catch (error) {
      if (error instanceof SemakError) return send(422, { ralat: error.message });
      console.error('semak:', error?.name ?? 'Error'); // the name only: a message could quote the address
      return send(500, { ralat: 'Ada masalah pada alat ini. Cuba lagi sekejap.' });
    }
  },
};
