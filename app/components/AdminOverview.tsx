'use client';
import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabaseClient';
export default function AdminOverview() {
  const [counts, setCounts] = useState<Record<string, number> | null>(null);
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    async function load() {
      const results = await Promise.all([
        supabase.from('products').select('id', { count: 'exact', head: true }),
        supabase.from('quotation_requests').select('id', { count: 'exact', head: true }),
        supabase.from('quotation_requests').select('id', { count: 'exact', head: true }).eq('status','pending'),
        supabase.from('quotation_requests').select('id', { count: 'exact', head: true }).in('status',['Under Review','Quotation Sent','Negotiation','Accepted']),
        supabase.from('quotation_requests').select('id', { count: 'exact', head: true }).eq('status','Completed'),
        supabase.from('orders').select('id', { count: 'exact', head: true }).in('status',['pending','processing','dispatched']),
        supabase.from('orders').select('id', { count: 'exact', head: true }).eq('status','delivered'),
      ]);
      if (!active) return;
      if (results.some(result => result.error)) setError('Dashboard data could not be loaded. Check your session and database configuration.');
      else setCounts(Object.fromEntries(['Products','Total Quotations','New Quotations','Active Quotations','Completed Quotations','Pending Orders','Completed Orders'].map((key, i) => [key, results[i].count ?? 0])));
    }
    void load(); return () => { active = false; };
  }, []);
  return <section><h2>Business Overview</h2>{error && <p role="alert">{error}</p>}{!counts && !error && <p>Loading records…</p>}<div className="admin-grid">{counts && Object.entries(counts).map(([label,value]) => <div className="admin-card" key={label}><div className="admin-stat-label">{label}</div><div className="admin-stat-value">{value}</div></div>)}</div><p>Use Quotations and Orders for recent customer activity, and Finance for date-filtered sales and profit reports.</p></section>;
}
