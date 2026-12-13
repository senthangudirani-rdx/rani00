'use client';
import Image from 'next/image';
import WebsiteBrand from "../components/WebsiteBrand";

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { readCart, writeCart, type CartItem } from '../lib/cart';
import { supabase } from '../lib/supabaseClient';
import { publicProductFields, type Product } from '../lib/product';

const money = (value: number) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 }).format(value);

export default function CartPage() {
  const [items, setItems] = useState<CartItem[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [failedImages, setFailedImages] = useState<string[]>([]);
  useEffect(() => {
    let active = true;
    const cart = readCart();
    async function load() {
      if (!cart.length) { if (active) setReady(true); return; }
      const { data, error } = await supabase.from('products').select(publicProductFields).in('id', cart.map(item => item.id)).eq('active', true);
      if (!active) return;
      if (error) setError('Could not verify current prices and availability. Please refresh to try again.');
      else { setProducts((data ?? []) as unknown as Product[]); setItems(cart); }
      setReady(true);
    }
    void load();
    return () => { active = false; };
  }, []);
  function update(next: CartItem[], message = '') {
    try { writeCart(next); setItems(next); setError(''); setNotice(message); }
    catch { setError('Could not save cart changes. Please try again.'); }
  }
  function changeQuantity(id: number, value: number) {
    if (!Number.isFinite(value) || value <= 0) { setNotice('Enter a quantity greater than zero.'); return; }
    update(items.map(item => item.id === id ? { ...item, quantity: Number(value.toFixed(6)) } : item));
  }
  function itemIssue(item: CartItem, product: Product | undefined) {
    if (!product || !product.available || product.sales_method === 'quotation' || product.price == null || product.stock <= 0) return 'Currently unavailable for online purchase. Remove this item to continue.';
    if (item.quantity < product.minimum_quantity) return `Minimum order: ${product.minimum_quantity} ${product.unit}. Please increase the quantity.`;
    if (item.quantity > product.stock) return `Only ${product.stock} ${product.unit} available. Please reduce the quantity.`;
    return '';
  }
  const unavailable = items.some(item => itemIssue(item, products.find(p => p.id === item.id)));
  const subtotal = items.reduce((sum, item) => sum + (products.find(p => p.id === item.id)?.price ?? 0) * item.quantity, 0);
  const canCheckout = ready && !error && items.length > 0 && !unavailable;
  return <div className="pd-page ct-page">
    <header className="pd-header"><div className="pd-shell"><WebsiteBrand/><nav aria-label="Main navigation"><Link href="/products">Products</Link><Link href="/contact">Contact</Link><Link className="pd-cart-link" aria-current="page" href="/cart">Cart {ready && !error ? `(${items.length})` : ''}</Link></nav></div></header>
    <main className="pd-shell ct-main">
      <nav className="pd-breadcrumb" aria-label="Breadcrumb"><Link href="/">Home</Link><span aria-hidden="true">/</span><Link href="/products">Products</Link><span aria-hidden="true">/</span><span aria-current="page">Your cart</span></nav>
      <div className="ct-heading"><div><span className="pd-small-label">YOUR SELECTION</span><h1>Your shopping cart.</h1><p>Review your products and quantities before checkout.</p></div><Link href="/products">Continue shopping <span aria-hidden="true">↗</span></Link></div>
      <ol className="ct-steps" aria-label="Order progress"><li aria-current="step"><span>01</span> Cart</li><li><span>02</span> Delivery & payment</li><li><span>03</span> Confirmation</li></ol>
      {!ready && <div className="ct-empty" role="status"><h2>Getting your cart ready…</h2><p>Checking current prices and availability.</p></div>}
      {error && <p className="ct-alert" role="alert">{error}</p>}
      {notice && <p className="ct-notice" role="status">{notice}</p>}
      {ready && !error && !items.length && <section className="ct-empty"><div className="ct-bag" aria-hidden="true">＋</div><span className="pd-small-label">ROOM FOR SOMETHING GOOD</span><h2>Your cart is waiting.</h2><p>Explore the RANI collection and find the products for your next order.</p><Link className="btn primary" href="/products">Explore products <span aria-hidden="true">↗</span></Link><Link className="ct-empty-contact" href="/contact">Need help choosing? Contact our team</Link></section>}
      {ready && items.length > 0 && <div className="ct-layout"><section className="ct-items" aria-label="Cart items"><div className="ct-items-heading"><h2>Your products</h2><span>{items.length} {items.length === 1 ? 'product' : 'products'}</span></div>
        {items.map(item => {
          const product = products.find(p => p.id === item.id), photo = product?.photo_url || product?.images?.[0];
          const issue = itemIssue(item, product);
          return <article className="ct-item" key={item.id}>
            <div className="ct-item-image">{photo && !failedImages.includes(photo) ? (
              <Image unoptimized width={180} height={180} src={photo} alt={product?.name ?? 'Product'} onError={() => setFailedImages(current => [...current, photo])}/>
            ) : <span>RANI</span>}</div>
            <div className="ct-item-info"><span className="pd-small-label">{product?.category || 'PRODUCT'}</span><h3>{product ? <Link href={`/products/${item.id}`}>{product.name}</Link> : 'Unavailable product'}</h3>{product?.packaging && <p className="ct-packaging">{product.packaging}</p>}<p className="ct-unit-price">{product?.price == null ? 'Price unavailable' : money(product.price)}{product && <span> / {product.unit}</span>}</p>
              <div className="ct-item-controls"><div className="ct-quantity"><button type="button" aria-label={`Decrease quantity of ${product?.name ?? 'unavailable product'}`} disabled={item.quantity <= (product?.minimum_quantity ?? 1)} onClick={() => changeQuantity(item.id, Math.max(product?.minimum_quantity ?? 1, item.quantity - 1))}>−</button><input aria-label={`Quantity for ${product?.name ?? 'unavailable product'}`} type="number" min={product?.minimum_quantity ?? 1} max={product?.stock ?? 0} step="0.000001" value={item.quantity} onChange={e => changeQuantity(item.id, Number(e.target.value))}/><button type="button" aria-label={`Increase quantity of ${product?.name ?? 'unavailable product'}`} disabled={!product || item.quantity >= product.stock} onClick={() => changeQuantity(item.id, Math.min(product?.stock ?? item.quantity, item.quantity + 1))}>+</button></div><button className="ct-remove" type="button" aria-label={`Remove ${product?.name ?? 'unavailable product'}`} onClick={() => update(items.filter(row => row.id !== item.id), `${product?.name ?? 'Product'} removed from your cart.`)}>Remove</button></div>
              {issue ? <p className="ct-item-warning" role="alert">{issue}</p> : <p className="ct-stock">Available · Minimum {product?.minimum_quantity} {product?.unit}</p>}
            </div><div className="ct-line-total"><span>ITEM TOTAL</span><strong>{product?.price == null ? '—' : money(product.price * item.quantity)}</strong></div>
          </article>;
        })}
        <div className="ct-help"><span className="ct-help-symbol" aria-hidden="true">↗</span><div><h3>Ordering for your business?</h3><p>For bulk quantities, export orders or specific packaging, <Link href="/contact">talk to our team</Link>.</p></div></div>
      </section><aside className="ct-summary" aria-labelledby="cart-summary-title"><span className="pd-small-label">READY WHEN YOU ARE</span><h2 id="cart-summary-title">Order summary</h2><dl><div><dt>Product subtotal</dt><dd>{money(subtotal)}</dd></div><div><dt>Shipping</dt><dd>At checkout</dd></div><div><dt>Applicable taxes</dt><dd>At checkout</dd></div></dl><div className="ct-subtotal"><span>Subtotal</span><strong>{money(subtotal)}</strong></div><p className="ct-summary-note">Final total, including shipping and applicable taxes, is confirmed at checkout.</p>{canCheckout ? <Link className="btn primary ct-checkout" href="/checkout">Proceed to checkout <span aria-hidden="true">→</span></Link> : <><button className="btn primary ct-checkout" disabled>Proceed to checkout</button><p className="ct-item-warning">Resolve the cart issues above to continue.</p></>}<p className="ct-delivery">Delivery within India</p><div className="ct-test-note">Payments are currently in test mode.</div></aside></div>}
    </main><footer className="pd-footer"><div className="pd-shell"><span>RANI LOGISTICS</span><p>Connecting products. Building possibilities.</p><Link href="/contact">Need assistance? ↗</Link></div></footer>
  </div>;
}

