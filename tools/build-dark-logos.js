/* Build standalone dark-theme SVG assets from the existing, unchanged PNG artwork.
 * SVG image filters are deliberately used instead of redrawing brand marks.
 * Run: node tools/build-dark-logos.js (no package dependencies).
 */
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '../img/logo');
const light = path.join(root,'light');
const dark = path.join(root,'dark');
fs.mkdirSync(dark, {recursive:true});
const pale = '#f7fbff';
// Alpha mask calculated from the source color; clipped to the source alpha.
// Filter operates in sRGB so the original RGB channel values are predictable.
function mask(values, name) {
  return `<feColorMatrix in="SourceGraphic" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  ${values}" result="${name}raw"/>
<feComposite in="${name}raw" in2="SourceAlpha" operator="in" result="${name}"/>`;
}
function paint(color, alpha, name) {
  return `<feFlood flood-color="${color}" result="${name}color"/><feComposite in="${name}color" in2="${alpha}" operator="in" result="${name}"/>`;
}
function onAlpha(color=pale) {return paint(color,'SourceAlpha','mark');}
function onWhite(color=pale) {
  return mask('-.2126 -.7152 -.0722 0 1','ink')+
    '<feComponentTransfer in="ink" result="clean"><feFuncA type="linear" slope="1.045" intercept="-.045"/></feComponentTransfer>'+
    paint(color,'clean','mark');
}
function twoTone({base=onAlpha(), values, color}) {
  return base+mask(values,'accent')+paint(color,'accent','brand')+
    '<feMerge><feMergeNode in="mark"/><feMergeNode in="brand"/></feMerge>';
}
function svg({src,name,filter,box,clip}) {
  const b=fs.readFileSync(path.join(light,src));
  const w=b.readUInt32BE(16), h=b.readUInt32BE(20);
  const view=box||[0,0,w,h];
  // Inline PNG keeps the SVG independent of network/file URL resolution.
  const defs=(filter?`<filter id="tone" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">${filter}</filter>`:'')+
    (clip?`<clipPath id="silhouette">${clip}</clipPath>`:'');
  const xml=`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${view[2]}" height="${view[3]}" viewBox="${view.join(' ')}" role="img"><title>${name}</title>${defs?`<defs>${defs}</defs>`:''}<image width="${w}" height="${h}" ${filter?'filter="url(#tone)"':''} ${clip?'clip-path="url(#silhouette)"':''} xlink:href="data:image/png;base64,${b.toString('base64')}"/></svg>\n`;
  return xml;
}
const assets={
  'booz-allen-hamilton.svg':{src:'booz-allen-hamilton.png',name:'Booz Allen Hamilton',filter:onWhite(),box:[6,35,1274,151]},
  'accenture.svg':{src:'accenture.png',name:'Accenture',filter:twoTone({base:onWhite(),values:'0 -1.4 1.4 0 0',color:'#c577ff'}),box:[0,3,647,178]},
  'aws.svg':{src:'aws.png',name:'Amazon Web Services',filter:twoTone({values:'1 0 -1 0 0',color:'#ff9900'})},
  'databricks-long.svg':{src:'databricks-long.png',name:'Databricks',filter:twoTone({values:'1.31 0 -1.31 0 0',color:'#ff5b4e'})},
  'databricks-short.svg':{src:'databricks-short.png',name:'Databricks',filter:twoTone({values:'1.31 0 -1.31 0 0',color:'#ff5b4e'}),box:[120,42,960,548]},
  'ibm.svg':{src:'ibm.png',name:'IBM',filter:mask('-1.57 0 1.57 0 0','blue')+paint('#78baff','blue','mark')},
  'lockheed-martin.svg':{src:'logo-lockheed_martin.png',name:'Lockheed Martin',filter:twoTone({values:'-1.51 0 1.51 0 0',color:'#78baff'}),box:[14,49,669,285]},
  'department-of-defense.svg':{src:'logo-dod.png',name:'Department of Defense',clip:'<ellipse cx="271" cy="270.5" rx="270.2" ry="270.2"/>',box:[0,0,542,542]},
  'palantir.svg':{src:'palantir.png',name:'Palantir',filter:onAlpha()},
  'salesforce.svg':{src:'logo-salesforce2.png',name:'Salesforce',box:[0,0,1024,717]},
};
for(const [file,asset] of Object.entries(assets)) fs.writeFileSync(path.join(dark,file),svg(asset));
console.log('Built '+Object.keys(assets).length+' dark-theme assets.');
