import {pack,to64,from64} from '../core.mjs';
const $=id=>document.getElementById(id);let frames=[],built;
function list(){const root=$('list');root.replaceChildren();frames.forEach((f,i)=>{const row=document.createElement('div');row.className='item actions';const name=document.createElement('input');name.value=f.name;name.oninput=()=>{f.name=name.value;invalidate()};const dur=document.createElement('input');dur.type='number';dur.value=f.duration;dur.oninput=()=>{f.duration=Number(dur.value);invalidate()};const del=document.createElement('button');del.textContent='Remove';del.onclick=()=>{frames.splice(i,1);invalidate();list()};row.append(name,dur,del);root.append(row)})}
function invalidate(){built=null;$('download').disabled=true}
const opts=()=>({frames,trimAlpha:$('trim').checked,padding:Number($('pad').value),extrude:Number($('ext').value)});
function save(bytes){const u=URL.createObjectURL(new Blob([bytes],{type:'application/zip'}));const a=document.createElement('a');a.href=u;a.download='sprite-atlas.zip';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)}
function act(f){return async()=>{try{await f()}catch(e){$('report').textContent=e.message}}}
$('files').onchange=async e=>{try{for(const f of e.target.files){if(frames.length>=64)throw Error('Maximum 64 frames');frames.push({name:f.name.replace(/\.png$/i,'').replace(/[^a-zA-Z0-9_.-]/g,'_'),duration:100,png:to64(new Uint8Array(await f.arrayBuffer()))})}invalidate();list()}catch(err){$('report').textContent=err.message}};
$('clear').onclick=()=>{frames=[];invalidate();list()};
$('sample').onclick=()=>{frames=[];for(let i=0;i<4;i++){const c=document.createElement('canvas');c.width=c.height=48;const x=c.getContext('2d');x.fillStyle=['#75e3d0','#76aaff','#c39bff','#ffb875'][i];x.fillRect(10+i*2,12,20,22);frames.push({name:'pulse_0'+i,duration:100,png:c.toDataURL('image/png').split(',')[1]})}invalidate();list()};
$('build').onclick=act(async()=>{built=pack(frames,opts());const img=new Image();img.src='data:image/png;base64,'+to64(built.png);await img.decode();const c=$('preview');c.width=img.width;c.height=img.height;c.getContext('2d').drawImage(img,0,0);$('report').textContent=JSON.stringify(built.report,null,2);$('download').disabled=false});
$('download').onclick=()=>{if(built)save(built.zip)};
async function post(path,session){const r=await fetch(path,{method:'POST',headers:{'content-type':'application/json',...(session?{'stripe-checkout-session':session}:{})},body:JSON.stringify(opts())});const j=await r.json();if(!r.ok)throw Error(j.error||'Request failed');return j}
$('checkout').onclick=act(async()=>{const r=await post('/v1/checkout');$('pay').href=r.checkoutUrl;$('pay').hidden=false;$('session').value=r.sessionId});
$('verify').onclick=act(async()=>{const r=await post('/v1/stripe-report',$('session').value);save(from64(r.zipBase64))});
$('sample').click();
