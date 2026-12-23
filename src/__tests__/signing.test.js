import { describe, expect, it, vi } from 'vitest';
import { canonicalJson, signResponse, signmate, ERROR_TEXT, download } from '../lib/signing';
import { SignMate } from '../lib/signmate';

describe('canonicalJson', () => {
  it('anahtarları sıralar, boşluk bırakmaz', () => {
    expect(canonicalJson({ b: 1, a: { d: [3, { z: 1, y: 2 }], c: 'x' } }))
      .toBe('{"a":{"c":"x","d":[3,{"y":2,"z":1}]},"b":1}');
  });

  it('undefined alanları atlar, null ve false değerleri korur', () => {
    expect(canonicalJson({ a: undefined, b: null, c: false, d: 0 })).toBe('{"b":null,"c":false,"d":0}');
  });

  it('anahtar sırası farklı aynı veri için aynı çıktıyı verir', () => {
    expect(canonicalJson({ x: 1, y: 2 })).toBe(canonicalJson({ y: 2, x: 1 }));
  });

  it('ilkel değerleri ve Unicode metni JSON olarak yazar', () => {
    expect(canonicalJson('ğ"')).toBe('"ğ\\""');
    expect(canonicalJson(5)).toBe('5');
    expect(canonicalJson([])).toBe('[]');
  });
});

describe('signResponse', () => {
  const response = { adSoyad: 'Ali Veli', memnuniyet: 8, tarih: '2026-01-02T03:04:05.678Z' };
  const result = {
    format: 'cades',
    hash: 'SHA-256',
    signatures: [{ signature: 'U0lH' }],
    certificate: { id: 'c1', subject: 'ALİ VELİ', issuer: 'Kamu SM', serial: '01', qualified: true, certificate: 'REVS' },
  };

  it('kanonik JSON imzalar ve sonucu eşler', async () => {
    const sign = vi.spyOn(signmate, 'sign').mockResolvedValue(result);
    const imza = await signResponse(response, 'c1');

    const params = sign.mock.calls[0][0];
    expect(params).toMatchObject({ format: 'cades', hash: 'SHA-256', certificateId: 'c1' });
    expect(params.documents[0].name).toBe('anket-yaniti-2026-01-02T03-04-05-678Z.json');
    const sent = new TextDecoder().decode(SignMate.fromBase64(params.documents[0].content));
    expect(sent).toBe(canonicalJson(response));

    expect(imza).toEqual({
      name: 'anket-yaniti-2026-01-02T03-04-05-678Z.json',
      signedJson: canonicalJson(response),
      format: 'cades',
      hash: 'SHA-256',
      signature: 'U0lH',
      certificate: { id: 'c1', subject: 'ALİ VELİ', issuer: 'Kamu SM', serial: '01', qualified: true, der: 'REVS' },
    });
  });

  it('sertifika seçilmediyse certificateId göndermez', async () => {
    const sign = vi.spyOn(signmate, 'sign').mockResolvedValue(result);
    await signResponse(response, null);
    expect(sign.mock.calls[0][0]).not.toHaveProperty('certificateId');
  });

  it('SignMate hatasını iletir', async () => {
    vi.spyOn(signmate, 'sign').mockRejectedValue(Object.assign(new Error('x'), { code: 'cancelled' }));
    await expect(signResponse(response)).rejects.toMatchObject({ code: 'cancelled' });
  });
});

describe('ERROR_TEXT ve download', () => {
  it('bilinen hata kodlarının Türkçe metni var', () => {
    for (const code of ['unavailable', 'denied', 'cancelled', 'timeout', 'busy', 'driver_crashed']) {
      expect(ERROR_TEXT[code]).toBeTruthy();
    }
  });

  it('download bir bağlantı oluşturup tıklar', () => {
    URL.createObjectURL = vi.fn(() => 'blob:x');
    URL.revokeObjectURL = vi.fn();
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    download('a.json', '{}', 'application/json');
    expect(click).toHaveBeenCalled();
    expect(URL.createObjectURL.mock.calls[0][0]).toBeInstanceOf(Blob);
  });
});
