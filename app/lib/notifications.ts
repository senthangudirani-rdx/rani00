export type NotificationKind='order_placed'|'payment_confirmed'|'payment_failed'|'order_processing'|'order_dispatched'|'order_delivered'|'order_cancelled'|'refund_updated';
export function notificationTemplate(kind:NotificationKind,reference:string){
  const descriptions:Record<NotificationKind,string>={order_placed:'Your order has been placed. Payment may still be pending.',payment_confirmed:'Your payment has been verified.',payment_failed:'Your payment attempt failed. Check order status before retrying.',order_processing:'Your order is being processed.',order_dispatched:'Your order has been dispatched.',order_delivered:'Your order has been marked delivered.',order_cancelled:'Your order has been cancelled.',refund_updated:'Your refund status has been updated.'};
  return {subject:`RANI Logistics: ${kind.replaceAll('_',' ')}`,text:`${descriptions[kind]}\nOrder reference: ${reference}\nContact RANI Logistics if you need assistance.`};
}
// A provider can implement this interface after approval. No provider is activated.
export interface TransactionalEmailProvider {
  send(message:{to:string;subject:string;text:string;idempotencyKey:string}):Promise<{providerReference:string;status:'accepted'}>;
}
// 'accepted' must never be displayed as 'delivered'; delivery needs a verified provider callback.

export type NotificationJob={id:number;eventKey:string;kind:NotificationKind;reference:string;recipient:string|null;attempts:number};
// A durable store must claim with a lease and atomically compare the lease on completion.
export interface NotificationStore{
 claim():Promise<NotificationJob|null>;
 finish(id:number,result:{status:'accepted'|'retry'|'failed'|'skipped';providerReference?:string;retryAt?:string}):Promise<void>;
}
export async function dispatchNotification(store:NotificationStore,provider:TransactionalEmailProvider|null,enabled=false,now=Date.now()){
 if(!enabled||!provider)return 'disabled';
 const job=await store.claim();if(!job)return 'empty';
 if(!job.recipient||! /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(job.recipient)){
  await store.finish(job.id,{status:'skipped'});return 'skipped';
 }
 try{
  const result=await provider.send({to:job.recipient,...notificationTemplate(job.kind,job.reference),idempotencyKey:job.eventKey});
  if(result.status!=='accepted'||!result.providerReference)throw Error('Invalid provider acknowledgement');
  await store.finish(job.id,{status:'accepted',providerReference:result.providerReference});return 'accepted';
 }catch{
  const status=job.attempts>=5?'failed':'retry';
  await store.finish(job.id,{status,retryAt:new Date(now+Math.min(3600000,60000*2**Math.min(job.attempts,6))).toISOString()});return status;
 }
}
