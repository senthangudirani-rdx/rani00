import { Suspense } from 'react';
import { requireAdministrator } from '../lib/supabaseServer';
import AdminDashboard from './AdminDashboard';

async function AuthorizedDashboard() {
  await requireAdministrator();
  return <AdminDashboard />;
}

export default function AdminPage() {
  return <Suspense fallback={<main style={{ padding: 32 }}>Checking administrator access…</main>}><AuthorizedDashboard /></Suspense>;
}
