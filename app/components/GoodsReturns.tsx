'use client';
import {useRef,useState,type FormEvent} from 'react';
import {supabase} from '../lib/supabaseClient';
type Line={id:number;name:string;quantity:number;returned_quantity:number};
export default function GoodsReturns(){
 const [reference,setReference]=useState(''),[lines,setLines]=useState<Line[]>([]),[message,setMessage]=useState(''),[busy,setBusy]=useState(false);
 const attempt=useRef<{payload:string;key:string}|null>(null);
 async function lookup(){setBusy(true);setLines([]);try{
  const {data:order,error}=await supabase.from('orders').select('id').eq('reference',reference.trim()).single();if(error)throw error;
  const result=await supabase.from('order_items').select('id,name,quantity,returned_quantity').eq('order_id',order.id);if(result.error)throw result.error;
  setLines(result.data);setMessage('');
 }catch{setMessage('Order unavailable. Check the reference, session and migration 004.');}finally{setBusy(false);}}
 async function save(event:FormEvent<HTMLFormElement>){event.preventDefault();if(busy)return;const form=event.currentTarget,fields=new FormData(form);const payload=JSON.stringify({p_item:Number(fields.get('item')),p_quantity:Number(fields.get('quantity')),p_restock:fields.get('restock')==='on',p_reason:String(fields.get('reason'))});
  if(attempt.current?.payload!==payload)attempt.current={payload,key:crypto.randomUUID()};setBusy(true);
  try{const {error}=await supabase.rpc('admin_goods_return',{...JSON.parse(payload),p_key:attempt.current.key});if(error)throw error;
   setMessage('Goods return recorded. Financial refunds are reconciled separately.');setLines([]);attempt.current=null;form.reset();
  }catch{setMessage('Return could not be confirmed. Retry with the same details; only shipped, paid goods and remaining quantities are accepted.');}finally{setBusy(false);}
 }
 return <section className="admin-panel"><h2>Returned Goods</h2><p>Record physically received goods. Only resaleable goods restore stock and reverse their historical cost. Damaged returns retain their cost. This does not issue a financial refund.</p><label>Order Reference<input value={reference} onChange={e=>setReference(e.target.value)} /></label><button className="admin-btn" disabled={busy} onClick={lookup}>Find Order Items</button>{message&&<p role="status">{message}</p>}{lines.length>0&&<form className="form-stack" onSubmit={save}><label>Item<select name="item">{lines.map(line=><option key={line.id} value={line.id}>{line.name} — supplied {line.quantity}, returned {line.returned_quantity}</option>)}</select></label><label>Returned Quantity<input name="quantity" type="number" min="0.000001" step="0.000001" required /></label><label><input name="restock" type="checkbox" /> Inspected and resaleable: restore stock</label><label>Reason<textarea name="reason" required maxLength={1000}/></label><button disabled={busy} className="admin-btn">Record Goods Return</button></form>}</section>;
}
