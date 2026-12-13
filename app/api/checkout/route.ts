import { commerceDb, jsonBody, tokenHash, gateway } from '../../lib/commerceServer';
import { testPaymentKeys } from '../../lib/payment-security';

export async function POST(request: Request) {
  try {
    const keys=testPaymentKeys();
    const db=commerceDb();
    const body=await jsonBody(request);
    if(!/^[0-9a-f-]{36}$/i.test(body.key??'')||!/^[0-9a-f-]{36}$/i.test(body.token??'')) return Response.json({error:'Invalid checkout request.'},{status:400});
    const {error:expiryError}=await db.rpc('expire_order_reservations');
    if(expiryError) throw Error('Stock reservations could not be checked. Please try again.');
    const {data:id,error}=await db.rpc('create_retail_order',{p_key:body.key,p_hash:tokenHash(body.token),p_customer:body.customer,p_items:body.items});
    if(error) return Response.json({error:'Unable to place order. Check delivery details, current stock, MOQ and store configuration.'},{status:400});
    const {data:order,error:readError}=await db.from('orders').select('id,reference,total_paise,subtotal_paise,shipping_paise,tax_paise,gateway_order_id,payment_status,status').eq('id',id).single();
    if(readError||!order) throw Error('Could not confirm order. Retry using the same checkout.');
    if(order.status==='cancelled') return Response.json({error:'This order was cancelled. Start a new checkout.'},{status:409});
    let gatewayId=order.gateway_order_id;
    if(!gatewayId && order.payment_status==='unpaid') {
      const remote=await gateway('orders',{amount:order.total_paise,currency:'INR',receipt:id});
      // Compare-and-set: a racing retry can create an unused provider order, but cannot replace the payable one.
      const {error:updateError}=await db.from('orders').update({gateway_order_id:remote.id}).eq('id',id).is('gateway_order_id',null);
      if(updateError) throw Error('Payment setup failed. Retry the same checkout.');
      const {data:stored,error:storedError}=await db.from('orders').select('gateway_order_id').eq('id',id).single();
      if(storedError||!stored?.gateway_order_id) throw Error('Payment setup is pending. Retry the same checkout.');
      gatewayId=stored.gateway_order_id;
    }
    return Response.json({...order,gateway_order_id:gatewayId,key_id:keys.id},{headers:{'Cache-Control':'no-store'}});
  } catch { return Response.json({error:'Checkout is not configured or is temporarily unavailable. Retry the same checkout later.'},{status:503,headers:{'Cache-Control':'private, no-store'}}); }
}
