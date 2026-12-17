import {load} from 'cheerio';
import {readFile,writeFile} from 'node:fs/promises';
const rows=JSON.parse(await readFile('lib/equipment/official.json','utf8'));
async function add(sportId,categoryId,brand,model,sourceUrl,imageUrl,specifications){const r=await fetch(imageUrl,{signal:AbortSignal.timeout(20000)});await r.body?.cancel();if(!r.ok)throw Error(model+' image '+r.status);rows.push({id:sportId+'-'+brand.toLowerCase()+'-'+model.toLowerCase().replace(/[^a-z0-9]+/g,'-'),sportId,categoryId,brand,model,nameCN:model,nameEN:model,description:null,referencePrice:null,weight:null,specifications,variants:[],compatibilityTags:[],suitableLevels:[],suitableStyles:[],imageUrl,sourceUrl,dataSource:'Official Manufacturer',verificationStatus:'Verified',lastUpdated:new Date().toISOString().slice(0,10)});console.log('OK',model)}
for(const [model,folder,file,height,sizes] of [
 ['Stage 11 Standard','stage-11-standard','Stage11STD_Detail1.png','55 mm','129 / 139 / 144 / 149 / 159 / 169'],
 ['Stage 11 Hollow','stage-11-hollow','Stage11Hollow_Detail1.png','55 mm','139 / 144 / 149 / 159 / 169'],
 ['Stage 11 Forged Hollow','stage-11-forged-hollow','Stage11ForgedHollow_Detail1.png','53.5 mm','129 / 139 / 144 / 149 / 159 / 169']
])await add('skate','Truck桥','Independent',model,'https://independenttrucks.com/trucks','https://independenttrucks.com/images/truck-types/'+folder+'/'+file,{'Height':height,'Sizes':sizes});
const soccer='https://us.puma.com/us/en/sport/soccer';
const $=load(await (await fetch(soccer)).text());
const urls=[...new Set([
 'https://us.puma.com/us/en/pd/king-20-ultimate-mens-firm-artificial-ground-soccer-cleats/108457',
 'https://us.puma.com/us/en/pd/king-20-ultimate-mens-firm-artificial-ground-soccer-cleats/109345',
 'https://us.puma.com/us/en/pd/king-20-ultimate-ca-nyc-mens-soccer-cleats/108959',
 ...$('a[href]').map((_,e)=>$(e).attr('href')).get().filter(h=>/\/pd\//.test(h)&&/cleat|football|soccer/i.test(h)).map(h=>new URL(h,soccer).href)])];
for(const url of urls.slice(0,20)){
 if(rows.filter(p=>p.sportId==='football').length>=5)break;
 try{
 const page=load(await (await fetch(url)).text());let product;
 page('script[type="application/ld+json"]').each((_,e)=>{try{const p=JSON.parse(page(e).text());if(p['@type']==='Product')product=p}catch{}});
 if(!product)continue;
 const text=page('body').text();const spec={};
 page('li').each((_,e)=>{const t=page(e).text().replace(/\s+/g,' ').trim();if(/^(FG:|AG:|TT:|IT:|Style:|Upper:|Outsole:|Lining:|Sockliner:)/.test(t)){const [k,...v]=t.split(':');spec[k]=v.join(':').trim()}});
 if(!Object.keys(spec).length)continue;
 const images=Array.isArray(product.image)?product.image:[product.image];
 let image;
 for(const src of images.slice(0,3)){
  // PUMA currently exposes working gallery files as well as discontinued social previews.
  const r=await fetch(src,{signal:AbortSignal.timeout(10000)});await r.body?.cancel();if(r.ok){image=src;break}
 }
 if(!image){console.log('NO IMAGE',product.name);continue}
 await add('football','足球鞋','PUMA',product.name,url,image,spec);
 }catch(e){console.log('FOOTBALL',e.message)}
}
const unique=[...new Map(rows.map(p=>[p.id,p])).values()];await writeFile('lib/equipment/official.json',JSON.stringify(unique,null,2)+'\n');console.log('COUNT',unique.length);
