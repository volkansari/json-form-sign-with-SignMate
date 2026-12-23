import {
  Box,
  Button,
  Card,
  CardContent,
  LinearProgress,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import schema from './survey/schema.json';
import { SignMate } from './lib/signmate';
import { download } from './lib/signing';

function SignatureCell({ imza }) {
  if (!imza) return <Typography variant="body2" color="text.secondary">İmzasız</Typography>;
  return (
    <Box>
      <Typography variant="body2" title={`${imza.certificate.issuer} · Seri: ${imza.certificate.serial}`}>
        ✅ {imza.certificate.subject}
      </Typography>
      <Box sx={{ display: 'flex', gap: 1 }}>
        <Button size="small" onClick={() => download(imza.name, imza.signedJson, 'application/json')}>
          JSON
        </Button>
        <Button size="small" onClick={() => download(`${imza.name}.p7s`, SignMate.fromBase64(imza.signature))}>
          .p7s
        </Button>
      </Box>
    </Box>
  );
}

function countBy(responses, getValues, options) {
  const counts = Object.fromEntries(options.map((o) => [o, 0]));
  responses.forEach((r) => {
    [].concat(getValues(r) ?? []).forEach((v) => {
      if (v in counts) counts[v] += 1;
    });
  });
  return counts;
}

function Distribution({ title, counts, total }) {
  return (
    <Card variant="outlined">
      <CardContent>
        <Typography variant="subtitle1" gutterBottom>{title}</Typography>
        {Object.entries(counts).map(([label, n]) => {
          const pct = total ? Math.round((n / total) * 100) : 0;
          return (
            <Box key={label} sx={{ mb: 1 }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', fontSize: 14 }}>
                <span>{label}</span>
                <span>{n} ({pct}%)</span>
              </Box>
              <LinearProgress variant="determinate" value={pct} sx={{ height: 8, borderRadius: 4 }} />
            </Box>
          );
        })}
      </CardContent>
    </Card>
  );
}

function Stat({ label, value }) {
  return (
    <Card variant="outlined">
      <CardContent>
        <Typography variant="body2" color="text.secondary">{label}</Typography>
        <Typography variant="h4">{value}</Typography>
      </CardContent>
    </Card>
  );
}

export default function Results({ responses, onClear }) {
  const total = responses.length;
  if (total === 0) {
    return (
      <Paper sx={{ p: 4, textAlign: 'center' }}>
        <Typography>Henüz yanıt yok. İlk yanıtı siz verin!</Typography>
      </Paper>
    );
  }

  const p = schema.properties;
  const avg = (responses.reduce((s, r) => s + (r.memnuniyet ?? 0), 0) / total).toFixed(1);
  const recommend = responses.filter((r) => r.tavsiyeEder === true).length;

  return (
    <Box sx={{ display: 'grid', gap: 2 }}>
      <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 2 }}>
        <Stat label="Toplam yanıt" value={total} />
        <Stat label="Ortalama memnuniyet" value={`${avg} / 10`} />
        <Stat label="Tavsiye oranı" value={`%${Math.round((recommend / total) * 100)}`} />
      </Box>

      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, gap: 2 }}>
        <Distribution title={p.yasAraligi.title} total={total}
          counts={countBy(responses, (r) => r.yasAraligi, p.yasAraligi.enum)} />
        <Distribution title={p.kullanimSikligi.title} total={total}
          counts={countBy(responses, (r) => r.kullanimSikligi, p.kullanimSikligi.enum)} />
        <Distribution title={p.begenilenOzellikler.title} total={total}
          counts={countBy(responses, (r) => r.begenilenOzellikler, p.begenilenOzellikler.items.enum)} />
      </Box>

      <Paper sx={{ overflow: 'auto' }}>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Tarih</TableCell>
              <TableCell>Ad Soyad</TableCell>
              <TableCell>Memnuniyet</TableCell>
              <TableCell>Tavsiye</TableCell>
              <TableCell>Yorum</TableCell>
              <TableCell>E-imza</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {[...responses].reverse().map((r, i) => (
              <TableRow key={i}>
                <TableCell>{new Date(r.tarih).toLocaleString('tr-TR')}</TableCell>
                <TableCell>{r.adSoyad}</TableCell>
                <TableCell>{r.memnuniyet}</TableCell>
                <TableCell>{r.tavsiyeEder ? 'Evet' : 'Hayır'}</TableCell>
                <TableCell>{r.yorum || r.tavsiyeEtmemeNedeni || '-'}</TableCell>
                <TableCell><SignatureCell imza={r.imza} /></TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Paper>

      <Box sx={{ textAlign: 'right' }}>
        <Button color="error" onClick={() => window.confirm('Tüm yanıtlar silinsin mi?') && onClear()}>
          Tüm yanıtları sil
        </Button>
      </Box>
    </Box>
  );
}
