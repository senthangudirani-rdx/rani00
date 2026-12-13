import test from 'node:test';
import assert from 'node:assert/strict';
import { readCart, writeCart, addToCart } from '../app/lib/cart.ts';
import { productInput, publicProductFields } from '../app/lib/product.ts';

test('cart adds, combines, updates and removes items in browser storage', () => {
  const values = new Map();
  globalThis.localStorage = { getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, value) };
  globalThis.window = { dispatchEvent: () => true };
  try {
    assert.deepEqual(readCart(), []);
    addToCart(1, 2); addToCart(1, 3); addToCart(2, 1);
    assert.deepEqual(readCart(), [{ id: 1, quantity: 5 }, { id: 2, quantity: 1 }]);
    writeCart([{ id: 1, quantity: 4 }]);
    assert.deepEqual(readCart(), [{ id: 1, quantity: 4 }]);
    writeCart([]); assert.deepEqual(readCart(), []);
    values.set('rani-cart-v1', '{broken'); assert.deepEqual(readCart(), []);
    values.set('rani-cart-v1', JSON.stringify([{ id: -1, quantity: 1 }, { id: 1, quantity: 0 }, { id: 2, quantity: '5' }, { id: 3, quantity: 2 }]));
    assert.deepEqual(readCart(), [{ id: 3, quantity: 2 }]);
  } finally { delete globalThis.localStorage; delete globalThis.window; }
});

function product(changes = {}) {
  const form = new FormData();
  for (const [key,value] of Object.entries({ name:'Test product',sku:'TEST-01',category:'Natural',unit:'Pieces',price:'100',cost:'50',stock:'10',minimum_quantity:'1',export_minimum_quantity:'20',sales_method:'quotation',active:'on',...changes })) form.set(key,value);
  return form;
}
test('product sales modes and archive fields map correctly', () => {
  for (const method of ['buy','quotation','both']) assert.equal(productInput(product({sales_method:method})).sales_method,method);
  assert.equal(productInput(product({active:''})).active,false);
  assert.equal(productInput(product({active:''})).available,false);
  assert.equal(productInput(product()).export_minimum_quantity,20);
  assert.equal(publicProductFields.split(',').includes('cost'),false);
});
test('product validation rejects negative prices, stock, zero MOQ and unsupported sales methods', () => {
  for (const change of [{price:'-1'},{cost:'NaN'},{stock:'-1'},{minimum_quantity:'0'},{export_minimum_quantity:'0'},{name:' '},{sales_method:'free'},{price:''}]) assert.throws(()=>productInput(product(change)));
});
