import {Suspense} from 'react';
import Link from 'next/link';
import {requireAdministrator} from '../../lib/supabaseServer';
import FinanceDashboard from '../../components/FinanceDashboard';
async function ProtectedFinance(){await requireAdministrator();return <FinanceDashboard />;}
export default function FinancePage(){return <main className="container section"><Link href="/admin">Admin Dashboard</Link><Suspense fallback={<p>Checking access…</p>}><ProtectedFinance /></Suspense></main>;}
