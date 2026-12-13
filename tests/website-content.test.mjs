import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {PGlite} from '@electric-sql/pglite';

test('website drafts are private, published changes are atomic and stale edits cannot overwrite them',async()=>{
 const db=new PGlite();
 const migration=await readFile(new URL('../supabase/migrations/202612100010_website_content.sql',import.meta.url),'utf8');
 const original=JSON.parse(await readFile(new URL('../app/lib/site-content-defaults.json',import.meta.url),'utf8'));
 try{
  await db.exec(`create role anon; create role authenticated; create function public.is_rani_admin() returns boolean language sql stable as $$select coalesce(current_setting('test.admin',true),'')='yes'$$;`);
  await db.exec(migration);await db.exec(migration);
  await db.exec('set role anon');
  assert.equal((await db.query('select content from public.website_published')).rows[0].content.sourcing.length,17);
  await assert.rejects(db.query('select * from public.website_draft'),/permission denied/);
  await assert.rejects(db.query('select public.admin_website_content()'),/permission denied/);
  await assert.rejects(db.query("update public.website_published set revision=99"),/permission denied/);
  await db.exec('reset role; set role authenticated');
  await assert.rejects(db.query('select public.admin_website_content()'),/Administrator required/);
  await assert.rejects(db.query('select public.admin_save_website_content($1,0)',[original]),/Administrator required/);
  await assert.rejects(db.query('select public.admin_publish_website_content(0)'),/Administrator required/);
  await db.exec("select set_config('test.admin','yes',false)");
  const draft=structuredClone(original);draft.texts.heroTitle='Private draft';draft.sourcing[0].visible=false;
  draft.sourcing.push({...draft.sourcing[1],id:'new-source',name:'New sourcing item'});
  draft.categories.reverse();draft.services[0].description='Updated service';draft.sections.about=false;
  const save=(value,revision)=>db.query('select public.admin_save_website_content($1::jsonb,$2) as result',[JSON.stringify(value),revision]);
  assert.equal((await save(draft,0)).rows[0].result.revision,1);
  assert.equal((await db.query('select content from public.website_published')).rows[0].content.texts.heroTitle,original.texts.heroTitle);
  await assert.rejects(save(original,0),/another tab/);
  await assert.rejects(db.query('select public.admin_publish_website_content(0)'),/another tab/);
  for(const value of [null,{...draft,categories:null},{...draft,texts:{...draft.texts,heroImage:'javascript:alert(1)'}},{...draft,sourcing:[draft.sourcing[0],draft.sourcing[0]]},{...draft,sections:{...draft.sections,hero:'yes'}}])await assert.rejects(save(value,1));
  await db.query('select public.admin_publish_website_content(1)');
  await db.exec('reset role; set role anon');
  const published=(await db.query('select content,revision from public.website_published')).rows[0];
  assert.equal(published.revision,1);assert.equal(published.content.texts.heroTitle,'Private draft');
  assert.equal(published.content.sourcing.some(item=>item.id===draft.sourcing[0].id),false);
  assert.equal(published.content.sourcing.at(-1).name,'New sourcing item');
  assert.equal(published.content.categories[0].id,draft.categories[0].id);
  assert.equal(published.content.sections.about,false);
  await db.exec('reset role');await db.exec(migration);
  assert.equal((await db.query('select revision from public.website_draft')).rows[0].revision,1);
  assert.equal((await db.query('select content from public.website_published')).rows[0].content.texts.heroTitle,'Private draft');
 }finally{await db.close();}
});
