import test from 'node:test';
import assert from 'node:assert/strict';
import {createHmac} from 'node:crypto';
import {validSignature,testPaymentKeys} from '../app/lib/payment-security.ts';
import {financeSummary,csvCell,salesByPeriod,productProfit} from '../app/lib/finance.ts';
import {isAdministrator,ADMIN_USER_ID} from '../app/lib/admin-role.ts';
import {notificationTemplate} from '../app/lib/notifications.ts';
test('payment signatures reject tampering, malformed signatures and missing secrets',()=>{
 const body='order_test|pay_test',secret='test-secret',signature=createHmac('sha256',secret).update(body).digest('hex');
 assert.equal(validSignature(body,signature,secret),true);assert.equal(validSignature(body+'x',signature,secret),false);assert.equal(validSignature(body,'abc',secret),false);assert.equal(validSignature(body,signature,''),false);
});
test('live payment keys are rejected',()=>{
 const old=process.env.RAZORPAY_KEY_ID,oldSecret=process.env.RAZORPAY_KEY_SECRET;
 try{process.env.RAZORPAY_KEY_ID='rzp_live_test';process.env.RAZORPAY_KEY_SECRET='secret';assert.throws(testPaymentKeys);process.env.RAZORPAY_KEY_ID='rzp_test_example';assert.equal(testPaymentKeys().id,'rzp_test_example');}finally{if(old===undefined)delete process.env.RAZORPAY_KEY_ID;else process.env.RAZORPAY_KEY_ID=old;if(oldSecret===undefined)delete process.env.RAZORPAY_KEY_SECRET;else process.env.RAZORPAY_KEY_SECRET=oldSecret;}
});
test('finance separates unpaid cash, taxes, refunds, COGS and procurement',()=>{
 const paid={total_paise:11000,subtotal_paise:10000,shipping_paise:0,tax_paise:1000,cogs_paise:4000,refunded_paise:5500,payment_status:'partially_refunded',status:'delivered'};
 const report=financeSummary([paid,{...paid,payment_status:'unpaid',refunded_paise:0,status:'pending'}],[{category:'purchase',amount_paise:10000},{category:'shipping',amount_paise:1000}]);
 assert.equal(report.receipts,11000);assert.equal(report.netReceipts,5500);assert.equal(report.outstanding,11000);assert.equal(report.revenue,5000);assert.equal(report.netProfit,0);assert.equal(report.purchases,10000);
});
test('CSV injection is neutralized and administrator checks fail closed',()=>{
 assert.equal(csvCell('=SUM(1)'),`"'=SUM(1)"`);assert.equal(isAdministrator(undefined),false);assert.equal(isAdministrator('other'),false);assert.equal(isAdministrator(ADMIN_USER_ID),true);
});
test('transactional templates reference the correct order without claiming delivery',()=>{
 assert.match(notificationTemplate('payment_confirmed','TEST-123').text,/TEST-123/);assert.match(notificationTemplate('order_placed','TEST-123').text,/pending/);
});
test('sales periods use India dates and product profit uses purchase-time lines',()=>{
 const order={id:'one',created_at:'2026-12-09T20:00:00Z',total_paise:11000,subtotal_paise:10000,shipping_paise:0,tax_paise:1000,cogs_paise:4000,refunded_paise:5500,payment_status:'partially_refunded',status:'delivered'};
 assert.equal(salesByPeriod([order])[0].period,'2026-12-10');assert.equal(salesByPeriod([order],true)[0].period,'2026-12');
 assert.equal(productProfit([order],[{order_id:'one',name:'Test product',quantity:2,line_total_paise:10000,line_cost_paise:4000}])[0].grossProfit,1000);
});

 test('cash ledger groups receipt and refund independently across India dates',async()=>{
 const {cashByPeriod}=await import('../app/lib/finance.ts');
 const rows=cashByPeriod([{kind:'captured',amount_paise:11000,created_at:'2026-11-30T20:00:00Z'},{kind:'refund',amount_paise:5000,created_at:'2026-12-02T02:00:00Z'},{kind:'failed',amount_paise:9000,created_at:'2026-12-02T02:00:00Z'}]);
 assert.deepEqual(rows,[{period:'2026-12-01',receipts:11000,refunds:0,netCash:11000},{period:'2026-12-02',receipts:0,refunds:5000,netCash:-5000}]);
 assert.equal(csvCell('  =HYPERLINK("bad")')[1],String.fromCharCode(39));
 });

test('wholesale receivables and accrued sales are separate from partial cash receipts',()=>{
 const order={sales_channel:'wholesale',received_paise:3000,total_paise:11000,subtotal_paise:10000,shipping_paise:0,tax_paise:1000,cogs_paise:4000,returned_cogs_paise:1000,refunded_paise:0,payment_status:'unpaid',status:'delivered'};
 const report=financeSummary([order],[]);assert.equal(report.receipts,3000);assert.equal(report.outstanding,8000);assert.equal(report.revenue,10000);assert.equal(report.cogs,3000);
});
