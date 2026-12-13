'use client';
import { useEffect,useState } from 'react';
import Link from 'next/link';
type Status={reference:string;status:string;payment_status:string;total_paise:number;refunded_paise:number};
export default function ConfirmationPage(){
  const [order,setOrder]=useState<Status|null>(null),[error,setError]=useState(''),[refresh,setRefresh]=useState(0);
  useEffect(()=>{let active=true;async function load(){try{const id=new URLSearchParams(location.search).get('id');const token=sessionStorage.getItem(`rani-order-${id}`);if(!id||!token)throw Error('This browser does not have the private order access token. Contact us with your order reference.');const response=await fetch('/api/orders/status',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id,token})});const data=await response.json();if(!response.ok)throw Error(data.error);if(active){setOrder(data);setError('');}}catch(error){if(active)setError(error instanceof Error?error.message:'Unable to load order.');}}void load();return()=>{active=false;};},[refresh]);
  return <main className="container section"><h1>Order Status</h1>{error&&<p role="alert">{error}</p>}{order?<><h2 style={{overflowWrap:'anywhere'}}>{order.reference}</h2><p>Order: {order.status}</p><p>Payment: {order.payment_status}</p><p>Total: ₹{(order.total_paise/100).toFixed(2)}</p><p>Refunded: ₹{(order.refunded_paise/100).toFixed(2)}</p><p>Keep your reference. Email notifications are not enabled.</p></>:!error&&<p>Checking your order…</p>}<button className="btn primary" onClick={()=>setRefresh(v=>v+1)}>Refresh Status</button> <Link href="/products">Products</Link></main>;
}
