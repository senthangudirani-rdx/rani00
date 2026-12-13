'use client';
import {useId,useRef,useState} from 'react';
import Link from 'next/link';
import {useRouter} from 'next/navigation';
import {addToCart,readCart} from '../lib/cart';
import {type Product} from '../lib/product';
import QuotationForm from './QuotationForm';

export default function ProductActions({product,compact=false}:{product:Product;compact?:boolean}){
 const router=useRouter(),dialog=useRef<HTMLDialogElement>(null),titleId=useId();
 const [quantity,setQuantity]=useState(Number(product.minimum_quantity)||1),[market,setMarket]=useState('India'),[message,setMessage]=useState('');
 const canBuy=product.sales_method==='buy'||product.sales_method==='both';
 const unavailable=!canBuy||!product.active||!product.available||product.stock<=0||product.stock<product.minimum_quantity||product.price==null;
 function add(buyNow=false){
  if(unavailable){setMessage('Online purchasing is not available for this product.');return;}
  const existing=readCart().find(item=>item.id===product.id)?.quantity??0;
  if(existing+quantity>product.stock){setMessage('Your cart quantity would exceed available stock. Please review your cart.');return;}
  if(!Number.isFinite(quantity)||quantity<product.minimum_quantity||quantity>product.stock){setMessage('Choose a quantity within the minimum order and available stock.');return;}
  try{addToCart(product.id,quantity);if(buyNow)router.push('/checkout');else setMessage('Added to your cart.');}catch{setMessage('Unable to save the cart in this browser.');}
 }
 return <div className="pd-actions">
  {canBuy&&<><div className="pd-quantity-row"><label>Quantity ({product.unit})<input type="number" value={quantity} min={product.minimum_quantity} max={product.stock} step="0.000001" onChange={e=>setQuantity(Number(e.target.value))}/></label><span>{unavailable?'Currently unavailable':`${product.stock} ${product.unit} available`}<small>India delivery only</small></span></div><div className="pd-buy-buttons"><button className="btn primary" disabled={unavailable} onClick={()=>add(true)}>Buy Now ↗</button><button className="btn outline" disabled={unavailable} onClick={()=>add()}>Add to Cart</button></div><Link className="pd-view-cart" href="/cart">View your cart →</Link></>}
  {!compact&&product.sales_method!=='buy'&&<><button className={`btn ${canBuy?'outline':'primary'} pd-quote-button`} onClick={()=>dialog.current?.showModal()}>Request Quotation <span aria-hidden="true">↗</span></button><p className="pd-action-note">For domestic & international enquiries · No account required</p><dialog ref={dialog} className="pd-quote-dialog" aria-labelledby={titleId}><div className="pd-dialog-top"><div><span className="pd-small-label">LET’S TALK DETAILS</span><h2 id={titleId}>Request a quotation</h2></div><button type="button" className="pd-close" aria-label="Close quotation form" onClick={()=>dialog.current?.close()}>×</button></div><p className="pd-dialog-product">{product.name}</p><label className="pd-market-label">Market<select value={market} onChange={e=>setMarket(e.target.value)}><option value="India">Domestic</option><option value="International">International</option></select></label><QuotationForm market={market} product={product.name}/></dialog></>}
  {message&&<p className="pd-action-message" role="status">{message}</p>}
 </div>;
}

