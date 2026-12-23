import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import SignMatePanel from '../SignMatePanel';
import { signmate } from '../lib/signing';

const certs = [
  { id: 'a', subject: 'ALİ VELİ', token: 'Token1', expired: false },
  { id: 'b', subject: 'ESKİ', token: 'Token1', expired: true },
];

beforeEach(() => {
  vi.spyOn(signmate, 'onTokensChanged').mockReturnValue(() => {});
});

describe('SignMatePanel', () => {
  it('ajan yoksa uyarı gösterir ve tıklayınca yeniden dener', async () => {
    const available = vi.spyOn(signmate, 'available').mockResolvedValue(false);
    render(<SignMatePanel onCertificateChange={() => {}} onError={() => {}} />);
    fireEvent.click(await screen.findByText('SignMate çalışmıyor'));
    expect(available).toHaveBeenCalledTimes(2);
    expect(await screen.findByText('SignMate çalışmıyor')).toBeInTheDocument();
  });

  it('süresi dolmuş sertifikaları gizler ve seçimi bildirir', async () => {
    vi.spyOn(signmate, 'available').mockResolvedValue(true);
    vi.spyOn(signmate, 'certificates').mockResolvedValue({ certificates: certs });
    const onChange = vi.fn();
    render(<SignMatePanel certificateId={null} onCertificateChange={onChange} onError={() => {}} />);

    await screen.findByText('SignMate hazır');
    fireEvent.click(screen.getByText('Sertifika seç'));
    fireEvent.mouseDown(await screen.findByRole('combobox'));

    const list = within(screen.getByRole('listbox'));
    expect(list.queryByText(/ESKİ/)).toBeNull();
    fireEvent.click(list.getByText('ALİ VELİ (Token1)'));
    expect(onChange).toHaveBeenCalledWith('a');
    await waitFor(() => expect(screen.queryByRole('listbox')).toBeNull());
  });

  it('sertifika yoksa ve hata olursa onError çağrılır', async () => {
    vi.spyOn(signmate, 'available').mockResolvedValue(true);
    const certificates = vi.spyOn(signmate, 'certificates').mockResolvedValueOnce({ certificates: [] });
    const onError = vi.fn();
    render(<SignMatePanel onCertificateChange={() => {}} onError={onError} />);

    fireEvent.click(await screen.findByText('Sertifika seç'));
    await waitFor(() => expect(onError).toHaveBeenCalledWith('Sertifika bulunamadı. Token takılı mı?'));

    certificates.mockRejectedValueOnce(Object.assign(new Error('x'), { code: 'denied' }));
    render(<SignMatePanel onCertificateChange={() => {}} onError={onError} />);
    fireEvent.click((await screen.findAllByText('Sertifika seç'))[0]);
    await waitFor(() => expect(onError).toHaveBeenCalledWith('Bu site için SignMate izni verilmedi.'));
  });
});
