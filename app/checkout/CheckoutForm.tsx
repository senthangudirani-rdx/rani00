'use client';
import { useRef, useState, type FormEvent } from 'react';
import Link from 'next/link';
import Script from 'next/script';
import { useRouter } from 'next/navigation';
import { readCart, writeCart } from '../lib/cart';
type CheckoutOrder={id:string;reference:string;total_paise:number;subtotal_paise:number;shipping_paise:number;tax_paise:number;gateway_order_id:string;key_id:string;payment_status:string};
type PaymentResult={razorpay_payment_id:string;razorpay_signature:string};
declare global {interface Window { Razorpay?:new (options: Record<string,unknown>)=>{open:()=>void;on:(event:string,handler:()=>void)=>void}; }}
export default function CheckoutPage() {
  const router=useRouter();
  const attempt=useRef<{key:string;token:string;payload:string}|null>(null);
  const [order,setOrder]=useState<CheckoutOrder|null>(null),[busy,setBusy]=useState(false),[message,setMessage]=useState('');
  const [sdk,setSdk]=useState(false);
  async function place(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();if(busy)return;setBusy(true);setMessage('');
    try {
      const customer=Object.fromEntries(new FormData(event.currentTarget));
      const items=readCart();if(!items.length)throw Error('Your cart is empty.');
      customer.mobile=String(customer.mobile).replace(/[\s()-]/g,'');
      const payload=JSON.stringify({customer,items});
      if(!attempt.current){try{const saved=JSON.parse(sessionStorage.getItem('rani-checkout-attempt')??'null');if(saved?.payload===payload&&typeof saved.key==='string'&&typeof saved.token==='string')attempt.current=saved;}catch{ /* Ignore malformed stored attempts. */ }}
      if(!attempt.current||attempt.current.payload!==payload)attempt.current={key:crypto.randomUUID(),token:crypto.randomUUID(),payload};
      // Persist before the request so refresh/timeouts reuse the reservation and private token.
      sessionStorage.setItem('rani-checkout-attempt',JSON.stringify(attempt.current));
      const response=await fetch('/api/checkout',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...JSON.parse(payload),key:attempt.current.key,token:attempt.current.token})});
      const result=await response.json();if(!response.ok)throw Error(result.error);
      sessionStorage.setItem(`rani-order-${result.id}`,attempt.current.token);
      setOrder(result);
    }catch(error){setMessage(error instanceof Error?error.message:'Checkout failed.');}finally{setBusy(false);}
  }
  function pay() {
    if(!order||!attempt.current||!window.Razorpay)return;
    const token=attempt.current.token;
    const checkout=new window.Razorpay({key:order.key_id,order_id:order.gateway_order_id,amount:order.total_paise,currency:'INR',name:'RANI Logistics — Test Payment',
      handler:async (result:PaymentResult)=>{
        setMessage('Verifying payment…');
        try {
          const response=await fetch('/api/payments/verify',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:order.id,token,payment_id:result.razorpay_payment_id,signature:result.razorpay_signature})});
          if(response.ok)writeCart([]);
          router.push(`/order-confirmation?id=${order.id}`);
        }catch{setMessage('Could not confirm payment. Use View Order Status to check before paying again.');}
      },modal:{ondismiss:()=>setMessage('Payment window closed. Check View Order Status before retrying; a payment may still be processing.')},theme:{color:'#245c43'}});
    checkout.on('payment.failed',()=>setMessage('Payment failed. You may retry or check your order status.'));
    checkout.open();
  }
  return <main className="container section"><Link href="/cart">Back to Cart</Link><h1>Domestic Checkout</h1><p>India delivery only. Payments are restricted to sandbox testing.</p>
    {!order?<form className="form-stack" onSubmit={place}><fieldset disabled={busy} className="form-stack" style={{border:0}}>
      {['name','mobile','email','address1','address2','city','district','state','pin'].map(field=><label key={field}>{({name:'Full Name',mobile:'Mobile Number',email:'Email (Optional)',address1:'Address Line 1',address2:'Address Line 2 (Optional)',city:'Village / Town / City',district:'District',state:'State',pin:'PIN Code'} as Record<string,string>)[field]}<input name={field} type={field==='email'?'email':field==='mobile'?'tel':'text'} maxLength={field.startsWith('address')?500:200} pattern={field==='pin'?'[1-9][0-9]{5}':undefined} required={!['email','address2'].includes(field)} /></label>)}
      <label>Country<input name="country" value="India" readOnly /></label><label>Delivery Instructions<textarea name="instructions" maxLength={1000} /></label>
      <button className="btn primary" type="submit">{busy?'Checking prices and reserving stock…':'Review Final Total'}</button>
    </fieldset></form>:<section className="form-stack"><h2>Order Summary</h2><p style={{overflowWrap:'anywhere'}}>{order.reference}</p><p>Products: ₹{(order.subtotal_paise/100).toFixed(2)}</p><p>Shipping: ₹{(order.shipping_paise/100).toFixed(2)}</p><p>Tax: ₹{(order.tax_paise/100).toFixed(2)}</p><strong>Total: ₹{(order.total_paise/100).toFixed(2)}</strong><p>Stock is reserved for 30 minutes. Expired unpaid reservations are released when checkout is next used.</p><Script src="https://checkout.razorpay.com/v1/checkout.js" onReady={()=>setSdk(true)} onError={()=>setMessage('Payment checkout could not load. Try again later.')} /><button className="btn primary" disabled={!sdk||order.payment_status!=='unpaid'} onClick={pay}>Pay in Test Mode</button><Link href={`/order-confirmation?id=${order.id}`}>View Order Status</Link></section>}
    {message&&<p role="status">{message}</p>}
  </main>;
}
