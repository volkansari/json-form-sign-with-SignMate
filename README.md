# JSON Forms Anketi + SignMate e-İmza

[![test](https://github.com/volkansari/json-form-sign-with-SignMate/actions/workflows/test.yml/badge.svg)](https://github.com/volkansari/json-form-sign-with-SignMate/actions/workflows/test.yml)

[JSON Forms](https://jsonforms.io) ve Material UI ile hazırlanmış bir müşteri memnuniyet anketi. Her yanıt, bilgisayarda çalışan [SignMate](https://github.com/volkansari/SignMate) ajanı aracılığıyla USB token'daki sertifikayla **CAdES** biçiminde e-imzalanır.

## Özellikler

- Şemadan üretilen, adım adım ilerleyen form ([schema.json](src/survey/schema.json), [uischema.json](src/survey/uischema.json))
- Gönderimden önce doğrulama; koşullu alan ("Neden tavsiye etmezsiniz?")
- SignMate durum göstergesi ve isteğe bağlı sertifika seçimi
- Yanıtlar kanonik JSON'a çevrilip imzalanır (aynı veri her zaman aynı baytlar)
- Sonuçlar sekmesi: ortalama memnuniyet, tavsiye oranı, dağılımlar
- İmzalı JSON ve ayrık imza (`.p7s`) indirme
- Yanıtlar tarayıcıda (`localStorage`) saklanır; sunucu gerekmez

## Gereksinimler

- Node.js 18+
- İmzalamak için: çalışan bir SignMate ajanı ve takılı bir e-imza token'ı. Ajan yoksa form yine açılır ama yanıt gönderilemez.

## Kurulum

```bash
npm install
npm run dev
```

Tarayıcıda Vite'ın gösterdiği adresi açın (varsayılan `http://localhost:5173`). İlk imzada SignMate bu site için izin ister.

## Komutlar

| Komut | Açıklama |
| --- | --- |
| `npm run dev` | Geliştirme sunucusu |
| `npm run build` | `dist/` klasörüne üretim derlemesi |
| `npm run preview` | Derlemeyi yerelde sunar |
| `npm test` | Testleri bir kez çalıştırır |
| `npm run test:watch` | Testleri izleme modunda çalıştırır |

## İmzanın doğrulanması

Her yanıtın `imza` alanında imzalanan metin (`signedJson`), base64 ayrık CAdES imzası ve sertifika bilgileri bulunur. Doğrulama `signedJson` baytları üzerinden yapılır; bu yüzden metin değiştirilmeden saklanmalıdır. İndirilen dosyalar, örneğin OpenSSL ile doğrulanabilir:

```bash
openssl cms -verify -binary -inform DER -in anket-yaniti-....json.p7s \
  -content anket-yaniti-....json -noverify
```

(`-noverify` sertifika zincirini denetlemez; zinciri doğrulamak için `-CAfile` ile kök sertifikayı verin.)

## Proje yapısı

```
src/
  App.jsx             Form, gönderme ve imzalama akışı
  Results.jsx         Sonuçlar ve istatistikler
  SignMatePanel.jsx   Ajan durumu ve sertifika seçimi
  lib/signmate.js     SignMate tarayıcı istemcisi (SignMate SDK, MIT)
  lib/signing.js      Kanonik JSON, imzalama, hata metinleri
  survey/             JSON şeması ve arayüz şeması
  __tests__/          Vitest + Testing Library testleri
```

## Testler

Testler Vitest (jsdom) ve Testing Library ile yazılmıştır; SignMate ajanı `fetch` taklidiyle (mock) simüle edildiği için token gerekmez. GitHub Actions her push'ta testleri ve derlemeyi çalıştırır.
