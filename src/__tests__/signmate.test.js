import { describe, expect, it, vi } from 'vitest';
import { SignMate, SignMateError } from '../lib/signmate';

const json = (body, ok = true, status = 200) =>
  Promise.resolve({ ok, status, statusText: 'ERR', json: () => Promise.resolve(body) });

describe('SignMate', () => {
  it('available() ilk çalışan adresi bulur ve önbelleğe alır', async () => {
    const fetch = vi.fn((url) =>
      url.startsWith('http://') ? Promise.reject(new Error('refused')) : json({ name: 'SignMate' }),
    );
    vi.stubGlobal('fetch', fetch);
    const sm = new SignMate();
    expect(await sm.available()).toBe(true);
    expect(sm.base).toBe('https://localhost:47822');
    expect(await sm.available()).toBe(true);
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it('ajan yoksa available() false döner', async () => {
    vi.stubGlobal('fetch', vi.fn(() => Promise.reject(new Error('refused'))));
    expect(await new SignMate().available()).toBe(false);
  });

  it('başka bir servis yanıt verirse kabul etmez', async () => {
    vi.stubGlobal('fetch', vi.fn(() => json({ name: 'Other' })));
    expect(await new SignMate().available()).toBe(false);
  });

  it('sign() parametreleri POST ile gönderir', async () => {
    const fetch = vi.fn((url) => (url.endsWith('/status') ? json({ name: 'SignMate' }) : json({ ok: 1 })));
    vi.stubGlobal('fetch', fetch);
    const params = { documents: [{ name: 'a', content: 'YQ==' }], format: 'cades' };
    expect(await new SignMate({ urls: ['http://x'] }).sign(params)).toEqual({ ok: 1 });
    expect(fetch).toHaveBeenLastCalledWith('http://x/v1/sign', expect.objectContaining({
      method: 'POST',
      body: JSON.stringify(params),
    }));
  });

  it('hata yanıtını SignMateError koduna çevirir', async () => {
    vi.stubGlobal('fetch', vi.fn((url) =>
      url.endsWith('/status')
        ? json({ name: 'SignMate' })
        : json({ error: { code: 'cancelled', message: 'iptal' } }, false, 400),
    ));
    const err = await new SignMate({ urls: ['http://x'] }).certificates().catch((e) => e);
    expect(err).toBeInstanceOf(SignMateError);
    expect(err.code).toBe('cancelled');
    expect(err.message).toBe('iptal');
  });

  it('gövdesiz hata yanıtında http_<status> kodu üretir', async () => {
    vi.stubGlobal('fetch', vi.fn((url) =>
      url.endsWith('/status')
        ? json({ name: 'SignMate' })
        : Promise.resolve({ ok: false, status: 500, statusText: 'Server Error', json: () => Promise.reject() }),
    ));
    const err = await new SignMate({ urls: ['http://x'] }).certificates().catch((e) => e);
    expect(err.code).toBe('http_500');
  });

  it('ağ hatasında base sıfırlanır ve unavailable fırlatılır', async () => {
    vi.stubGlobal('fetch', vi.fn((url) =>
      url.endsWith('/status') ? json({ name: 'SignMate' }) : Promise.reject(new Error('down')),
    ));
    const sm = new SignMate({ urls: ['http://x'] });
    const err = await sm.certificates().catch((e) => e);
    expect(err.code).toBe('unavailable');
    expect(sm.base).toBeNull();
  });

  it('çağrıları sırayla yürütür, hata sırayı bozmaz', async () => {
    const order = [];
    let n = 0;
    vi.stubGlobal('fetch', vi.fn((url) => {
      if (url.endsWith('/status')) return json({ name: 'SignMate' });
      const id = ++n;
      order.push(`start${id}`);
      return new Promise((r) => setTimeout(() => {
        order.push(`end${id}`);
        r(id === 1
          ? { ok: false, status: 409, json: () => Promise.resolve({ error: { code: 'busy' } }) }
          : { ok: true, json: () => Promise.resolve({ id }) });
      }, 10));
    }));
    const sm = new SignMate({ urls: ['http://x'] });
    const [a, b] = await Promise.allSettled([sm.certificates(), sm.certificates()]);
    expect(a.reason.code).toBe('busy');
    expect(b.value).toEqual({ id: 2 });
    expect(order).toEqual(['start1', 'end1', 'start2', 'end2']);
  });

  it('base64 dönüşümleri gidiş-dönüş tutarlı', async () => {
    const b64 = await SignMate.toBase64('Merhaba ğüşİ');
    expect(new TextDecoder().decode(SignMate.fromBase64(b64))).toBe('Merhaba ğüşİ');
    expect(await SignMate.document('a.txt', 'abc')).toEqual({ name: 'a.txt', content: 'YWJj' });
  });
});
