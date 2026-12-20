/* Generate non-destructive, dark-theme SVG wrappers around original badge PNGs.
 * Requires ImageMagick's convert command for pixel READOUT only and Node.js.
 * The PNG is retained byte-for-byte inside an SVG clipped to its silhouette.
 * Connected outside margins (not the enclosed white lettering) are excluded.
 */
const fs=require('node:fs'), path=require('node:path'), {execFileSync}=require('node:child_process');
const root=path.resolve(__dirname,'../img/cards'), output=path.join(root,'dark');
const ids=[14,16,27,28,31,32,33,34,35,38,49];
fs.mkdirSync(output,{recursive:true});
for(const id of ids){
  const name=id+'.png',f=path.join(root,name),png=fs.readFileSync(f);
  const w=png.readUInt32BE(16),h=png.readUInt32BE(20);
  const pixels=execFileSync('convert',[f,'-alpha','on','-depth','8','rgba:-'],{maxBuffer:w*h*4+4096});
  const size=w*h,outer=new Uint8Array(size),component=new Uint8Array(size);
  const queue=new Int32Array(size);
  // Original images have a 3–4 px black screenshot border.
  const inset=id===27?3:4;
  const x0=inset,y0=inset,x1=w-inset,y1=h-inset;
  const isOutside=i=>{
    const k=4*i,r=pixels[k],g=pixels[k+1],b=pixels[k+2];
    return pixels[k+3]<12||(Math.min(r,g,b)>=201&&Math.max(r,g,b)-Math.min(r,g,b)<=12);
  };
  let tail=0,head=0;
  function mark(i){if(!outer[i]&&isOutside(i)){outer[i]=1;queue[tail++]=i}}
  for(let x=x0;x<x1;x++){mark(y0*w+x);mark((y1-1)*w+x)}
  for(let y=y0;y<y1;y++){mark(y*w+x0);mark(y*w+x1-1)}
  function eachNeighbor(i,fn){const x=i%w,y=Math.floor(i/w);if(x>x0)fn(i-1);if(x<x1-1)fn(i+1);if(y>y0)fn(i-w);if(y<y1-1)fn(i+w)}
  while(head<tail){eachNeighbor(queue[head++],mark)}
  // Keep the largest connected non-margin region. This also removes the
  // small stray screenshot close button in the corner of image 14.
  let best=[];
  for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){
    const i=y*w+x;if(outer[i]||component[i])continue;
    tail=0;head=0;component[i]=1;queue[tail++]=i;
    const add=j=>{if(!outer[j]&&!component[j]){component[j]=1;queue[tail++]=j}};
    while(head<tail)eachNeighbor(queue[head++],add);
    if(tail>best.length)best=Array.from(queue.subarray(0,tail));
  }
  const keep=new Uint8Array(size);
  for(const i of best)keep[i]=1;
  let pathData='',minX=w,maxX=0,minY=h,maxY=0;
  for(let y=y0;y<y1;y++)for(let x=x0;x<x1;){
    if(!keep[y*w+x]){x++;continue}
    const start=x;while(x<x1&&keep[y*w+x])x++;
    minX=Math.min(minX,start);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y+1);
    pathData+=`M${start} ${y}h${x-start}v1h-${x-start}z`;
  }
  if(!best.length)throw Error('No badge silhouette '+id);
  // SVG clip preserves the original image, including enclosed light artwork.
  const pad=2,bx=Math.max(0,minX-pad),by=Math.max(0,minY-pad),
    bw=Math.min(w,maxX+pad)-bx,bh=Math.min(h,maxY+pad)-by;
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="${bx} ${by} ${bw} ${bh}" width="${bw}" height="${bh}"><title>Credential badge ${id}</title><defs><clipPath id="badge"><path d="${pathData}"/></clipPath></defs><image width="${w}" height="${h}" clip-path="url(#badge)" xlink:href="data:image/png;base64,${png.toString('base64')}"/></svg>\n`;
  fs.writeFileSync(path.join(output,id+'.svg'),svg);
  console.log(id, best.length,'preserved pixels;',bw+'x'+bh);
}
