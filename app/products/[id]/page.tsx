import WebsiteBrand from "../../components/WebsiteBrand";
import { Suspense } from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { createClient } from '@supabase/supabase-js';
import ProductActions from '../../components/ProductActions';
import ProductGallery from '../../components/ProductGallery';
import { publicProductFields, type Product } from '../../lib/product';

async function Details({params}:{params:Promise<{id:string}>}){
 const {id}=await params;if(!/^\d+$/.test(id))notFound();
 const db=createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!,process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,{auth:{persistSession:false}});
 const {data,error}=await db.from('products').select(publicProductFields).eq('id',id).eq('active',true).maybeSingle();
 if(error)return <p className="pd-loading" role="alert">Unable to load this product. Please try again later.</p>;
 if(!data)notFound();
 const product=data as unknown as Product;
 const images=[...new Set((product.images?.length?product.images:product.photo_url?[product.photo_url]:[]).filter(Boolean))];
 const quotationOnly=product.sales_method==='quotation';
 return <>
  <nav className="pd-breadcrumb" aria-label="Breadcrumb"><Link href="/">Home</Link><span aria-hidden="true">/</span><Link href="/products">Products</Link><span aria-hidden="true">/</span><span aria-current="page">{product.name}</span></nav>
  <div className="pd-hero"><ProductGallery images={images} name={product.name}/><section className="pd-summary" aria-labelledby="product-title">
   <div className="pd-kicker"><span>{product.category||'Our collection'}</span><span className="pd-category-line"/></div>
   <h1 id="product-title">{product.name}</h1>
   <p className="pd-description">{product.description||'Contact our team for product specifications and supply details.'}</p>
   <div className="pd-pricing"><span className="pd-small-label">{quotationOnly?'TAILORED TO YOUR ORDER':'PRODUCT PRICE'}</span><p className="pd-price">{quotationOnly?'Pricing on request':product.price==null?'Contact us for pricing':<>{new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:2}).format(Number(product.price))}<span> / {product.unit}</span></>}</p><p>{quotationOnly?'Share your quantity, packaging and destination for a quotation.':'Shipping and applicable taxes are confirmed at checkout.'}</p></div>
   <div className="pd-moq"><div><span>Domestic MOQ</span><strong>{product.minimum_quantity} <small>{product.unit}</small></strong><span>For orders within India</span></div><div><span>Export MOQ</span><strong>{product.export_minimum_quantity} <small>{product.unit}</small></strong><span>For international enquiries</span></div></div>
   <ProductActions product={product}/>
   <div className="pd-support"><span className="pd-support-icon" aria-hidden="true">↗</span><p>Have specific requirements?<br/><Link href="/contact">Talk to the RANI team →</Link></p></div>
  </section></div>
  <div className="pd-details-grid"><section className="pd-detail-card"><span className="pd-small-label">THE DETAILS</span><h2>Know your product.</h2><dl><div><dt>Category</dt><dd>{product.category||'General'}</dd></div><div><dt>Packaging</dt><dd>{product.packaging||'Discuss packaging with our team'}</dd></div><div><dt>Quantity unit</dt><dd>{product.unit}</dd></div>{product.sku&&<div><dt>SKU</dt><dd>{product.sku}</dd></div>}<div><dt>Ordering</dt><dd>{quotationOnly?'Request a quotation':product.sales_method==='both'?'Buy online or request a quotation':'Buy online within India'}</dd></div></dl></section>
   <section className="pd-ordering-card"><span className="pd-small-label">FROM ENQUIRY TO DELIVERY</span><h2>Your order, made clear.</h2><ol><li><span>01</span><div><h3>Tell us what you need</h3><p>Choose your quantity and share any packaging requirements.</p></div></li><li><span>02</span><div><h3>Confirm the details</h3><p>Review pricing, availability and delivery arrangements before proceeding.</p></div></li><li><span>03</span><div><h3>Plan your delivery</h3><p>Online checkout is for India. International orders are handled through quotations.</p></div></li></ol></section>
  </div>
  <div className="pd-explore"><div><span className="pd-small-label">MORE FROM RANI</span><h2>Find what your business needs.</h2></div><Link href="/products">Explore all products ↗</Link></div>
 </>;
}
export default function ProductPage({params}:{params:Promise<{id:string}>}){
 return <div className="pd-page"><header className="pd-header"><div className="pd-shell"><WebsiteBrand/><nav aria-label="Main navigation"><Link href="/products" className="pd-nav-current">Products</Link><Link href="/contact">Contact</Link><Link href="/cart" className="pd-cart-link">Cart ↗</Link></nav></div></header><main className="pd-shell"><Suspense fallback={<div className="pd-loading" role="status">Loading product details…</div>}><Details params={params}/></Suspense></main><footer className="pd-footer"><div className="pd-shell"><span>RANI LOGISTICS</span><p>Connecting products. Building possibilities.</p><Link href="/products">Back to catalogue ↑</Link></div></footer></div>;
}
