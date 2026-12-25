// @vitest-environment happy-dom
// The /klinik form (src/klinik.js): what it accepts, what it sends, and what
// the visitor sees when it works and when it fails. fetch is always a mock.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ENDPOINT, enhanceForm, PUBLISHABLE_KEY, readForm, sendRow } from '../src/klinik.js';

const source = readFileSync(resolve(import.meta.dirname, '../klinik/index.html'), 'utf8');
const formHtml = source.slice(source.indexOf('<form '), source.indexOf('<div class="borang__lepas">'));

const GOOD = {
  name: ' Ujian ',
  clinic_name: 'Klinik Ujian',
  role: 'Pemilik',
  email: 'ujian@example.com',
  concern: 'Lead banyak, yang hadir sikit.',
};

function fill(values, { consent = true } = {}) {
  for (const [name, value] of Object.entries(values)) document.getElementById(`f-${name}`).value = value;
  document.getElementById('f-consent').checked = consent;
}

const event = () => ({ preventDefault: vi.fn() });
const button = () => document.querySelector('button[type="submit"]');

beforeEach(() => {
  document.body.innerHTML = `<div>${formHtml}`;
});

describe('readForm', () => {
  const data = (values) => new Map(Object.entries({ consent: 'on', ...GOOD, ...values }));

  it('trims values and sends empty optional fields as null', () => {
    const { row, errors } = readForm(data({ whatsapp: '  ' }));
    expect(errors).toEqual({});
    expect(row).toEqual({ ...GOOD, name: 'Ujian', whatsapp: null, link: null, consent: true });
  });

  it.each([
    [{ name: ' ' }, 'name', 'Sila isi nama.'],
    [{ clinic_name: '' }, 'clinic_name', 'Sila isi nama klinik.'],
    [{ role: '' }, 'role', 'Sila pilih peranan.'],
    [{ role: 'CEO' }, 'role', 'Sila pilih peranan.'],
    [{ email: 'abc@def' }, 'email', 'Emel tidak sah.'],
    [{ whatsapp: '1'.repeat(31) }, 'whatsapp', 'Maksimum 30 aksara.'],
    [{ link: 'a'.repeat(501) }, 'link', 'Maksimum 500 aksara.'],
    [{ concern: 'a'.repeat(1001) }, 'concern', 'Maksimum 1000 aksara.'],
    [{ concern: '' }, 'concern', 'Sila ceritakan apa yang merisaukan.'],
    [{ consent: null }, 'consent', 'Persetujuan diperlukan.'],
  ])('refuses %j', (values, name, message) => {
    expect(readForm(data(values)).errors).toEqual({ [name]: message });
  });
});

describe('sendRow', () => {
  it('posts the row with the publishable key and asks for nothing back', async () => {
    const fetchImpl = vi.fn(async () => ({ status: 201 }));
    await sendRow({ name: 'x' }, { fetchImpl });
    const [url, init] = fetchImpl.mock.calls[0];
    expect(url).toBe(ENDPOINT);
    expect(init.method).toBe('POST');
    expect(init.headers).toMatchObject({ apikey: PUBLISHABLE_KEY, Prefer: 'return=minimal' });
    expect(JSON.parse(init.body)).toEqual({ name: 'x' });
  });

  it.each([200, 401, 500])('treats status %i as a failure', async (status) => {
    await expect(sendRow({}, { fetchImpl: async () => ({ status }) })).rejects.toThrow(String(status));
  });
});

describe('enhanceForm', () => {
  it('enables the button, which is disabled without JavaScript', () => {
    expect(button().disabled).toBe(true);
    enhanceForm(document);
    expect(button().disabled).toBe(false);
  });

  it('marks invalid fields, focuses the first one and sends nothing', async () => {
    const fetchImpl = vi.fn();
    const { submit } = enhanceForm(document, { fetchImpl });
    fill({ ...GOOD, email: 'salah', concern: '' }, { consent: false });
    await submit(event());
    expect(fetchImpl).not.toHaveBeenCalled();
    expect(document.activeElement.id).toBe('f-email');
    expect(document.getElementById('f-email').getAttribute('aria-describedby')).toBe('e-email');
    expect(document.getElementById('f-concern').getAttribute('aria-describedby')).toBe('e-concern h-concern');
    expect(document.getElementById('e-consent').textContent).toBe('Persetujuan diperlukan.');
    expect(document.getElementById('f-name').hasAttribute('aria-invalid')).toBe(false);

    fill(GOOD);
    fetchImpl.mockResolvedValue({ status: 201 });
    await submit(event());
    expect(document.querySelectorAll('.ralat[id]')).toHaveLength(0);
    expect(document.getElementById('f-concern').getAttribute('aria-describedby')).toBe('h-concern');
  });

  it('shows and focuses the thank-you line once the row is stored', async () => {
    const fetchImpl = vi.fn(async () => ({ status: 201 }));
    const { form, submit } = enhanceForm(document, { fetchImpl });
    fill(GOOD);
    await submit(event());
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    expect(form.hidden).toBe(true);
    expect(document.activeElement).toBe(document.querySelector('[data-form-done]'));
  });

  it('keeps the text and shows the email address when sending fails', async () => {
    const { form, submit } = enhanceForm(document, { fetchImpl: async () => { throw new Error('offline'); } });
    fill(GOOD);
    await submit(event());
    expect(form.hidden).toBe(false);
    expect(document.querySelector('[data-form-failed]').hidden).toBe(false);
    expect(document.getElementById('f-concern').value).toBe(GOOD.concern);
    expect(button().disabled).toBe(false);
    expect(button().textContent).toBe('Hantar untuk disemak');
  });

  it('sends one row when the button is pressed twice', async () => {
    let answer;
    const fetchImpl = vi.fn(() => new Promise((done) => { answer = done; }));
    const { submit } = enhanceForm(document, { fetchImpl });
    fill(GOOD);
    const first = submit(event());
    await submit(event());
    expect(button().disabled).toBe(true);
    answer({ status: 201 });
    await first;
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it('sends nothing when the hidden field is filled', async () => {
    const fetchImpl = vi.fn();
    const { form, submit } = enhanceForm(document, { fetchImpl });
    fill({ ...GOOD, kod_semak: 'bot' });
    await submit(event());
    expect(fetchImpl).not.toHaveBeenCalled();
    expect(form.hidden).toBe(true);
  });
});
