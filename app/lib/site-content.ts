import defaults from './site-content-defaults.json';

export type SiteContent = typeof defaults;
export type Collection = 'sourcing' | 'categories' | 'services' | 'steps';
export type TextKey = keyof SiteContent['texts'];
export const defaultSiteContent: SiteContent = defaults;
export const contentGroups: {name:string; fields:TextKey[]}[] = [
  {name:'Brand & top bar', fields:['brandName','brandLabel','logo','topbar','topbarNote']},
  {name:'Homepage banner', fields:['heroEyebrow','heroTitle','heroDescription','heroFeatures','heroImage']},
  {name:'Market & product headings', fields:['marketTitle','marketDescription','categoriesEyebrow','categoriesTitle','categoriesDescription','productsEyebrow','productsTitle','productsDescription','sourcingTitle','sourcingDescription','sourcingNote']},
  {name:'About us', fields:['aboutEyebrow','aboutTitle','aboutParagraph1','aboutParagraph2','aboutImage','aboutImageTitle','aboutImageCaption','aboutFeatures']},
  {name:'Services & trading steps', fields:['servicesEyebrow','servicesTitle','servicesDescription','processEyebrow','processTitle','servicesPageTitle','servicesPageDescription']},
  {name:'Call to action', fields:['ctaEyebrow','ctaTitle','ctaDescription']},
  {name:'Contact details', fields:['contactEyebrow','contactTitle','contactDescription','company','address','email','whatsapp','contactPageTitle','contactPageDescription']},
  {name:'Footer', fields:['footerDescription','footerLocation','footerNote','copyright','footerTagline']},
];
export const collectionFields = {
  sourcing:['name','category','image','pack','india','export','origin','details'],
  categories:['name','filter','image','description'],
  services:['number','title','description','action'],
  steps:['number','title','description'],
} as const;
export const collectionLabels = {sourcing:'Sourcing range',categories:'Product categories',services:'Services',steps:'Trading steps'};
export function fieldLabel(key:string) {
  const labels:Record<string,string>={pack:'Packaging',india:'Domestic sample MOQ',export:'Export sample MOQ',filter:'Sourcing filter name',action:'Action (quote or status)',image:'Image URL',origin:'Country of origin',details:'Quality & specifications',aboutFeatures:'About features (one per line)'};
  return labels[key] ?? key.replace(/([A-Z])/g,' $1').replace(/^./,c=>c.toUpperCase());
}
export function validImageUrl(value:string) {
  if (!value) return true;
  if (/^\/(?!\/)[^\s\\]*$/.test(value)) return true;
  try {const url=new URL(value);return url.protocol==='https:'&&!url.username&&!url.password;}catch{return false;}
}
export function validateSiteContent(value:unknown): string | null {
  if (!value || typeof value!=='object') return 'Invalid website content.';
  const content=value as SiteContent;
  if(content.version!==1 || !content.texts || !content.sections) return 'Unsupported content format.';
  for(const key of Object.keys(defaults.texts) as TextKey[]){
    const text=content.texts[key];
    if(typeof text!=='string'||text.length>5000) return `${fieldLabel(key)} must be text under 5,000 characters.`;
    if((key==='logo'||key.endsWith('Image'))&&!validImageUrl(text)) return `${fieldLabel(key)} needs a local path or HTTPS URL.`;
  }
  if(content.texts.email&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(content.texts.email)) return 'Enter a valid contact email.';
  if(content.texts.whatsapp&&!/^\+?[0-9 ()-]{6,30}$/.test(content.texts.whatsapp)) return 'Enter a valid WhatsApp number.';
  for(const key of Object.keys(defaults.sections) as (keyof SiteContent['sections'])[]) if(typeof content.sections[key]!=='boolean')return 'Invalid section visibility.';
  for(const key of Object.keys(collectionFields) as Collection[]){
    if(!Array.isArray(content[key])||content[key].length>200)return `${collectionLabels[key]} supports up to 200 items.`;
    const ids=new Set<string>();
    for(const row of content[key]){
      if(typeof row.id!=='string'||!row.id||row.id.length>100||ids.has(row.id)||typeof row.visible!=='boolean')return 'Invalid or duplicate item identifier.';
      ids.add(row.id);
      const data=row as unknown as Record<string,unknown>;
      for(const field of collectionFields[key]) if(typeof data[field]!=='string'||(data[field] as string).length>5000)return `Invalid ${fieldLabel(field)}.`;
      if('name' in data && !(data.name as string).trim() || 'title' in data && !(data.title as string).trim()) return 'Every item needs a name or title.';
      if('image' in data&&!validImageUrl(data.image as string))return 'Item images need a local path or HTTPS URL.';
      if(key==='categories'&&!(data.filter as string).trim())return 'Every category needs a sourcing filter name.';
      if(key==='services'&&!['quote','status'].includes(data.action as string))return 'Service action must be quote or status.';
    }
  }
  return null;
}
