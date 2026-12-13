import {Suspense} from 'react';
import {requireAdministrator} from '../../lib/supabaseServer';
import {validateSiteContent,type SiteContent} from '../../lib/site-content';
import HomeWebsite from '../../components/HomeWebsite';
async function Preview(){const db=await requireAdministrator();const {data,error}=await db.rpc('admin_website_content');if(error||!data||validateSiteContent(data.content))return <main className="container section">Draft unavailable. Apply migration 010 and save a valid draft first.</main>;return <><div className="wc-preview-banner">ADMIN PREVIEW · Saved draft revision {data.revision} · This preview is not published. Product links and forms still use the existing website.</div><HomeWebsite content={data.content as SiteContent}/></>;}
export default function WebsitePreview(){return <Suspense fallback={<main className="container section">Checking administrator access…</main>}><Preview/></Suspense>;}
