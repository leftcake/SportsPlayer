import {load} from 'cheerio';
import {readFile,writeFile} from 'node:fs/promises';
const path='lib/equipment/official.json';
const records=JSON.parse(await readFile(path,'utf8'));
const failures=[];
const clean=s=>s.replace(/\s+/g,' ').trim();
async function add(url,sportId,categoryId,brand,manual={}){
 try{
 const r=await fetch(url,{signal:AbortSignal.timeout(25000)});if(!r.ok)throw Error('HTTP '+r.status);const $=load(await r.text());const model=brand==='Shimano'?new URL(url).pathname.split('pdp.P-')[1].replace('.html',''):clean($('h1').first().text());if(!model||/not found|humanity|access/i.test(model))throw Error('Invalid title');const specifications={...manual};
 $('table tr').each((_,e)=>{const cells=$(e).children('th,td');if(cells.length===2){const key=clean(cells.eq(0).text()),value=clean(cells.eq(1).text());if(key&&value&&key.length<70&&value.length<400)specifications[key]=value}});
 $('dl dt').each((_,e)=>{const key=clean($(e).text()),value=clean($(e).next('dd').text());if(key&&value)specifications[key]=value});
 if(brand==='Rollerblade')$('p.bold.text-uppercase').each((_,e)=>{const key=clean($(e).text()),value=clean($(e).next('p').text());if(value)specifications[key]=value});
 if(brand==='Burton')$('.prd-Accordion_TechSpechTitle').each((_,e)=>{const key=clean($(e).text()),value=clean($(e).parent().text()).slice(key.length).trim();if(value)specifications[key]=value});
 if(brand==='Brooks')$('.m-info-label__headline').each((_,e)=>{const key=clean($(e).text()),value=clean($(e).parent().parent().text()).slice(key.length).trim();if(value&&value.length<150)specifications[key]=value});
 if(brand==='PUMA')$('li').each((_,e)=>{const value=clean($(e).text());if(/^(Style:|Color:|FG:|AG:|TT:|Sockliner:|Outsole:|Upper:|Lining:)/.test(value)){const [key,...rest]=value.split(':');specifications[key]=rest.join(':').trim()}});
 if(brand==='Yonex')$('li').each((_,e)=>{const label=$(e).find('b,strong').first();const key=clean(label.text()),value=clean($(e).text()).slice(key.length).trim();if(key&&value&&key.length<50&&value.length<350)specifications[key]=value});
 if(brand==='Shimano')$('p,li').each((_,e)=>{const text=clean($(e).text());if(text.startsWith('・')&&text.length<170){specifications['Feature '+Object.keys(specifications).length]=text.slice(1)}});
 let image=$('meta[property="og:image"]').attr('content');
 if(brand==='Brooks')$('script[type="application/ld+json"]').each((_,e)=>{try{const o=JSON.parse($(e).text());if(o['@type']==='Product'&&Array.isArray(o.image))image=o.image[0]}catch{}});
 if(!image)throw Error('Missing image');image=new URL(image,url).href.replace(/^http:/,'https:');
 const ir=await fetch(image,{signal:AbortSignal.timeout(15000)});await ir.body?.cancel();if(!ir.ok)throw Error('Image HTTP '+ir.status);
 if(!Object.keys(specifications).length)throw Error('Missing specs');
 const id=sportId+'-'+brand.toLowerCase()+'-'+new URL(url).pathname.split('/').filter(Boolean).at(-1).replace(/\.html$/,'');
 records.push({id,sportId,categoryId,brand,model,nameCN:model,nameEN:model,description:null,referencePrice:null,weight:null,specifications,variants:[],compatibilityTags:[],suitableLevels:[],suitableStyles:[],imageUrl:image,sourceUrl:url,dataSource:'Official Manufacturer',verificationStatus:'Verified',lastUpdated:new Date().toISOString().slice(0,10)});console.log('OK',sportId,model,Object.keys(specifications).length);
 }catch(e){console.log('FAIL',url,e.message);failures.push({url,error:e.message})}
}
for(const h of ['zetrablade-2','macroblade-80','macroblade-84','macroblade-90','lightning','twister-xt'])await add('https://www.rollerblade.com/usa/en/men/'+(h==='lightning'||h==='twister-xt'?'lifestyle/freeskate/':'lifestyle/fitness/')+h,'inline','轮滑鞋','Rollerblade');
for(const [name,id] of [['ghost-16','110418'],['glycerin-22','110445'],['adrenaline-gts-24','110437'],['ghost-max-2','110431']])await add('https://www.brooksrunning.com/en_gb/mens/road-running-shoes/'+name+'/'+id+'.html','run','跑鞋','Brooks');
for(const h of ['mens-burton-custom-camber-snowboard-106881','mens-burton-process-camber-snowboard-106921','mens-burton-custom-x-camber-snowboard-106891','mens-burton-instigator-flat-top-snowboard-106951'])await add('https://www.burton.com/en-us/products/'+h,'snow','单板','Burton');
for(const [h,spec] of [['future-8-ultimate-mens-firm-ground-soccer-cleats/108138',{}],['ultra-5-ultimate-mens-firm-ground-soccer-cleats/107683',{}],['king-ultimate-fg-ag-mens-soccer-cleats/107563',{}],['king-ultimate-fg-ag-unisex/108821',{}]])await add('https://us.puma.com/us/en/pd/'+h,'football','足球鞋','PUMA',spec);
for(const id of ['FC-R7100','RD-R7100','CS-R7101-12','CN-M7100','PD-R7000','BR-R7170','FD-R7100','BB-RS501'])await add('https://bike.shimano.com/en-UK/products/components/pdp.P-'+id+'.html','bike',({'FC-R7100':'牙盘','RD-R7100':'后拨','CS-R7101-12':'飞轮','CN-M7100':'链条','PD-R7000':'脚踏','BR-R7170':'刹车','FD-R7100':'前拨','BB-RS501':'中轴'})[id],'Shimano');
// Discover current official handles instead of assuming discontinued URL slugs.
for(const [collection,sportId,category] of [['badminton-racquets','badminton','拍框'],['grips','badminton','手胶'],['tennis-racquets','tennis','拍框']]){
 try{const r=await fetch('https://www.yonex.com/collections/'+collection+'/products.json?limit=100');const json=await r.json();for(const p of (json.products||[]).filter(p=>!/junior|kids|bundle/i.test(p.title)).slice(0,14)){const url='https://www.yonex.com/products/'+p.handle;if(!records.some(x=>x.sportId===sportId&&x.sourceUrl===url))await add(url,sportId,category,'Yonex')}}catch(e){console.log('DISCOVERY',e.message)}
}
const unique=[...new Map(records.map(p=>[p.id,p])).values()];
await writeFile(path,JSON.stringify(unique,null,2)+'\n');
await writeFile('lib/equipment/extension-report.json',JSON.stringify({count:unique.length,bySport:Object.fromEntries([...new Set(unique.map(p=>p.sportId))].map(id=>[id,unique.filter(p=>p.sportId===id).length])),failures},null,2)+'\n');
