import {load} from 'cheerio';
import {readFile,writeFile} from 'node:fs/promises';
const rows=JSON.parse(await readFile('lib/equipment/official.json','utf8'));
const clean=s=>s.replace(/\s+/g,' ').trim();
async function publish({sportId,categoryId,brand,model,sourceUrl,imageUrl,specifications}){
 const response=await fetch(imageUrl,{signal:AbortSignal.timeout(20000)});await response.body?.cancel();if(!response.ok)throw Error('Image '+response.status+' '+model);
 const id=sportId+'-'+brand.toLowerCase()+'-'+model.toLowerCase().replace(/[^a-z0-9]+/g,'-');
 rows.push({id,sportId,categoryId,brand,model,nameCN:model,nameEN:model,description:null,referencePrice:null,weight:null,specifications,variants:[],compatibilityTags:[],suitableLevels:[],suitableStyles:[],imageUrl,sourceUrl,dataSource:'Official Manufacturer',verificationStatus:'Verified',lastUpdated:new Date().toISOString().slice(0,10)});console.log('OK',model);
}
// Official manufacturer-owned NHS store; descriptions supply actual component specs.
const collections=[['independent-stage-11-standard-skateboard-trucks','Truck桥'],['independent-trucks-stage-11','Truck桥'],['santa-cruz-skateboard-decks','Deck板面'],['oj-skateboard-wheels','轮子'],['mob-grip-skateboard-grip-tape','砂纸']];
for(const [collection,categoryId] of collections){try{
 const list=await (await fetch('https://nhsskatedirect.com/collections/'+collection+'/products.json?limit=15')).json();
 for(const p of (list.products||[]).filter(p=>/truck|deck|wheel|grip/i.test(p.product_type+' '+p.title)).slice(0,4)){
  const $=load(p.body_html||'');const text=clean($.text());const specs={};
  const size=text.match(/\b\d+(?:\.\d+)?\s*(?:mm|inches|inch|in\b|A\b|durometer)/gi);if(size)specs['Published measurements']=[...new Set(size)].join(' / ');
  $('li').each((i,e)=>{const s=clean($(e).text());if(s&&s.length<160)specs['Specification '+(i+1)]=s});
  if(!Object.keys(specs).length)continue;
  const image=p.images?.[0]?.src;if(!image)continue;
  await publish({sportId:'skate',categoryId,brand:p.vendor,model:p.title,sourceUrl:'https://nhsskatedirect.com/products/'+p.handle,imageUrl:image,specifications:specs});
 }
}catch(e){console.log('SKATE',collection,e.message)}}
// The official comparison page gives separate head size and loft choices for each driver.
for(const [model,file,loft,shape] of [
 ['Qi35 LS Driver','LS','RH 8° / RH-LH 9°, 10.5°','Traditional'],
 ['Qi35 Driver','Core','RH 12° / RH-LH 9°, 10.5°','Max'],
 ['Qi35 Max Driver','Max','RH-LH 9°, 10.5°, 12°','Max'],
 ['Qi35 Max Lite Driver','MaxLite','RH-LH 10.5°, 12°','Max']
]){try{await publish({sportId:'golf',categoryId:'一号木',brand:'TaylorMade',model,sourceUrl:'https://www.taylormadegolf.com/family?f=qi35',imageUrl:'https://www.taylormadegolf.com/on/demandware.static/-/Sites-TMaG-Library/en_US/v1797138564948/TaylorMade/plp/2025/qi35/Qi35LP_Table_Driver_'+file+'.png',specifications:{'Head volume':'460 cc','Loft / hand':loft,'Head shape':shape}})}catch(e){console.log('GOLF',e.message)}}
const unique=[...new Map(rows.map(p=>[p.id,p])).values()];
await writeFile('lib/equipment/official.json',JSON.stringify(unique,null,2)+'\n');
console.log('TOTAL',unique.length,Object.fromEntries([...new Set(unique.map(p=>p.sportId))].map(s=>[s,unique.filter(p=>p.sportId===s).length])));
