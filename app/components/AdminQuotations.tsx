'use client';

import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabaseClient';

type Quotation = {
  id: number; reference: string | null; created_at: string; customer_type: string | null;
  customer_name: string | null; company_name: string | null; whatsapp_number: string | null;
  email: string | null; market: string | null; product_name: string | null;
  quantity: string | null; quantity_unit: string | null; destination_country: string | null;
  destination_port: string | null; sample_requested: boolean; notes: string | null;
  packaging_requirements: string | null; shipping_method: string | null; status: string | null;
  internal_notes: string | null;
};

export default function AdminQuotations() {
  const [rows, setRows] = useState<Quotation[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [refresh, setRefresh] = useState(0);
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [status, setStatus] = useState('');
  const [saving, setSaving] = useState<number | null>(null);
  const [page,setPage]=useState(0);
  const [count,setCount]=useState(0);
  const [category,setCategory]=useState('');
  const [catalogue,setCatalogue]=useState<{name:string;category:string}[]>([]);
  useEffect(()=>{void supabase.from('products').select('name,category').then(({data})=>setCatalogue(data??[]));},[]);
  async function save(row: Quotation) {
    if(!row.customer_name?.trim() || row.customer_name.length>200 || (row.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(row.email))) {setError('Enter a valid customer name and optional email.');return;}
    setSaving(row.id);
    const { data, error } = await supabase.from('quotation_requests').update({ status: row.status, internal_notes: row.internal_notes, customer_name:row.customer_name.trim(),company_name:row.company_name,email:row.email,destination_port:row.destination_port,notes:row.notes, updated_at: new Date().toISOString() }).eq('id', row.id).select('id').single();
    if (error || !data) setError('Update failed. Check administrator access and migration 002. Your edits are retained.');
    else setError('');
    setSaving(null);
  }
  useEffect(() => {
    let active = true;
    async function load() {
      let query = supabase.from('quotation_requests')
        .select('id,reference,created_at,customer_type,customer_name,company_name,whatsapp_number,email,market,product_name,quantity,quantity_unit,destination_country,destination_port,sample_requested,notes,packaging_requirements,shipping_method,status,internal_notes',{count:'exact'})
        .order('created_at', { ascending: false }).order('id',{ascending:false}).range(page*50,page*50+49);
      if(status)query=query.eq('status',status);
      if(from)query=query.gte('created_at',`${from}T00:00:00Z`);
      if(to)query=query.lte('created_at',`${to}T23:59:59.999Z`);
      if(category)query=query.in('product_name',catalogue.filter(p=>p.category===category).map(p=>p.name));
      if(search.trim()){
        const pattern=JSON.stringify(`%${search.trim().replace(/[\\%_]/g,'\\$&')}%`);
        query=query.or(['customer_name','company_name','reference','product_name'].map(field=>`${field}.ilike.${pattern}`).join(','));
      }
      const { data, error, count } = await query;
      if (!active) return;
      if (error) setError('Unable to load quotations. Check your administrator session and the database migration.');
      else { setRows(data ?? []); setCount(count??0); setError(''); }
      setLoading(false);
    }
    const timer=setTimeout(()=>void load(),250);
    return () => { active = false; clearTimeout(timer); };
  }, [refresh,page,search,status,from,to,category,catalogue]);
  const statuses = ['pending','Under Review','Quotation Sent','Negotiation','Accepted','Rejected','Completed'];
  const filtered = rows;
  return <section className="admin-panel">
    <h2>Customer Quotations</h2>
    <p>{count} matching saved requests. Filters search the full history; categories match current product names.</p>
    <div className="admin-toolbar">
      <label>Search customer, company, reference or product<input className="admin-input" value={search} onChange={event => {setSearch(event.target.value);setPage(0);}} /></label>
      <label>Category<select value={category} onChange={e=>{setCategory(e.target.value);setPage(0);}}><option value="">All Categories</option>{Array.from(new Set(catalogue.map(p=>p.category))).filter(Boolean).map(value=><option key={value}>{value}</option>)}</select></label>
      <label>From (UTC)<input type="date" value={from} onChange={e => {setFrom(e.target.value);setPage(0);}} /></label>
      <label>To (UTC)<input type="date" value={to} onChange={e => {setTo(e.target.value);setPage(0);}} /></label>
      <label>Status<select value={status} onChange={e => {setStatus(e.target.value);setPage(0);}}><option value="">All</option>{statuses.map(value => <option key={value} value={value}>{value === 'pending' ? 'New' : value}</option>)}</select></label>
      <button className="admin-btn" disabled={loading} onClick={() => { setLoading(true); setRefresh(value => value + 1); }}>Refresh</button>
    </div>
    {loading && <p role="status">Loading quotations…</p>}
    {error && <p role="alert">{error}</p>}
    {!loading && !error && !filtered.length && <p>No matching quotations.</p>}
    {filtered.map(row => <details key={row.id} style={{ padding: '16px 0', borderBottom: '1px solid #dce7de' }}>
      <summary style={{ cursor: 'pointer', overflowWrap: 'anywhere' }}><strong>{row.reference ?? `Legacy quotation #${row.id}`}</strong> — {row.customer_name} — {row.product_name} ({row.status})</summary>
      <dl>
        <dt>Received</dt><dd>{new Date(row.created_at).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })} IST</dd>
        <dt>Customer</dt><dd>{row.customer_type}: {row.customer_name} {row.company_name && `— ${row.company_name}`}</dd>
        <dt>Contact</dt><dd>{row.whatsapp_number} · {row.email || 'No email provided'}</dd>
        <dt>Quantity</dt><dd>{row.quantity} {row.quantity_unit || '(legacy unit not recorded)'}</dd>
        <dt>Destination</dt><dd>{row.market}: {row.destination_port}, {row.destination_country}</dd>
        <dt>Sample</dt><dd>{row.sample_requested ? 'Requested' : 'Not requested'}</dd>
        <dt>Packaging / Shipping</dt><dd>{row.packaging_requirements || 'Not specified'} / {row.shipping_method || 'Not specified'}</dd>
        <dt>Additional Requirements</dt><dd style={{ whiteSpace: 'pre-wrap' }}>{row.notes || 'None'}</dd>
      </dl>
      <div className="form-stack">{(['customer_name','company_name','email','destination_port','notes'] as const).map(field=><label key={field}>{field.replaceAll('_',' ')}<input value={row[field]??''} maxLength={field==='notes'?3000:field==='destination_port'?500:field==='email'?254:200} onChange={e=>setRows(old=>old.map(item=>item.id===row.id?{...item,[field]:e.target.value}:item))} /></label>)}</div>
      <p>Conversion requires a traceable order; it cannot be assigned as a manual status.</p><label>Status<select value={row.status ?? 'pending'} onChange={e => setRows(old => old.map(item => item.id === row.id ? { ...item, status: e.target.value } : item))}>{!statuses.includes(row.status??'pending')&&<option value={row.status??''}>{row.status} (historical)</option>}{statuses.map(value => <option key={value} value={value}>{value === 'pending' ? 'New' : value}</option>)}</select></label>
      <label>Internal Notes<textarea maxLength={10000} value={row.internal_notes ?? ''} onChange={e => setRows(old => old.map(item => item.id === row.id ? { ...item, internal_notes: e.target.value } : item))} /></label>
      <button className="admin-btn" disabled={saving !== null} onClick={() => save(row)}>{saving === row.id ? 'Saving…' : 'Save Changes'}</button>
    </details>)}
    <div className="admin-toolbar"><button className="admin-btn secondary" disabled={page===0} onClick={()=>setPage(p=>p-1)}>Previous</button><span>Page {page+1} of {Math.max(1,Math.ceil(count/50))}</span><button className="admin-btn secondary" disabled={(page+1)*50>=count} onClick={()=>setPage(p=>p+1)}>Next</button></div>
  </section>;
}
