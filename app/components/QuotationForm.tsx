'use client';

import { useRef, useState, type FormEvent } from 'react';
import { supabase } from '../lib/supabaseClient';
import { quotationPayload, quotationError, quotationUnits, shippingMethods } from '../lib/quotation';

export default function QuotationForm({ market, product, sampleRequested=false }: { market: string; product: string;sampleRequested?:boolean }) {
  const [internationalCountry,setInternationalCountry]=useState('');
  const [customerType, setCustomerType] = useState('Individual');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [reference, setReference] = useState('');
  const inFlight = useRef(false);
  const attempt = useRef<{ key: string; payload: string } | null>(null);
  const domestic = market === 'India';

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (inFlight.current) return;
    setError('');
    const form = new FormData(event.currentTarget);
    try {
      const payload = quotationPayload(form);
      const encoded = JSON.stringify(payload);
      if (!attempt.current || attempt.current.payload !== encoded) {
        attempt.current = { key: crypto.randomUUID(), payload: encoded };
      }
      inFlight.current = true;
      setBusy(true);
      const { data, error: saveError } = await supabase.rpc('submit_quotation', {
        p_key: attempt.current.key,
        p_payload: payload,
      });
      if (saveError) { setError(quotationError(saveError.code)); return; }
      if (typeof data !== 'string' || !/^RANI-Q-[0-9A-F-]{36}$/.test(data)) {
        setError(quotationError()); return;
      }
      setReference(data);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : quotationError());
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }

  if (reference) return <div className="notice" role="status">
    <h3>Quotation request saved</h3>
    <p>Your reference: <strong style={{ overflowWrap: 'anywhere' }}>{reference}</strong></p>
    <p>Keep this reference for follow-up. No payment has been collected.</p>
  </div>;

  return <form className="form-stack" onSubmit={submit} aria-busy={busy}>
    <p>No account is required. We will use your details to respond to this request.</p>
    <fieldset disabled={busy} style={{ border: 0, padding: 0, margin: 0, minWidth: 0 }} className="form-stack">
      <label>Customer Type<select name="customer_type" value={customerType} onChange={e => setCustomerType(e.target.value)}><option>Individual</option><option>Company</option></select></label>
      {customerType === 'Company' && <label>Company Name<input name="company_name" maxLength={200} required autoComplete="organization" /></label>}
      <label>{customerType === 'Company' ? 'Contact Person Name' : 'Customer Name'}<input name="customer_name" maxLength={200} required autoComplete="name" /></label>
      <label>WhatsApp Number<input name="whatsapp_number" type="tel" maxLength={40} required autoComplete="tel" placeholder="Country code and number" /></label>
      <label>Email Address (Optional)<input name="email" type="email" maxLength={254} autoComplete="email" /></label>
      <label>Quotation Market<input name="market" value={domestic ? 'Domestic' : 'International'} readOnly /></label>
      <label>Product or Service<input name="product_name" defaultValue={product} maxLength={200} required /></label>
      <label>Quantity<input name="quantity" type="number" min="0.000001" max="100000000" step="0.000001" required /></label>
      <label>Quantity Unit<select name="quantity_unit">{quotationUnits.map(unit => <option key={unit}>{unit}</option>)}</select></label>
      <label>Packaging Requirements<input name="packaging_requirements" maxLength={500} /></label>
      <label>Destination Country<input name="destination_country" value={domestic ? 'India' : internationalCountry} onChange={e=>setInternationalCountry(e.target.value)} readOnly={domestic} maxLength={100} required autoComplete="country-name" /></label>
      <label>{domestic ? 'Delivery Location' : 'Destination Port or City'}<input name="destination_port" maxLength={500} required /></label>
      <label>Preferred Shipping Method<select name="shipping_method">{shippingMethods.map(method => <option key={method}>{method}</option>)}</select></label>
      <label>Sample Requested<select name="sample_requested" defaultValue={sampleRequested?'true':'false'}><option value="false">No</option><option value="true">Yes</option></select></label>
      <label>Additional Requirements<textarea name="notes" maxLength={3000} rows={3} /></label>
      <button className="btn primary" type="submit" disabled={busy}>{busy ? 'Saving request…' : 'Submit Quotation Request'}</button>
    </fieldset>
    {error && <div className="notice" role="alert">{error}</div>}
  </form>;
}
