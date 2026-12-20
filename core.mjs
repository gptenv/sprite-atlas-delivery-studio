import {decode,encode,hasPngSignature} from 'fast-png';
import {zipSync,strToU8} from 'fflate';
export function from64(s){if(typeof s!=='string'||s.length>5600000)throw Error('Invalid image payload');return Uint8Array.from(atob(s),c=>c.charCodeAt(0))}
export function to64(bytes){let s='';for(let i=0;i<bytes.length;i+=8192)s+=String.fromCharCode(...bytes.subarray(i,i+8192));return btoa(s)}
function image(data){
 if(!hasPngSignature(data)||data.length<33)throw Error('Expected PNG');
 const v=new DataView(data.buffer,data.byteOffset,data.byteLength),w=v.getUint32(16),h=v.getUint32(20);
 if(w<1||h<1||w>512||h>512||data[24]!==8||![2,6].includes(data[25])||data[28]!==0)throw Error('Use non-interlaced 8-bit RGB or RGBA PNG up to 512 pixels per side');
 const p=decode(data,{checkCrc:true});if(![3,4].includes(p.channels))throw Error('Unsupported PNG channels');
 const rgba=new Uint8Array(w*h*4);for(let i=0;i<w*h;i++){for(let c=0;c<3;c++)rgba[i*4+c]=p.data[i*p.channels+c];rgba[i*4+3]=p.channels===4?p.data[i*4+3]:255}
 return {w,h,rgba};
}
function trim(p,enabled){
 let x=0,y=0,r=p.w-1,b=p.h-1;
 if(enabled){x=p.w;y=p.h;r=-1;b=-1;for(let j=0;j<p.h;j++)for(let i=0;i<p.w;i++)if(p.rgba[(j*p.w+i)*4+3]){x=Math.min(x,i);y=Math.min(y,j);r=Math.max(r,i);b=Math.max(b,j)}
 if(r<0)return {x:0,y:0,w:1,h:1,empty:true};}
 return {x,y,w:r-x+1,h:b-y+1};
}
const pow=n=>2**Math.ceil(Math.log2(Math.max(1,n)));
export function pack(frames,{trimAlpha=true,padding=2,extrude=1,limit=8}={}){
 if(!Array.isArray(frames)||!frames.length||frames.length>limit)throw Error('Frame limit exceeded');
 if(!Number.isInteger(padding)||!Number.isInteger(extrude)||padding<0||padding>8||extrude<0||extrude>4)throw Error('Invalid spacing');
 const names=new Set();let pixels=0,bytes=0;
 const list=frames.map(f=>{
 const name=String(f.name??'');if(!/^[a-zA-Z0-9_.-]{1,80}$/.test(name)||names.has(name)||name==='__proto__'||name==='constructor'||name==='prototype')throw Error('Invalid or duplicate frame name');names.add(name);
 const data=from64(f.png);bytes+=data.length;if(bytes>3*1024*1024)throw Error('PNG total exceeds 3 MiB');
 const p=image(data);pixels+=p.w*p.h;if(pixels>4194304)throw Error('Pixel total exceeds 4 megapixels');
 const t=trim(p,trimAlpha);return {name,p,t,duration:Number.isInteger(f.duration)&&f.duration>0&&f.duration<=60000?f.duration:100};
 });
 const margin=padding+extrude;
 let best;
 for(let width=64;width<=2048;width*=2){
 let x=0,y=0,row=0;const positions=[];let valid=true;
 for(const f of list){const w=f.t.w+2*margin,h=f.t.h+2*margin;if(w>width){valid=false;break}if(x+w>width){x=0;y+=row;row=0}positions.push({x:x+margin,y:y+margin});x+=w;row=Math.max(row,h)}
 const height=pow(y+row);if(valid&&height<=2048&&(!best||width*height<best.width*best.height))best={width,height,positions};
 }
 if(!best)throw Error('Atlas exceeds 2048 pixels per side');
 const {width,height,positions}=best,rgba=new Uint8Array(width*height*4),entries=Object.create(null),animation=[];
 list.forEach((f,i)=>{
 const pos=positions[i],t=f.t;
 for(let dy=-extrude;dy<t.h+extrude;dy++)for(let dx=-extrude;dx<t.w+extrude;dx++){
 const sx=t.x+Math.min(t.w-1,Math.max(0,dx)),sy=t.y+Math.min(t.h-1,Math.max(0,dy));
 const src=(sy*f.p.w+sx)*4,dst=((pos.y+dy)*width+pos.x+dx)*4;
 if(!t.empty)rgba.set(f.p.rgba.subarray(src,src+4),dst);
 }
 entries[f.name]={frame:{x:pos.x,y:pos.y,w:t.w,h:t.h},rotated:false,trimmed:t.w!==f.p.w||t.h!==f.p.h, spriteSourceSize:{x:t.x,y:t.y,w:t.w,h:t.h},sourceSize:{w:f.p.w,h:f.p.h}};
 animation.push({name:f.name,duration:f.duration});
 });
 const png=encode({width,height,channels:4,depth:8,data:rgba});
 const atlas={frames:entries,meta:{app:'Sprite Atlas Delivery Studio',image:'atlas.png',format:'RGBA8888',size:{w:width,h:height},scale:'1'}};
 const report={frames:list.length,width,height,inputPixels:pixels,atlasPixels:width*height,animation};
 const zip=zipSync({'atlas.png':png,'atlas.json':strToU8(JSON.stringify(atlas,null,2)),'animation.json':strToU8(JSON.stringify(animation,null,2)),'report.json':strToU8(JSON.stringify(report,null,2))});
 return {png,atlas,report,zip};
}
