import { useEffect, useState } from 'react';
import { Box, Button, Chip, MenuItem, TextField } from '@mui/material';
import { signmate, ERROR_TEXT } from './lib/signing';

/** SignMate ajan durumu ve isteğe bağlı sertifika seçimi. */
export default function SignMatePanel({ certificateId, onCertificateChange, onError }) {
  const [status, setStatus] = useState('checking');
  const [certs, setCerts] = useState(null);

  const check = () => {
    setStatus('checking');
    signmate.available().then((ok) => setStatus(ok ? 'ready' : 'offline'));
  };

  useEffect(() => {
    check();
    return signmate.onTokensChanged(() => setCerts(null));
  }, []);

  const loadCerts = async () => {
    try {
      const { certificates } = await signmate.certificates();
      setCerts(certificates.filter((c) => !c.expired));
      if (!certificates.length) onError('Sertifika bulunamadı. Token takılı mı?');
    } catch (e) {
      onError(ERROR_TEXT[e.code] ?? e.message);
    }
  };

  const chip = {
    checking: <Chip label="SignMate aranıyor…" />,
    ready: <Chip color="success" label="SignMate hazır" />,
    offline: <Chip color="warning" label="SignMate çalışmıyor" onClick={check} />,
  }[status];

  return (
    <Box sx={{ display: 'flex', gap: 2, alignItems: 'center', flexWrap: 'wrap', mb: 3 }}>
      {chip}
      {status === 'ready' && !certs && (
        <Button size="small" onClick={loadCerts}>Sertifika seç</Button>
      )}
      {certs && (
        <TextField
          select size="small" label="İmza sertifikası" sx={{ minWidth: 320 }}
          value={certificateId ?? ''} onChange={(e) => onCertificateChange(e.target.value || null)}
        >
          <MenuItem value="">İmza penceresinde seçilsin</MenuItem>
          {certs.map((c) => (
            <MenuItem key={c.id} value={c.id}>{c.subject} ({c.token})</MenuItem>
          ))}
        </TextField>
      )}
    </Box>
  );
}
