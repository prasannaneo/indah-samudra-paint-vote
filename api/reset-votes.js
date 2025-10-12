export const config = { runtime: 'nodejs' };
import { createClient } from '@supabase/supabase-js';

async function readJson(req){
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string') return JSON.parse(req.body);
  const raw = await new Promise(resolve=>{let b=''; req.on('data',d=>b+=d); req.on('end',()=>resolve(b))});
  return raw ? JSON.parse(raw) : {};
}

export default async function handler(req,res){
  try{
    const { pollId, code } = await readJson(req);
    const expected = process.env.VITE_ADMIN_SETUP_CODE || process.env.ADMIN_PASSWORD || '';
    if (!pollId) return res.status(400).json({error:'Missing pollId'});
    if (!expected || code !== expected) return res.status(401).json({error:'Invalid code'});

    const supabase = createClient(process.env.VITE_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth:{persistSession:false} });
    const delVotes = await supabase.from('votes').delete().eq('poll_id', pollId);
    if (delVotes.error) return res.status(500).json({error: delVotes.error.message});

    // optional: clear token usage if you track it
    try{ await supabase.from('vote_tokens').update({ used_at: null }).eq('poll_id', pollId); }catch{}

    return res.status(200).json({ok:true});
  }catch(e){ return res.status(500).json({error:e.message}) }
}
