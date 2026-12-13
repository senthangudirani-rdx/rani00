'use client';
import Image from 'next/image';
import {useState} from 'react';

export default function ProductGallery({images,name}:{images:string[];name:string}){
 const [selected,setSelected]=useState(0),[failed,setFailed]=useState<string[]>([]);
 const url=images[selected];
 return <div className="pd-gallery"><div className="pd-photo"><span className="pd-photo-label">A CLOSER LOOK</span>
  {url&&!failed.includes(url)?
   <Image unoptimized className="pd-main-image" src={url} alt={`${name} — view ${selected+1}`} width={640} height={680} onError={()=>setFailed(old=>[...old,url])}/>
   :<div className="pd-photo-placeholder"><span aria-hidden="true">◇</span><p>Product photograph unavailable</p></div>}
  <div className="pd-photo-footer"><span>RANI product collection</span><span>{images.length?`${selected+1} / ${images.length}`:'No image'}</span></div>
 </div>{images.length>1&&<div className="pd-thumbnails" aria-label="Product photographs">{images.map((image,index)=><button type="button" key={image} aria-label={`Show product image ${index+1}`} aria-pressed={selected===index} onClick={()=>setSelected(index)}>
  <Image unoptimized src={image} alt="" width={72} height={80}/>
 </button>)}</div>}</div>;
}
