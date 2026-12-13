'use client';
import {createContext,useContext,useEffect,useState,type ReactNode} from 'react';
import {supabase} from '../lib/supabaseClient';
import {defaultSiteContent,validateSiteContent,type SiteContent} from '../lib/site-content';
const ContentContext=createContext<SiteContent>(defaultSiteContent);
export function WebsiteContentProvider({children}:{children:ReactNode}){
 const [content,setContent]=useState(defaultSiteContent);
 useEffect(()=>{let active=true;void supabase.from('website_published').select('content').eq('id',1).maybeSingle().then(({data,error})=>{
  if(active&&!error&&data&&!validateSiteContent(data.content))setContent(data.content as SiteContent);
 });return()=>{active=false;};},[]);
 return <ContentContext.Provider value={content}>{children}</ContentContext.Provider>;
}
export const useWebsiteContent=()=>useContext(ContentContext);
