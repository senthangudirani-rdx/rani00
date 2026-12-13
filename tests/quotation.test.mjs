import test from 'node:test';
import assert from 'node:assert/strict';
import { quotationPayload, quotationError } from '../app/lib/quotation.ts';

function form(changes = {}) {
  const values = { customer_type: 'Individual', customer_name: 'Test Buyer', company_name: '',
    whatsapp_number: '+91 90000 00000', email: '', market: 'Domestic', product_name: 'Coconut',
    quantity: '10.5', quantity_unit: 'Kg', shipping_method: 'Not Decided',
    destination_country: 'India', destination_port: 'Test City', sample_requested: 'false', ...changes };
  const result = new FormData();
  for (const [key, value] of Object.entries(values)) result.set(key, value);
  return result;
}
test('maps real columns, normalizes phone and preserves optional email', () => {
  const value = quotationPayload(form());
  assert.equal(value.whatsapp_number, '+919000000000');
  assert.equal(value.product_name, 'Coconut');
  assert.equal(value.quantity_unit, 'Kg');
  assert.equal(value.sample_requested, false);
  assert.equal(value.email, '');
});
test('company requests require company name', () => {
  assert.throws(() => quotationPayload(form({ customer_type: 'Company' })));
  assert.equal(quotationPayload(form({ customer_type: 'Company', company_name: 'Test Company' })).company_name, 'Test Company');
});
test('rejects missing names, malformed contact details and invalid quantities', () => {
  for (const change of [{ customer_name: '  ' }, { whatsapp_number: '123' }, { email: 'wrong' },
    { quantity: '-1' }, { quantity: '0' }, { quantity: 'Infinity' }, { quantity: '1e4' },
    { quantity: '100000001' }, { quantity: '1.0000001' }, { quantity_unit: 'invalid' },
    { sample_requested: 'anything' }, { notes: 'x'.repeat(3001) }]) {
    assert.throws(() => quotationPayload(form(change)), JSON.stringify(change).slice(0, 100));
  }
});
test('international destinations allowed only for international quotations', () => {
  assert.throws(() => quotationPayload(form({ destination_country: 'UAE' })));
  assert.equal(quotationPayload(form({ market: 'International', destination_country: 'UAE', sample_requested: 'true' })).sample_requested, true);
});
test('database errors never disclose internal details or imply success', () => {
  assert.match(quotationError('PGRST202'), /not configured/);
  assert.match(quotationError('42501'), /not configured/);
  assert.match(quotationError('P0001'), /Too many/);
  assert.match(quotationError('unknown'), /could not confirm/);
});
