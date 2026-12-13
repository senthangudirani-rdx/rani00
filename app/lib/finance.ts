export type FinanceOrder={sales_channel?:string;received_paise?:number;total_paise:number;subtotal_paise:number;shipping_paise:number;tax_paise:number;cogs_paise:number;returned_cogs_paise?:number;refunded_paise:number;payment_status:string;status:string};
export function financeSummary(orders:FinanceOrder[],expenses:{category:string;amount_paise:number}[]){
  const paid=orders.filter(o=>o.sales_channel==='wholesale'||['paid','partially_refunded','refunded'].includes(o.payment_status));
  const receipts=paid.reduce((s,o)=>s+(o.sales_channel==='wholesale'?(o.received_paise??0):o.total_paise),0), refunds=paid.reduce((s,o)=>s+o.refunded_paise,0);
  const sales=paid.filter(o=>o.status!=='payment_review'&&o.status!=='cancelled');
  const revenue=sales.reduce((s,o)=>s+o.subtotal_paise+o.shipping_paise,0);
  // Refunds are proportionally allocated between sale value and tax; COGS remains until goods returns are accounted for.
  const refundSales=sales.reduce((s,o)=>s+Math.round(o.refunded_paise*(o.subtotal_paise+o.shipping_paise)/o.total_paise),0);
  const cogs=sales.reduce((s,o)=>s+o.cogs_paise-(o.returned_cogs_paise??0),0);
  const operating=expenses.filter(e=>e.category!=='purchase').reduce((s,e)=>s+e.amount_paise,0);
  return {receipts,refunds,netReceipts:receipts-refunds,revenue:revenue-refundSales,cogs,grossProfit:revenue-refundSales-cogs,operating,netProfit:revenue-refundSales-cogs-operating,purchases:expenses.filter(e=>e.category==='purchase').reduce((s,e)=>s+e.amount_paise,0),outstanding:orders.filter(o=>o.payment_status==='unpaid'&&o.status!=='cancelled').reduce((s,o)=>s+o.total_paise-(o.received_paise??0),0)};
}
export function csvCell(value:unknown){let text=String(value??'');if(/^[\s\u0000-\u001f]*[=+\-@]|^[\t\r\n]/.test(text))text=`'${text}`;return `"${text.replaceAll('"','""')}"`;}

export type CashEvent={kind:string;amount_paise:number;created_at:string};
// Ledger recording dates are distinct from order creation and bank settlement dates.
export function cashByPeriod(events:CashEvent[],monthly=false){
  const groups=new Map<string,{period:string;receipts:number;refunds:number;netCash:number}>();
  for(const event of events){
    if(!['captured','refund','wholesale_receipt'].includes(event.kind))continue;
    const period=new Date(new Date(event.created_at).getTime()+330*60000).toISOString().slice(0,monthly?7:10);
    const row=groups.get(period)??{period,receipts:0,refunds:0,netCash:0};
    if(event.kind==='refund')row.refunds+=Number(event.amount_paise);else row.receipts+=Number(event.amount_paise);
    row.netCash=row.receipts-row.refunds;groups.set(period,row);
  }
  return [...groups.values()].sort((a,b)=>a.period.localeCompare(b.period));
}

export type DatedOrder=FinanceOrder & {id:string;created_at:string};
export function salesByPeriod(orders:DatedOrder[],monthly=false){
  const groups=new Map<string,DatedOrder[]>();
  for(const order of orders){const date=new Date(new Date(order.created_at).getTime()+330*60000).toISOString().slice(0,monthly?7:10);groups.set(date,[...(groups.get(date)??[]),order]);}
  return Array.from(groups.entries()).sort(([a],[b])=>a.localeCompare(b)).map(([period,rows])=>({period,...financeSummary(rows,[])}));
}
export function productProfit(orders:DatedOrder[],lines:{order_id:string;name:string;quantity:number;line_total_paise:number;line_cost_paise:number;returned_cost_paise?:number}[]){
  const paid=new Map(orders.filter(o=>o.status!=='payment_review'&&o.status!=='cancelled'&&(o.sales_channel==='wholesale'||o.payment_status!=='unpaid')).map(o=>[o.id,o]));
  const result=new Map<string,{name:string;quantity:number;revenue:number;cogs:number;grossProfit:number}>();
  for(const line of lines){const order=paid.get(line.order_id);if(!order)continue;const row=result.get(line.name)??{name:line.name,quantity:0,revenue:0,cogs:0,grossProfit:0};row.quantity+=Number(line.quantity);row.revenue+=Number(line.line_total_paise)-Math.round(Number(line.line_total_paise)*order.refunded_paise/order.total_paise);row.cogs+=Number(line.line_cost_paise)-Number(line.returned_cost_paise??0);row.grossProfit=row.revenue-row.cogs;result.set(line.name,row);}
  return [...result.values()];
}
