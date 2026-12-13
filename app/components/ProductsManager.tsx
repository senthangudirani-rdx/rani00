'use client';
import Image from 'next/image';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { supabase } from '../lib/supabaseClient';
import { productInput, type Product } from '../lib/product';

export default function ProductsManager() {
  const creationKey=useRef<string|null>(null);
  const uploaded=useRef(new Map<string,string>());
  const [products, setProducts] = useState<Product[]>([]);
  const [editing, setEditing] = useState<Partial<Product> | null>(null);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    let active = true;
    void supabase.rpc('admin_products').then(({ data, error }) => {
      if (!active) return;
      if (error) setMessage('Cannot load products. Confirm administrator access and apply migration 002.');
      else setProducts(data ?? []);
    });
    return () => { active = false; };
  }, [revision]);
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (busy) return;
    const form = new FormData(event.currentTarget);
    setMessage(''); setBusy(true);
    try {
      const values = productInput(form);
      const files = form.getAll('photos').filter((value): value is File => value instanceof File && value.size > 0);
      const kept = form.getAll('keep_image').map(String);
      if (files.length + kept.length > 8) throw Error('Choose up to eight images in total.');
      if (files.some(file => file.size > 5242880 || !['image/jpeg','image/png','image/webp'].includes(file.type))) throw Error('Images must be JPEG, PNG or WebP, up to 5 MB each.');
      const images = [...kept];
      for (const file of files) {
        const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await file.arrayBuffer()))).map(b=>b.toString(16).padStart(2,'0')).join('');
        const cached=uploaded.current.get(digest);if(cached){images.push(cached);continue;}
        const extension = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' }[file.type];
        const path = `catalogue/${crypto.randomUUID()}.${extension}`;
        const { error } = await supabase.storage.from('products-image').upload(path, file, { upsert: false, contentType: file.type });
        if (error) throw Error('Image upload failed. Product changes were not saved.');
        const url=supabase.storage.from('products-image').getPublicUrl(path).data.publicUrl;
        uploaded.current.set(digest,url);images.push(url);
      }
      const payload = { ...values, images, photo_url: images[0] ?? null, moq: String(values.minimum_quantity), moq_export: String(values.export_minimum_quantity) };
      if(!editing?.id&&!creationKey.current)creationKey.current=crypto.randomUUID();
      const {error}=editing?.id?await supabase.from('products').update(payload).eq('id',editing.id).select('id').single():await supabase.rpc('admin_create_product',{p_key:creationKey.current,p_data:payload});
      if (error) throw Error('Product could not be saved. Check that the SKU is unique and the database migration is applied. Uploaded images remain in Storage.');
      uploaded.current.clear();creationKey.current=null;setEditing(null); setRevision(value => value + 1); setMessage('Product saved.');
    } catch (error) { setMessage(error instanceof Error ? error.message : 'Unable to save product.'); }
    finally { setBusy(false); }
  }
  return <section className="admin-panel"><h2>Product Management</h2>
    <button className="admin-btn" onClick={() => {creationKey.current=null;setEditing({ price: 0, cost: 0, stock: 0, minimum_quantity: 1, export_minimum_quantity: 1, active: true, sales_method: 'quotation', images: [] });}}>Add Product</button>
    {message && <p role="status">{message}</p>}
    {editing && <form key={editing.id ?? 'new'} onSubmit={save} className="form-stack">
      <fieldset disabled={busy} className="form-stack" style={{ border: 0 }}>
        {(['name','sku','category','unit','packaging'] as const).map(key => <label key={key}>{key.replaceAll('_',' ')}<input name={key} defaultValue={String(editing[key] ?? '')} required={key === 'name' || key === 'unit'} maxLength={key === 'name' ? 200 : 100} /></label>)}
        <label>Description<textarea name="description" maxLength={5000} defaultValue={editing.description ?? ''} /></label>
        {(['price','cost','stock','minimum_quantity','export_minimum_quantity'] as const).map(key => <label key={key}>{key.replaceAll('_',' ')}<input name={key} type="number" min={key.includes('minimum') ? '0.000001' : '0'} step="0.000001" required defaultValue={editing[key] ?? 0} /></label>)}
        <label>Sales Method<select name="sales_method" defaultValue={editing.sales_method ?? 'quotation'}><option value="quotation">Request Quotation</option><option value="buy">Buy Now (India)</option><option value="both">Both</option></select></label>
        <label><input name="active" type="checkbox" defaultChecked={editing.active} /> Active (uncheck to archive)</label>
        {(editing.images?.length ? editing.images : editing.photo_url ? [editing.photo_url] : []).map(url => <label key={url}><input type="checkbox" name="keep_image" value={url} defaultChecked /> Keep image <Image unoptimized src={url} alt="Current product" width={80} height={80} /></label>)}
        <label>Add Images<input name="photos" type="file" accept="image/jpeg,image/png,image/webp" multiple /></label>
        <button className="admin-btn" type="submit">{busy ? 'Saving…' : 'Save Product'}</button>
        <button type="button" className="admin-btn secondary" onClick={() => setEditing(null)}>Cancel</button>
      </fieldset>
    </form>}
    <table className="admin-table"><thead><tr><th>Product / SKU</th><th>Sales</th><th>Price</th><th>Stock</th><th>Status</th><th>Action</th></tr></thead><tbody>{products.map(product => <tr key={product.id}><td>{product.name}<br />{product.sku}</td><td>{product.sales_method}</td><td>₹{product.price}</td><td>{product.stock} {product.unit}</td><td>{product.active ? 'Active' : 'Archived'}</td><td><button className="admin-btn secondary" onClick={() => setEditing(product)}>Edit</button></td></tr>)}</tbody></table>
  </section>;
}
