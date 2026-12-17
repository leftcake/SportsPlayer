import {load} from 'cheerio';
import {mkdir,writeFile} from 'node:fs/promises';

const clean=s=>s.replace(/\s+/g,' ').trim();
const records=[];const failures=[];
async function request(url){const r=await fetch(url,{signal:AbortSignal.timeout(25000)});if(!r.ok)throw Error('HTTP '+r.status);return load(await r.text());}
async function collect(url,sportId,categoryId,brand){
 try{
  const $=await request(url),model=clean($('h1').first().text());
  if(!model||/access denied|not found|humanity/i.test(model))throw Error('Invalid product page');
  const specs={};
  $('table tr').each((_,e)=>{const cells=$(e).children('th,td');if(cells.length===2){const key=clean(cells.eq(0).text()),value=clean(cells.eq(1).text());if(key&&value&&key.length<70&&value.length<400)specs[key]=value}});
  if(brand==='Yonex'){
   $('li').each((_,e)=>{const label=$(e).find('strong,b').first();if(!label.length)return;const key=clean(label.text()).replace(/:$/,'');const val=clean($(e).text()).slice(clean(label.text()).length).trim();if(key&&val&&key.length<50&&val.length<350)specs[key]=val;});
  }
  let image=$('meta[property="og:image"]').attr('content');
  if(!image)image=$('[itemprop="image"]').attr('src');
  if(!image)image=$('img').filter((_,e)=>/product|catalog/i.test($(e).attr('src')||'')&&!/logo|menu|banner|placeholder/i.test($(e).attr('src')||'')).first().attr('src');
  if(!image)throw Error('Missing product image');image=new URL(image,url).href.replace(/^http:/,'https:');
  if(!Object.keys(specs).length)throw Error('Missing parsed specifications');
  const imageResponse=await fetch(image,{method:'HEAD',signal:AbortSignal.timeout(15000)});
  if(!imageResponse.ok||!(imageResponse.headers.get('content-type')||'').startsWith('image/'))throw Error('Image unavailable '+imageResponse.status);
  const id=sportId+'-'+brand.toLowerCase()+'-'+new URL(url).pathname.split('/').filter(Boolean).at(-1).replace(/\.html$/,'');
  records.push({id,sportId,categoryId,brand,model,nameCN:model,nameEN:model,description:null,referencePrice:null,weight:null,specifications:specs,variants:[],compatibilityTags:[],suitableLevels:[],suitableStyles:[],imageUrl:image,sourceUrl:url,dataSource:'Official Manufacturer',verificationStatus:'Verified',lastUpdated:new Date().toISOString().slice(0,10)});
  console.log('OK',sportId,model,Object.keys(specs).length);
 }catch(e){failures.push({url,sportId,error:e.message});console.log('FAIL',url,e.message)}
}
// Manufacturer catalogues provide canonical product links. Only successful pages
// with specification rows and a responding product image are admitted.
for(const [category,path] of [['底板','blade'],['胶皮','rubber']]){
 const base='https://www.butterfly-global.com/en/products/'+path+'/';
 const $=await request(base);const links=[...new Set($('a[href]').map((_,e)=>$(e).attr('href')).get().filter(h=>/detail\/\d+\.html/.test(h)).map(h=>new URL(h,base).href))];
 for(const url of links)await collect(url,'tt',category,'Butterfly');
}
const yonex=[
 ['badminton','拍框',['astrox-100zz','astrox-88d-pro','astrox-88s-pro','astrox-77-pro','astrox-99-pro','astrox-99-tour','astrox-100-tour','arcsaber-11-pro','arcsaber-7-pro','nanoflare-1000z','nanoflare-800-pro','nanoflare-700-pro']],
 ['badminton','球线',['bg65-set','bg80-set','bg80-power-set','bg66-ultimax-set','exbolt-63-set','exbolt-65-set','exbolt-68-set','aerobite-set','nanogy-95-set']],
 ['badminton','手胶',['super-grap-3-wraps','dry-super-grap-3-wraps','towel-grip','wave-grap','ultra-thin-grap']],
 ['tennis','拍框',['ezone-100','ezone-98','ezone-100l','vcore-100','vcore-98','vcore-95','percept-100','percept-97','percept-100d','percept-97h']],
 ['tennis','球线',['polytour-pro-125-set','polytour-rev-125-set','polytour-fire-125-set','polytour-spin-125-set','polytour-strike-125-set','polytour-air-125-set','rexis-comfort-130-set','rexis-speed-130-set']],
 ['tennis','配件',['super-grap-3-wraps','dry-super-grap-3-wraps','wave-grap','ultra-thin-grap','vibration-stopper-5']]
];
for(const [sport,cat,handles] of yonex)for(const h of handles)await collect('https://www.yonex.com/products/'+h,sport,cat,'Yonex');
await mkdir('lib/equipment',{recursive:true});
await writeFile('lib/equipment/official.json',JSON.stringify(records,null,2)+'\n');
await writeFile('lib/equipment/collection-report.json',JSON.stringify({collectedAt:new Date().toISOString(),count:records.length,bySport:Object.fromEntries([...new Set(records.map(p=>p.sportId))].map(id=>[id,records.filter(p=>p.sportId===id).length])),failures},null,2)+'\n');
