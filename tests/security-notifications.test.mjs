import test from 'node:test';
import assert from 'node:assert/strict';
import {boundedBody} from '../app/lib/request-body.ts';
import {dispatchNotification} from '../app/lib/notifications.ts';
import {financeSummary} from '../app/lib/finance.ts';
test('streaming request limit counts bytes and cancels oversized bodies',async()=>{
 const request=(body)=>new Request('http://localhost',{method:'POST',body});
 assert.equal(await boundedBody(request('{"ok":true}')), '{"ok":true}');
 await assert.rejects(boundedBody(request('éé'),3),/too large/);
 await assert.rejects(boundedBody(new Request('http://localhost')),/required/);
});
test('notification worker is disabled by default, retries with stable key and records accepted only',async()=>{
 const results=[],messages=[];let claims=0,fail=true;
 const store={claim:async()=>{claims++;return {id:1,eventKey:'one:paid',kind:'payment_confirmed',reference:'TEST',recipient:'fixture@example.invalid',attempts:1};},finish:async(id,result)=>results.push(result)};
 const provider={send:async(message)=>{messages.push(message);if(fail)throw Error('mock failure');return {providerReference:'mock-1',status:'accepted'};}};
 assert.equal(await dispatchNotification(store,provider),'disabled');assert.equal(claims,0);
 assert.equal(await dispatchNotification(store,provider,true,0),'retry');fail=false;
 assert.equal(await dispatchNotification(store,provider,true,0),'accepted');
 assert.equal(messages[0].idempotencyKey,messages[1].idempotencyKey);assert.equal(messages[1].to,'fixture@example.invalid');
 assert.equal(results[1].status,'accepted');assert.ok(!results.some(r=>r.status==='delivered'));
});
test('late payment under review is cash but not earned sales or COGS',()=>{
 const report=financeSummary([{total_paise:11000,subtotal_paise:10000,shipping_paise:0,tax_paise:1000,cogs_paise:4000,refunded_paise:0,payment_status:'paid',status:'payment_review'}],[]);
 assert.equal(report.receipts,11000);assert.equal(report.revenue,0);assert.equal(report.cogs,0);
});
