/* Pure portfolio data and URL helpers. Also used by the Node regression tests. */
(function(root,factory){
  const api=factory();
  if(typeof module==='object' && module.exports) module.exports=api;
  else (root.Portfolio=root.Portfolio||{}).model=api;
})(globalThis,function(){
  'use strict';
  const types={
    '01':['Featured','fa-solid fa-bullseye','featured'],
    '02':['Work Experience','fa-solid fa-id-badge','experience'],
    '03':['Courses & Certificates','fa-solid fa-university','courses'],
    '04':['x','fa-solid fa-certificate','category-04'],
    '05':['Feedback','fa-regular fa-comments','feedback'],
    '06':['Presentations & Workshops','fa-solid fa-chalkboard-user','presentations'],
    '07':['Case Studies','fa-solid fa-file-lines','case-studies'],
    '08':['Awards','fa-solid fa-trophy','awards'],
    '09':['Summary','fa-regular fa-rectangle-list','summary']
  };
  const iconMap={'data analytics':'fa-solid fa-chart-simple','dev-ops':'fa-solid fa-code-fork',cloud:'fa-solid fa-cloud',programming:'fa-solid fa-code',database:'fa-solid fa-database',security:'fa-solid fa-shield','data engineering':'fa-solid fa-table','qa engineering':'fa-solid fa-square-check','artificial intelligence':'fa-solid fa-brain',video:'fa-brands fa-youtube',comments:'fa-regular fa-comments',summary:'fa-solid fa-list-check'};
  const sponsors={
    'Booz Allen':['booz-allen-hamilton.svg','Booz Allen Hamilton'],
    'Palantir':['palantir.svg','Palantir'],
    'Salesforce':['salesforce.svg','Salesforce'],
    'Lockheed Martin Information Services':['lockheed-martin.svg','Lockheed Martin'],
    'Amazon Web Services (AWS)':['aws.svg','Amazon Web Services'],
    'Databricks':['databricks-long.svg','Databricks'],
    'IBM':['ibm.svg','IBM'],
    'Accenture':['accenture.svg','Accenture']
  };
  // Single path for the active logo asset set (all local files).
  const logoPath=file=>'img/logo/dark/'+file;
  const darkBadges=new Set(['14','16','27','28','31','32','33','34','35','38','49'].map(id=>id+'.png'));
  const cardImagePath=file=>darkBadges.has(String(file))?'img/cards/dark/'+String(file).replace(/\.png$/,'.svg'):'img/cards/'+file;
  const valid=v=>v!==undefined&&v!==null&&String(v).trim()!==''&&String(v)!=='N/A';
  const value=v=>valid(v)?String(v):'';
  const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const decode=s=>{try{return decodeURIComponent(s)}catch{return s}};
  const formatForUrl=s=>String(s||'').trim().replace(/\s+/g,'-');
  const formatForDisplay=s=>decode(String(s||'')).replace(/-+/g,' ');
  const tags=item=>[item.tag1,item.tag2,item.tag3,item.tag4,item.tag5].filter(valid).map(String);
  function route(hash){
    const h=String(hash||'').replace(/^#/,'');
    if(h.startsWith('item/')) {
      const [,id,back='']=h.split('/');
      return {mode:'detail',id:decode(id),back:decode(back)};
    }
    return {mode:'list',term:h==='/'?'':formatForDisplay(h)};
  }
  const detailHash=(id,back='')=>'#item/'+encodeURIComponent(String(id))+(back?'/'+encodeURIComponent(back):'');
  const isVisible=item=>valid(item.e_id)&&String(item.e_id)!=='999'&&String(item.hide||'').toLowerCase()!=='yes';
  function filtered(items,term,ids){
    const list=items.filter(isVisible);
    if(ids){const selected=new Set(String(ids).split(',').map(x=>x.trim()));return list.filter(x=>selected.has(String(x.e_id)));}
    const normalizeTag=t=>String(t).toLowerCase().replace(/-+/g,' ');
    const q=normalizeTag(term||'');
    return q?list.filter(x=>tags(x).some(t=>normalizeTag(t).includes(q))):list;
  }
  function sortItems(a,b){
    const av=valid(a.sort_order)?Number(a.sort_order):NaN,bv=valid(b.sort_order)?Number(b.sort_order):NaN;
    if(Number.isFinite(av)&&Number.isFinite(bv))return av-bv;
    if(Number.isFinite(av))return -1;if(Number.isFinite(bv))return 1;
    return value(a.e_title).localeCompare(value(b.e_title));
  }
  const typeInfo=type=>{
    const code=String(type||'').slice(0,2);
    const t=types[code]||[value(type)||'Uncategorized','fa-solid fa-folder','category-'+code.replace(/[^a-z0-9]/gi,'')];
    return {title:t[0],icon:t[1],anchor:t[2]};
  };
  function groups(items){
    const top=items.filter(x=>String(x.featured_top).toLowerCase()==='yes').sort(sortItems);
    const grouped=new Map();
    [...items].sort((a,b)=>Number(a.e_id)-Number(b.e_id)).forEach(x=>{
      const key=String(x.e_type||'Uncategorized').slice(0,2);
      if(!grouped.has(key))grouped.set(key,[]);
      grouped.get(key).push(x);
    });
    const out=top.length?[{...typeInfo('01'),items:top}]:[];
    [...grouped.keys()].sort().forEach(k=>out.push({...typeInfo(k),items:grouped.get(k).sort(sortItems),anchor:k==='01'&&top.length?'featured-category':typeInfo(k).anchor}));
    return out;
  }
  function icon(item){
    const raw=value(item.icon_item).trim();
    return /^fa[\w -]+$/.test(raw)?raw:iconMap[raw.toLowerCase()]||'fa-solid fa-file-lines';
  }
  function dateLabel(v){
    if(!valid(v))return '';
    const d=new Date(v);
    if(Number.isNaN(+d))return '';
    return d.getUTCFullYear()<2021?'4+ years ago':String(d.getUTCFullYear());
  }
  function neighbors(items,id){
    const visible=items.filter(isVisible);
    const i=visible.findIndex(x=>String(x.e_id).trim()===String(id).trim());
    if(i<0)return null;
    return {item:visible[i],previous:visible[(i-1+visible.length)%visible.length],next:visible[(i+1)%visible.length]};
  }
  // Article order follows the actual e_type category in the sidebar. Featured
  // is a duplicate shortcut group, not a separate classification.
  function categoryNeighbors(items,id,visibleRows=items){
    const item=items.filter(isVisible).find(row=>String(row.e_id).trim()===String(id).trim());
    if(!item)return null;
    const key=String(item.e_type||'').slice(0,2);
    const candidates=visibleRows.some(row=>String(row.e_id)===String(item.e_id))?visibleRows:items;
    const peers=candidates.filter(row=>isVisible(row)&&String(row.e_type||'').slice(0,2)===key).sort(sortItems);
    const i=peers.findIndex(row=>String(row.e_id)===String(item.e_id));
    return {item,previous:peers[i-1]||null,next:peers[i+1]||null};
  }
  function safeUrl(v){
    const s=value(v).trim();
    if(!s||/^(?:javascript|data|vbscript):/i.test(s)||/[\u0000-\u001f]/.test(s))return '';
    return s;
  }
  return {types,sponsors,logoPath,cardImagePath,valid,value,escape,decode,formatForUrl,formatForDisplay,tags,route,detailHash,isVisible,filtered,sortItems,typeInfo,groups,icon,dateLabel,neighbors,categoryNeighbors,safeUrl};
});
