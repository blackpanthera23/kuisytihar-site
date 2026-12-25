// Entry for /klinik and /klinik/privasi: style Satah Ukur, the shared anchors
// and the funnel review form.
//
// The form inserts one row in funnel_review_requests through the database's
// REST API. The key below is the publishable one, made to be public: the
// database lets it add a row and nothing else, and checks lengths and consent
// itself. Prefer: return=minimal is required, because the key cannot read the
// row back. Nothing the visitor types goes to a URL, the console or storage.
import './ukur.css';
import './klinik.css';
import './site.js';

export const ENDPOINT = 'https://gkrjvrcnlxeoafzshbis.supabase.co/rest/v1/funnel_review_requests';
export const PUBLISHABLE_KEY = 'sb_publishable_rT_RbsJPvIl1Q805RDIHAA__y6-K9lI';
export const TIMEOUT_MS = 15000;
export const ROLES = Object.freeze(['Pemilik', 'Doktor', 'Marketing', 'Lain-lain']);

const HONEYPOT = 'kod_semak';
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const SENDING = 'Sedang menghantar...';
const SUMMARY = 'Borang ada ralat. Sila semak medan yang ditanda.';

// Field rules, in the order the visitor meets them. The limits are the
// table's check constraints.
const FIELDS = Object.freeze([
  { name: 'name', max: 100, missing: 'Sila isi nama.' },
  { name: 'clinic_name', max: 150, missing: 'Sila isi nama klinik.' },
  { name: 'role', max: 20, missing: 'Sila pilih peranan.', valid: (v) => ROLES.includes(v), invalid: 'Sila pilih peranan.' },
  { name: 'email', max: 255, missing: 'Emel tidak sah.', valid: (v) => EMAIL.test(v), invalid: 'Emel tidak sah.' },
  { name: 'whatsapp', max: 30 },
  { name: 'link', max: 500 },
  { name: 'concern', max: 1000, missing: 'Sila ceritakan apa yang merisaukan.' },
]);

// FormData -> { row, errors }. errors maps a field name to its message.
export function readForm(data) {
  const row = {};
  const errors = {};
  for (const { name, max, missing, valid, invalid } of FIELDS) {
    const value = String(data.get(name) ?? '').trim();
    if (value === '' && missing) errors[name] = missing;
    else if (value.length > max) errors[name] = `Maksimum ${max} aksara.`;
    else if (value !== '' && valid && !valid(value)) errors[name] = invalid;
    row[name] = value === '' ? null : value;
  }
  row.consent = data.get('consent') === 'on';
  if (!row.consent) errors.consent = 'Persetujuan diperlukan.';
  return { row, errors };
}

// Resolves only when the database says it stored the row (201).
export async function sendRow(row, { fetchImpl = globalThis.fetch, timeout = TIMEOUT_MS } = {}) {
  const response = await fetchImpl(ENDPOINT, {
    method: 'POST',
    headers: { apikey: PUBLISHABLE_KEY, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
    body: JSON.stringify(row),
    signal: AbortSignal.timeout(timeout),
  });
  if (response.status !== 201) throw new Error(`status ${response.status}`);
}

function showErrors(form, errors) {
  const doc = form.ownerDocument;
  for (const name of [...FIELDS.map((field) => field.name), 'consent']) {
    const control = form.elements.namedItem(name);
    const id = `e-${name}`;
    const hints = (control.getAttribute('aria-describedby') ?? '').split(' ').filter((part) => part !== '' && part !== id);
    doc.getElementById(id)?.remove();
    if (errors[name]) {
      const message = doc.createElement('p');
      message.id = id;
      message.className = 'ralat';
      message.textContent = errors[name];
      control.closest('.medan').append(message);
      control.setAttribute('aria-invalid', 'true');
      hints.unshift(id);
    } else {
      control.removeAttribute('aria-invalid');
    }
    if (hints.length > 0) control.setAttribute('aria-describedby', hints.join(' '));
    else control.removeAttribute('aria-describedby');
  }
  const first = Object.keys(errors)[0];
  form.querySelector('[data-form-summary]').textContent = first ? SUMMARY : '';
  if (first) form.elements.namedItem(first).focus();
}

export function enhanceForm(root = document, options = {}) {
  const form = root.querySelector('[data-klinik-form]');
  if (!form) return null;
  const button = form.querySelector('button[type="submit"]');
  const failed = form.querySelector('[data-form-failed]');
  const done = root.querySelector('[data-form-done]');
  const label = button.textContent;
  let sending = false;

  const finish = () => {
    form.hidden = true;
    done.hidden = false;
    done.focus();
  };

  const submit = async (event) => {
    event.preventDefault();
    if (sending) return;
    failed.hidden = true;
    const data = new form.ownerDocument.defaultView.FormData(form);
    const { row, errors } = readForm(data);
    showErrors(form, errors);
    if (Object.keys(errors).length > 0) return;
    // The hidden field is filled only by bots: look successful, send nothing.
    if (String(data.get(HONEYPOT) ?? '').trim() !== '') {
      finish();
      return;
    }
    sending = true;
    button.disabled = true;
    button.textContent = SENDING;
    try {
      await sendRow(row, options);
      finish();
    } catch {
      failed.hidden = false;
    } finally {
      sending = false;
      button.disabled = false;
      button.textContent = label;
    }
  };

  form.addEventListener('submit', submit);
  button.disabled = false;
  return { form, submit };
}

enhanceForm();
