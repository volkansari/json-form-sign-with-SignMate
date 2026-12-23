import { SignMate } from './signmate';

export const signmate = new SignMate();

/** Anahtarları sıralı, boşluksuz JSON: aynı veri her zaman aynı baytlara dönüşür. */
export function canonicalJson(value) {
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(',')}]`;
  if (value && typeof value === 'object') {
    return `{${Object.keys(value)
      .sort()
      .filter((k) => value[k] !== undefined)
      .map((k) => `${JSON.stringify(k)}:${canonicalJson(value[k])}`)
      .join(',')}}`;
  }
  return JSON.stringify(value);
}

export const ERROR_TEXT = {
  unavailable: "SignMate'e ulaşılamıyor. Ajanı kurup başlatın.",
  denied: 'Bu site için SignMate izni verilmedi.',
  cancelled: 'İmzalama iptal edildi.',
  timeout: 'İmza penceresi zaman aşımına uğradı.',
  busy: 'SignMate şu an başka bir işlem yürütüyor.',
  driver_crashed: 'Token sürücüsü yanıt vermedi. Token takılı mı?',
};

/**
 * Anket yanıtını imzalar. İmzalanan metin (signedJson) aynen saklanmalıdır:
 * doğrulama bu baytlar üzerinden yapılır.
 */
export async function signResponse(response, certificateId) {
  const signedJson = canonicalJson(response);
  const name = `anket-yaniti-${response.tarih.replace(/[:.]/g, '-')}.json`;
  const result = await signmate.sign({
    documents: [{ name, content: await SignMate.toBase64(signedJson) }],
    format: 'cades',
    hash: 'SHA-256',
    ...(certificateId && { certificateId }),
  });
  const c = result.certificate;
  return {
    name,
    signedJson,
    format: result.format,
    hash: result.hash,
    signature: result.signatures[0].signature, // base64 ayrık CAdES (.p7s)
    certificate: {
      id: c.id,
      subject: c.subject,
      issuer: c.issuer,
      serial: c.serial,
      qualified: c.qualified,
      der: c.certificate,
    },
  };
}

export function download(fileName, data, type = 'application/octet-stream') {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([data], { type }));
  a.download = fileName;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
