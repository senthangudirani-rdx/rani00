'use client';
import Image from 'next/image';
import WebsiteBrand from "./WebsiteBrand";

import { useEffect, useState } from 'react';
import Link from 'next/link';
import ProductActions from './ProductActions';
import { supabase } from '../lib/supabaseClient';
import { type Product, publicProductFields } from '../lib/product';

export default function Catalogue({embedded=false}:{embedded?:boolean}) {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [failedImages, setFailedImages] = useState<string[]>([]);
  useEffect(() => {
    let active = true;
    void supabase.from('products').select(publicProductFields).eq('active',true).order('name').then(({ data, error }) => {
      if (!active) return;
      if (error) setError('Products could not be loaded. Please try again later.');
      else setProducts((data ?? []) as unknown as Product[]);
      setLoading(false);
    });
    return () => { active = false; };
  }, []);
  const filtered = products.filter(p => (!category || p.category === category) && `${p.name} ${p.category} ${p.description ?? ''}`.toLowerCase().includes(search.trim().toLowerCase()));
  const clearFilters = () => { setSearch(''); setCategory(''); };
  const content = <>
    <div className="cat-intro"><span className="pd-small-label">THE RANI COLLECTION</span>{embedded ? <h3>Products for your next order.</h3> : <h1>Products for your<br/>next order.</h1>}<p>Explore agricultural and natural products for domestic and international buyers. Find the details, then order or request a quotation.</p></div>
    <div className="cat-filters"><label>Search products<input type="search" placeholder="Search by name or keyword" value={search} onChange={e => setSearch(e.target.value)}/></label><label>Category<select value={category} onChange={e => setCategory(e.target.value)}><option value="">All categories</option>{Array.from(new Set(products.map(p=>p.category))).filter(Boolean).sort().map(value=><option key={value}>{value}</option>)}</select></label></div>
    {!loading && !error && <div className="cat-results"><p role="status">{filtered.length} {filtered.length===1?'product':'products'} in the collection</p>{(search || category) && <button onClick={clearFilters}>Clear filters ×</button>}<span>Domestic orders · Export enquiries</span></div>}
    {loading && <p className="cat-state" role="status">Loading the collection…</p>}{error && <p className="cat-state" role="alert">{error}</p>}
    {!loading && !error && !filtered.length && <div className="cat-state"><h2>No products found</h2><p>Try another keyword or browse all categories.</p>{(search || category) && <button className="btn primary" onClick={clearFilters}>Show all products</button>}</div>}
    <div className="cat-grid">{filtered.map(product => {
      const photo=product.photo_url || product.images?.[0];
      return <article className="cat-card" key={product.id}><Link href={`/products/${product.id}`} className="cat-image" aria-label={`View ${product.name}`} tabIndex={-1}>
        {photo && !failedImages.includes(photo) ? (
          <Image unoptimized width={640} height={640} src={photo} alt={product.name} loading="lazy" onError={()=>setFailedImages(current=>[...current,photo])}/>
        ) : <span className="cat-placeholder">RANI<small>Image coming soon</small></span>}<span className="cat-tag">{product.category || 'RANI collection'}</span></Link>
        <div className="cat-card-body"><h2><Link href={`/products/${product.id}`}>{product.name}</Link></h2><p className="cat-description">{product.description || 'Explore product specifications and ordering options.'}</p><div className="cat-card-meta"><span>Domestic minimum</span><strong>{product.minimum_quantity} {product.unit}</strong></div><div className="cat-price">{product.sales_method==='quotation' || product.price==null ? 'Pricing on request' : <>{new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:2}).format(Number(product.price))}<small> / {product.unit}</small></>}</div><Link className="cat-view" href={`/products/${product.id}`}>View Product <span aria-hidden="true">↗</span></Link><div className="cat-purchase"><ProductActions product={product} compact/></div></div></article>;
    })}</div>
    <aside className="cat-help"><div><span className="pd-small-label">HAVE A SPECIFIC REQUIREMENT?</span><h2>Let’s talk about your order.</h2><p>Share your quantity, packaging and delivery destination with our team.</p></div><Link href="/contact">Contact RANI ↗</Link></aside>
  </>;
  if(embedded) return <section className="cat-catalogue cat-embedded" aria-label="Product catalogue">{content}</section>;
  return <div className="pd-page cat-catalogue"><header className="pd-header"><div className="pd-shell"><WebsiteBrand/><nav aria-label="Main navigation"><Link href="/products" className="pd-nav-current" aria-current="page">Products</Link><Link href="/contact">Contact</Link><Link href="/cart" className="pd-cart-link">Cart ↗</Link></nav></div></header><main className="pd-shell"><nav className="pd-breadcrumb" aria-label="Breadcrumb"><Link href="/">Home</Link><span aria-hidden="true">/</span><span aria-current="page">Products</span></nav>{content}</main><footer className="pd-footer"><div className="pd-shell"><span>RANI LOGISTICS</span><p>Connecting products. Building possibilities.</p><Link href="/">Back to home ↑</Link></div></footer></div>;
}

