import {boundedBody} from '../../../lib/request-body';
import { commerceDb } from '../../../lib/commerceServer';
import { testPaymentKeys, validSignature } from '../../../lib/payment-security';
export async function POST(request: Request) {
  try {
    testPaymentKeys();
    const secret=process.env.RAZORPAY_WEBHOOK_SECRET;
    if(!secret) return Response.json({error:'Webhook not configured.'},{status:503});
    const raw=await boundedBody(request,100000);
    if(raw.length>100000 || !validSignature(raw,request.headers.get('x-razorpay-signature')??'',secret)) return Response.json({error:'Invalid signature.'},{status:400});
    const event=JSON.parse(raw), db=commerceDb();
    if(event.event==='payment.captured') {
      const p=event.payload?.payment?.entity;
      const {error}=await db.rpc('record_payment',{p_gateway_order:p.order_id,p_payment:p.id,p_amount:p.amount,p_currency:p.currency});
      if(error) throw error;
    } else if(event.event==='refund.processed') {
      const r=event.payload?.refund?.entity;
      const {error}=await db.rpc('record_refund',{p_payment:r.payment_id,p_refund:r.id,p_amount:r.amount});
      if(error) throw error;
    } else if(event.event==='payment.failed') {
      const p=event.payload?.payment?.entity;
      const {data:order,error:readError}=await db.from('orders').select('id').eq('gateway_order_id',p.order_id).maybeSingle();
      if(readError) throw readError;
      if(order) {
        const {error}=await db.from('notification_events').upsert({order_id:order.id,event_key:`${p.id}:failed`,kind:'payment_failed'},{onConflict:'event_key',ignoreDuplicates:true});
        if(error) throw error;
      }
    }
    return Response.json({received:true});
  } catch {return Response.json({error:'Event could not be reconciled; retry required.'},{status:500});}
}
