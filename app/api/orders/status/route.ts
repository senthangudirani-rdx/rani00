import { authorizedOrder, jsonBody, gateway } from '../../../lib/commerceServer';
export async function POST(request: Request) {
  try {
    const body=await jsonBody(request);
    const {db,order}=await authorizedOrder(body.id,body.token);
    // Recover a successful payment even when the browser callback was lost.
    if(order.payment_status==='unpaid' && order.gateway_order_id) {
      try {
        const payments=await gateway(`orders/${order.gateway_order_id}/payments`);
        const captured=payments.items?.find((p: {status:string})=>p.status==='captured');
        if(captured) await db.rpc('record_payment',{p_gateway_order:captured.order_id,p_payment:captured.id,p_amount:captured.amount,p_currency:captured.currency});
      } catch { /* Preserve known status; webhook or a later refresh can reconcile. */ }
    }
    const {data,error}=await db.from('orders').select('reference,status,payment_status,total_paise,refunded_paise,created_at').eq('id',order.id).single();
    if(error) throw error;
    return Response.json(data,{headers:{'Cache-Control':'private, no-store'}});
  } catch {return Response.json({error:'Order not found or temporarily unavailable.'},{status:404});}
}
