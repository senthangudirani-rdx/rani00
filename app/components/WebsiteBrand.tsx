'use client';
import Image from 'next/image';
import Link from 'next/link';
import {useWebsiteContent} from './WebsiteContentProvider';
export default function WebsiteBrand(){const {texts}=useWebsiteContent();return <Link className="pd-brand" href="/" aria-label={`${texts.company} home`}>
 
 <Image unoptimized src={texts.logo||'/rani-logo.png'} alt={texts.company} width={76} height={58}/><span>{texts.brandLabel}<small>DOMESTIC & GLOBAL TRADE</small></span></Link>;}
