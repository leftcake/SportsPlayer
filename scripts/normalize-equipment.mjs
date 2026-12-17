import {readFile,writeFile} from 'node:fs/promises';
const rows=JSON.parse(await readFile('lib/equipment/official.json','utf8'));
for(const [model,code,image,ground] of [
 ['Predator League Fold-Over Tongue Artificial Ground','JR7902','ab64225728fe48d2a0ee2b787d99bb16_9366/Predator_League_Fold-Over_Tongue_Artificial_Ground_Soccer_Cleats_Red_JR7902_22_model.jpg','AG / Artificial grass'],
 ['Predator League Fold-Over Tongue Firm/Multi-Ground','JI1114','ad2f0f4e4c794309b8ac628a3acd2e7e_9366/Predator_League_Fold-Over_Tongue_Firm-Multi-Ground_Cleats_White_JI1114_22_model.jpg','FG/MG / Firm ground and artificial grass']
]){
 const imageUrl='https://assets.adidas.com/images/w_500,f_auto,q_auto/'+image;
 const response=await fetch(imageUrl,{signal:AbortSignal.timeout(20000)});await response.body?.cancel();if(!response.ok)throw Error(code+' image '+response.status);
 rows.push({id:'football-adidas-'+code.toLowerCase(),sportId:'football',categoryId:'足球鞋',brand:'adidas',model,nameCN:model,nameEN:model,description:null,referencePrice:null,weight:null,specifications:{'Product code':code,'Surface':ground,'Tongue':'Fold-over','Fit':'True to size'},variants:[],compatibilityTags:[],suitableLevels:[],suitableStyles:[],imageUrl,sourceUrl:'https://www.adidas.com/us/predator-league-fold-over-tongue-'+(code==='JR7902'?'artificial-ground-soccer-cleats/':'firm-multi-ground-cleats/')+code+'.html',dataSource:'Official Manufacturer',verificationStatus:'Verified',lastUpdated:new Date().toISOString().slice(0,10)});
}
for(const p of rows){
 if(p.sportId==='tt')p.categoryId=p.specifications.Structure?'底板':'胶皮';
 const weight=String(p.specifications.Weight||'').match(/^(\d+(?:\.\d+)?)\s*g\b/i);p.weight=weight?Number(weight[1]):null;
 // Shipping weight and frame weight are deliberately different fields.
 if(p.specifications['Weight & Grip'])p.variants=String(p.specifications['Weight & Grip']).split(',').map(s=>({id:s.trim(),specifications:{'Weight & Grip':s.trim()}}));
 p.specifications={...p.specifications,'参考价格 CNY':null,'实测重量 g':null};
}
// The same real grip can be selected in both racquet sports.
for(const p of rows.filter(x=>x.sportId==='badminton'&&x.categoryId==='手胶').slice(0,8)){
 if(!rows.some(x=>x.sportId==='tennis'&&x.sourceUrl===p.sourceUrl))rows.push({...p,id:p.id.replace('badminton-','tennis-'),sportId:'tennis',categoryId:'配件'});
}
const unique=[...new Map(rows.map(p=>[p.id,p])).values()].sort((a,b)=>a.sportId.localeCompare(b.sportId)||a.categoryId.localeCompare(b.categoryId)||a.model.localeCompare(b.model));
await writeFile('lib/equipment/official.json',JSON.stringify(unique,null,2)+'\n');
const report={checkedAt:new Date().toISOString(),total:unique.length,sports:Object.fromEntries(['tt','badminton','tennis','bike','skate','inline','golf','run','football','snow'].map(s=>[s,{count:unique.filter(p=>p.sportId===s).length,categories:Object.fromEntries([...new Set(unique.filter(p=>p.sportId===s).map(p=>p.categoryId))].map(c=>[c,unique.filter(p=>p.sportId===s&&p.categoryId===c).length]))}])),missing:{prices:unique.filter(p=>p.referencePrice===null).length,weights:unique.filter(p=>p.weight===null).length},sourcePolicy:'Official product pages or manufacturer-owned catalogues; image responses validated during collection. Unknown values are null.'};
await writeFile('lib/equipment/coverage.json',JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2));
