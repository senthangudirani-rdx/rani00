import { authorizedOrder, gateway, jsonBody } from '../../../lib/commerceServer';
import { testPaymentKeys, validSignature } from '../../../lib/payment-security';
export async function POST(request: Request) {
  try {
    const body=await jsonBody(request);
    const {db,order}=await authorizedOrder(body.id,body.token);
    if(!/^pay_[A-Za-z0-9]+$/.test(body.payment_id??'') || !validSignature(`${order.gateway_order_id}|${body.payment_id}`,body.signature??'',testPaymentKeys().secret)) return Response.json({error:'Payment verification failed.'},{status:400});
    const payment=await gateway(`payments/${body.payment_id}`);
    if(payment.order_id!==order.gateway_order_id || payment.status!=='captured' || payment.currency!=='INR' || payment.amount!==order.total_paise) return Response.json({error:'Payment is not yet confirmed. Check order status again shortly.'},{status:409});
    const {error}=await db.rpc('record_payment',{p_gateway_order:payment.order_id,p_payment:payment.id,p_amount:payment.amount,p_currency:payment.currency});
    if(error) throw Error('Payment reconciliation is pending.');
    return Response.json({confirmed:true});
  } catch {return Response.json({error:'Unable to verify payment. Your order remains available for reconciliation.'},{status:400});}
}
