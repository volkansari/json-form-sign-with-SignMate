import { describe, expect, it } from 'vitest';
import { createAjv } from '@jsonforms/core';
import schema from '../survey/schema.json';
import uischema from '../survey/uischema.json';

const validate = createAjv().compile(schema);
const valid = {
  adSoyad: 'Ali Veli',
  email: 'ali@example.com',
  yasAraligi: '25-34',
  kullanimSikligi: 'Her gün',
  memnuniyet: 7,
};

describe('anket şeması', () => {
  it('geçerli yanıtı kabul eder', () => {
    expect(validate(valid)).toBe(true);
  });

  it.each([
    ['zorunlu alan eksik', { ...valid, email: undefined }],
    ['kısa ad', { ...valid, adSoyad: 'Al' }],
    ['geçersiz e-posta', { ...valid, email: 'yanlis' }],
    ['aralık dışı memnuniyet', { ...valid, memnuniyet: 11 }],
    ['tam sayı olmayan memnuniyet', { ...valid, memnuniyet: 7.5 }],
    ['bilinmeyen yaş aralığı', { ...valid, yasAraligi: '10-17' }],
    ['tekrarlanan özellik', { ...valid, begenilenOzellikler: ['Hız', 'Hız'] }],
    ['çok uzun yorum', { ...valid, yorum: 'a'.repeat(501) }],
  ])('%s reddedilir', (_, data) => {
    expect(validate(JSON.parse(JSON.stringify(data)))).toBe(false);
  });

  it('uischema yalnızca şemada olan alanlara başvurur', () => {
    const scopes = JSON.stringify(uischema).match(/#\/properties\/\w+/g);
    for (const s of scopes) expect(schema.properties).toHaveProperty(s.split('/').pop());
  });
});
