/* Workbook first on HTTP(S); the generated snapshot makes file:// fully usable. */
(function(P){
  'use strict';
  const snapshot=()=>window.PORTFOLIO_SNAPSHOT||{records:[],contents:{}};
  const local=()=>location.protocol==='file:';
  const cache=new Map();
  async function loadRecords(){
    if(local())return {records:snapshot().records,source:'snapshot'};
    const params=new URLSearchParams(location.search);
    const url='data/040625-skills.xlsx?v='+encodeURIComponent(params.get('sv')||'2');
    try{
      if(!window.XLSX)throw new Error('Workbook reader unavailable');
      const response=await fetch(url,{cache:params.has('nocache')?'no-store':'no-cache'});
      if(!response.ok)throw new Error('Workbook HTTP '+response.status);
      const book=XLSX.read(await response.arrayBuffer(),{type:'array',cellDates:true,dateNF:'yyyy-mm-dd'});
      const records=XLSX.utils.sheet_to_json(book.Sheets[book.SheetNames[0]],{raw:false,defval:'N/A'});
      return {records,source:'workbook'};
    } catch(error){
      console.warn('Workbook unavailable; using bundled snapshot.',error);
      if(!snapshot().records.length)throw error;
      return {records:snapshot().records,source:'snapshot-fallback'};
    }
  }
  async function loadContent(id){
    id=String(id);
    if(!/^\d+$/.test(id))return null;
    if(cache.has(id))return cache.get(id);
    const promise=(async()=>{
      if(!local()){
        try{
          const response=await fetch('content/items/'+id+'.html',{cache:'no-cache'});
          if(response.ok)return await response.text();
        }catch(error){console.warn('Using local content snapshot for item '+id,error)}
      }
      return snapshot().contents[id]??null;
    })();
    cache.set(id,promise);
    return promise;
  }
  P.data={loadRecords,loadContent};
})(window.Portfolio);
