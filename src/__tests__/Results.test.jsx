import { describe, expect, it, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import Results from '../Results';

const imza = {
  name: 'a.json', signedJson: '{}', signature: 'YQ==',
  certificate: { subject: 'ALİ VELİ', issuer: 'SM', serial: '1' },
};
const responses = [
  { adSoyad: 'Ali', memnuniyet: 8, tavsiyeEder: true, yasAraligi: '25-34', kullanimSikligi: 'Her gün',
    begenilenOzellikler: ['Hız', 'Fiyat'], tarih: '2026-01-01T10:00:00Z', imza },
  { adSoyad: 'Ayşe', memnuniyet: 5, tavsiyeEder: false, tavsiyeEtmemeNedeni: 'Pahalı', yasAraligi: '25-34',
    kullanimSikligi: 'Nadiren', tarih: '2026-01-02T10:00:00Z' },
];

describe('Results', () => {
  it('yanıt yoksa boş mesaj gösterir', () => {
    render(<Results responses={[]} onClear={() => {}} />);
    expect(screen.getByText(/Henüz yanıt yok/)).toBeInTheDocument();
  });

  it('istatistikleri ve dağılımları hesaplar', () => {
    render(<Results responses={responses} onClear={() => {}} />);
    expect(screen.getByText('6.5 / 10')).toBeInTheDocument();
    expect(screen.getByText('%50')).toBeInTheDocument();
    expect(screen.getByText('2 (100%)')).toBeInTheDocument(); // 25-34
    expect(screen.getByText('Pahalı')).toBeInTheDocument();
    expect(screen.getByText('İmzasız')).toBeInTheDocument();
    expect(screen.getByText(/ALİ VELİ/)).toBeInTheDocument();
  });

  it('en yeni yanıtı en üstte listeler', () => {
    render(<Results responses={responses} onClear={() => {}} />);
    const rows = screen.getAllByRole('row').slice(1);
    expect(rows[0]).toHaveTextContent('Ayşe');
    expect(rows[1]).toHaveTextContent('Ali');
  });

  it('onay verilirse yanıtları siler', () => {
    const onClear = vi.fn();
    const confirm = vi.spyOn(window, 'confirm').mockReturnValueOnce(false).mockReturnValueOnce(true);
    render(<Results responses={responses} onClear={onClear} />);
    const btn = screen.getByText('Tüm yanıtları sil');
    fireEvent.click(btn);
    expect(onClear).not.toHaveBeenCalled();
    fireEvent.click(btn);
    expect(onClear).toHaveBeenCalledTimes(1);
    expect(confirm).toHaveBeenCalledTimes(2);
  });
});
