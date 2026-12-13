import 'server-only';
import {boundedBody} from './request-body';
import { createClient } from '@supabase/supabase-js';
import { createHash } from 'node:crypto';
import { testPaymentKeys } from './payment-security';
export function commerceDb() {
  const secret = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!secret) throw Error('Order processing is not configured.');
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!,secret,{ auth:{persistSession:false,autoRefreshToken:false} });
}
export const tokenHash = (value: string) => createHash('sha256').update(value).digest('hex');
export async function gateway(path: string, body?: Record<string,unknown>) {
  const {id,secret}=testPaymentKeys();
  const response=await fetch(`https://api.razorpay.com/v1/${path}`,{method:body?'POST':'GET',headers:{Authorization:`Basic ${Buffer.from(`${id}:${secret}`).toString('base64')}`,'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined,cache:'no-store',signal:AbortSignal.timeout(15000)});
  if(!response.ok) throw Error('Payment provider is temporarily unavailable.');
  return response.json();
}
export async function jsonBody(request: Request) {
  if (request.headers.get('origin') !== new URL(request.url).origin) throw Error('Invalid request origin.');
  const body=JSON.parse(await boundedBody(request));
  if(!body||typeof body!=='object'||Array.isArray(body))throw Error('Invalid request body.');
  return body;
}
export async function authorizedOrder(id: string, token: string) {
  if(!/^[0-9a-f-]{36}$/i.test(id)|| !/^[0-9a-f-]{36}$/i.test(token)) throw Error('Order not found.');
  const db=commerceDb();
  const {data,error}=await db.from('orders').select('*').eq('id',id).eq('access_hash',tokenHash(token)).maybeSingle();
  if(error||!data) throw Error('Order not found.');
  return {db,order:data};
}
