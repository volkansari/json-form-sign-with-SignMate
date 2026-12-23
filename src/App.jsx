import { useEffect, useState } from 'react';
import { JsonForms } from '@jsonforms/react';
import { materialCells, materialRenderers } from '@jsonforms/material-renderers';
import {
  Alert,
  AppBar,
  Box,
  Button,
  Container,
  Paper,
  Snackbar,
  Tab,
  Tabs,
  Toolbar,
  Typography,
} from '@mui/material';
import schema from './survey/schema.json';
import uischema from './survey/uischema.json';
import Results from './Results';
import SignMatePanel from './SignMatePanel';
import { signResponse, ERROR_TEXT } from './lib/signing';

const STORAGE_KEY = 'anket-yanitlari';
const initialData = { memnuniyet: 7 };

function loadResponses() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) ?? [];
  } catch {
    return [];
  }
}

export default function App() {
  const [tab, setTab] = useState(0);
  const [data, setData] = useState(initialData);
  const [errors, setErrors] = useState([]);
  const [showErrors, setShowErrors] = useState(false);
  const [responses, setResponses] = useState(loadResponses);
  const [toast, setToast] = useState(null);
  const [certificateId, setCertificateId] = useState(null);
  const [signing, setSigning] = useState(false);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(responses));
  }, [responses]);

  const handleSubmit = async () => {
    if (errors.length > 0) {
      setShowErrors(true);
      setToast({ type: 'error', text: `Lütfen formu kontrol edin (${errors.length} hata).` });
      return;
    }
    const cleaned = { ...data };
    if (cleaned.tavsiyeEder !== false) delete cleaned.tavsiyeEtmemeNedeni;
    const response = { ...cleaned, tarih: new Date().toISOString() };

    setSigning(true);
    try {
      const imza = await signResponse(response, certificateId);
      setResponses((prev) => [...prev, { ...response, imza }]);
      setData(initialData);
      setShowErrors(false);
      setToast({ type: 'success', text: `Yanıt imzalandı: ${imza.certificate.subject}` });
    } catch (e) {
      setToast({ type: 'error', text: ERROR_TEXT[e.code] ?? e.message });
    } finally {
      setSigning(false);
    }
  };

  return (
    <>
      <AppBar position="static">
        <Toolbar>
          <Typography variant="h6">📋 Müşteri Memnuniyet Anketi</Typography>
        </Toolbar>
        <Tabs value={tab} onChange={(_, v) => setTab(v)} textColor="inherit" indicatorColor="secondary">
          <Tab label="Anketi Doldur" />
          <Tab label={`Sonuçlar (${responses.length})`} />
        </Tabs>
      </AppBar>

      <Container maxWidth="md" sx={{ py: 4 }}>
        {tab === 0 && (
          <Paper sx={{ p: 3 }}>
            <SignMatePanel
              certificateId={certificateId}
              onCertificateChange={setCertificateId}
              onError={(text) => setToast({ type: 'error', text })}
            />
            <JsonForms
              schema={schema}
              uischema={uischema}
              data={data}
              renderers={materialRenderers}
              cells={materialCells}
              validationMode={showErrors ? 'ValidateAndShow' : 'ValidateAndHide'}
              onChange={({ data, errors }) => {
                setData(data);
                setErrors(errors ?? []);
              }}
            />
            <Box sx={{ mt: 3, display: 'flex', gap: 2, justifyContent: 'flex-end' }}>
              <Button onClick={() => { setData(initialData); setShowErrors(false); }}>Temizle</Button>
              <Button variant="contained" onClick={handleSubmit} disabled={signing}>
                {signing ? 'Token onayı bekleniyor…' : 'İmzala ve Gönder'}
              </Button>
            </Box>

            <Typography variant="subtitle2" sx={{ mt: 4 }}>Anlık form verisi (JSON):</Typography>
            <Box component="pre" sx={{ bgcolor: 'grey.100', p: 2, borderRadius: 1, fontSize: 13, overflow: 'auto' }}>
              {JSON.stringify(data, null, 2)}
            </Box>
          </Paper>
        )}

        {tab === 1 && (
          <Results responses={responses} onClear={() => setResponses([])} />
        )}
      </Container>

      <Snackbar open={!!toast} autoHideDuration={3500} onClose={() => setToast(null)}>
        {toast ? <Alert severity={toast.type} variant="filled">{toast.text}</Alert> : <span />}
      </Snackbar>
    </>
  );
}
