const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const m=require('../js/model.js');
const win={};vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../data/portfolio-local.js'),'utf8'),{window:win});
const rows=JSON.parse(JSON.stringify(win.PORTFOLIO_SNAPSHOT.records));
const content=win.PORTFOLIO_SNAPSHOT.contents;
test('all workbook items and original categories',()=>{
  const visible=m.filtered(rows,'','');
  const expected=rows.filter(r=>r.e_id&&r.e_id!=='N/A'&&r.e_id!=='999'&&String(r.hide||'').toLowerCase()!=='yes');
  assert.deepEqual(visible,expected);
  const groups=m.groups(visible);
  const featured=expected.filter(r=>String(r.featured_top).toLowerCase()==='yes');
  assert.deepEqual(groups.filter(g=>g.anchor!=='featured'||!featured.length).flatMap(g=>g.items.map(r=>r.e_id)).sort(),expected.map(r=>r.e_id).sort());
  if(featured.length)assert.equal(groups[0].items.length,featured.length);
});
test('all tagged entries preserve case-insensitive partial tag matching',()=>{
  const actual=m.filtered(rows,'SaLeSfOrCe','');
  const expected=rows.filter(r=>[r.tag1,r.tag2,r.tag3,r.tag4,r.tag5].some(t=>String(t).toLowerCase().includes('salesforce')));
  assert.deepEqual(actual.map(r=>r.e_id),expected.map(r=>r.e_id));
  assert.ok(actual.length>0);
});
test('ID filter wins over tag; hidden and sentinel items excluded',()=>{
  assert.deepEqual(m.filtered(rows,'nonexistent','47,46,34').map(r=>r.e_id),['34','46']);
  assert.equal(m.filtered([...rows,{e_id:'999'},{e_id:'9999',hide:'yes'}],'','').length,m.filtered(rows,'','').length);
});
test('route and escaped back hash work',()=>{
  assert.deepEqual(m.route('#data-engineering'),{mode:'list',term:'data engineering'});
  assert.deepEqual(m.route(m.detailHash('53','artificial-intelligence')),{mode:'detail',id:'53',back:'artificial-intelligence'});
  assert.deepEqual(m.route('#item/69/'),{mode:'detail',id:'69',back:''});
  assert.equal(m.route('#/').term,'');
  assert.equal(m.route('#bad%ZZ').term,'bad%ZZ');
});
test('detail arrows wrap in original workbook order and hidden items excluded',()=>{
  let x=m.neighbors(rows,rows[0].e_id);
  assert.equal(x.previous.e_id,rows.at(-1).e_id);
  assert.equal(x.next.e_id,rows[1].e_id);
  assert.equal(m.neighbors(rows,'not-found'),null);
});
test('all single/nested HTML includes and image placeholders resolve to local files',()=>{
  for(const item of rows){if(item.e_desc==='[inc]')assert.ok(content[item.e_id],item.e_id)}
  for(const [id,html] of Object.entries(content)){
    for(const [,child] of html.matchAll(/\[(\d+)\.html\]/g))assert.ok(content[child],id+' -> '+child);
    for(const [,image] of html.matchAll(/\[image(?:-([^\]]+))?\]/g))assert.ok(fs.existsSync(path.join(__dirname,'../img/cards',image||id+'.png')),id);
  }
});
test('escaping and URL validation',()=>{
  assert.equal(m.escape('<"&'), '&lt;&quot;&amp;');
  assert.equal(m.safeUrl('javascript:alert(1)'),'');
  assert.equal(m.safeUrl('https://example.com'),'https://example.com');
});
test('documentation neighbors stay within exact sidebar classification/order, no wrap',()=>{
  const visible=m.filtered(rows,'','');
  const categories=m.groups(visible.map(r=>({...r,featured_top:'N/A'})));
  for(const g of categories){
    g.items.forEach((item,i)=>{
      const n=m.categoryNeighbors(rows,item.e_id);
      assert.equal(n.item.e_id,item.e_id);
      assert.equal(n.previous?.e_id,g.items[i-1]?.e_id);
      assert.equal(n.next?.e_id,g.items[i+1]?.e_id);
    });
  }
  const one=m.categoryNeighbors(rows,'34',rows.filter(r=>r.e_id==='34'));
  assert.equal(one.previous,null);assert.equal(one.next,null);
});
test('all eleven dark badge paths exist and unaffected original art remains unchanged',()=>{
  for(const id of [14,16,27,28,31,32,33,34,35,38,49]){
    assert.ok(fs.existsSync(path.join(__dirname,'..',m.cardImagePath(id+'.png'))));
    assert.equal(m.cardImagePath(id+'.png'),'img/cards/dark/'+id+'.svg');
  }
  assert.equal(m.cardImagePath('46.png'),'img/cards/46.png');
});
