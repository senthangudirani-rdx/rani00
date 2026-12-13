import { Suspense } from 'react';
import Link from 'next/link';
import { connection } from 'next/server';
import { testPaymentKeys } from '../lib/payment-security';
import CheckoutForm from './CheckoutForm';

async function CheckoutAvailability() {
  await connection();
  let configured = Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY);
  try {
    testPaymentKeys();
  } catch {
    configured = false;
  }
  if (configured) return <CheckoutForm />;
  return (
    <main className="container section">
      <Link href="/cart">Back to cart</Link>
      <h1>Online checkout is unavailable</h1>
      <p>Your items are saved in this browser. You can request a quotation from the product page.</p>
      <Link className="btn primary" href="/products">Browse products</Link>
    </main>
  );
}

export default function CheckoutPage() {
  return (
    <Suspense fallback={<main className="container section">Checking checkout availability…</main>}>
      <CheckoutAvailability />
    </Suspense>
  );
}
