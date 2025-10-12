export const config = { runtime: 'nodejs' };
import { createClient } from '@supabase/supabase-js';
import PDFDocument from 'pdfkit';
import QRCode from 'qrcode';

async function urlWithToken(base, token){
  const u = new URL(base);
  u.hash = ''; // public route only
  u.searchParams.set('t', token);
  return u.toString();
}

export default async function handler(req, res){
  try{
    const pollId = (req.query && req.query.p) || process.env.VITE_POLL_ID;
    const days = parseInt((req.query && req.query.days) || '14', 10);
    const site = process.env.PUBLIC_SITE_URL;
    if (!pollId || !site) return res.status(400).send('Missing pollId or PUBLIC_SITE_URL');

    const supabase = createClient(process.env.VITE_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth:{persistSession:false} });

    const { data: residents, error: rErr } = await supabase.from('residents').select('unit_id, owner_name').order('unit_id');
    if (rErr) return res.status(500).send(rErr.message);

    const expireAt = new Date(Date.now() + days*24*60*60*1000).toISOString();
    const tokens = [];
    for (const r of (residents||[])){
      const token = Math.random().toString(36).slice(2,10).toUpperCase();
      tokens.push({ unit_id: r.unit_id, owner_name: r.owner_name, token });
      await supabase.from('vote_tokens').upsert({
        poll_id: pollId,
        unit_id: r.unit_id,
        owner_name: r.owner_name,
        token_hash: token, // NOTE: hash in prod
        expires_at: expireAt,
        used_at: null
      });
    }

    const doc = new PDFDocument({ size: 'A4', margin: 36 });
    const chunks = [];
    doc.on('data', c => chunks.push(c));
    doc.on('end', () => {
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="qr-pack-${pollId}.pdf"`);
      res.status(200).send(Buffer.concat(chunks));
    });

    doc.fontSize(16).text(`QR Pack – ${pollId}`, { align: 'left' });
    doc.moveDown(0.5);
    for (const t of tokens){
      const link = await urlWithToken(site, t.token);
      const png = await QRCode.toDataURL(link, { margin: 1, scale: 6 });
      const img = Buffer.from(png.split(',')[1], 'base64');
      doc.moveDown(0.5);
      doc.fontSize(12).text(`${t.unit_id} — ${t.owner_name}`);
      const x = doc.x, y = doc.y;
      doc.image(img, x, y, { width: 120 });
      doc.moveDown(4);
      doc.fontSize(9).fillColor('#555').text(link);
      doc.moveDown(1);
      doc.fillColor('#000');
    }
    doc.end();
  }catch(e){
    res.status(500).send('API error: ' + e.message);
  }
}
