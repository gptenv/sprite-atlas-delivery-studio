import test from 'node:test';
import assert from 'node:assert/strict';
import {encode,decode} from 'fast-png';
import {unzipSync,strFromU8} from 'fflate';
import {pack,to64} from './core.mjs';
import worker from './worker.mjs';
function frame(name){const data=new Uint8Array(4*4*4);data.set([255,50,20,255],(1*4+2)*4);return {name,duration:125,png:to64(encode({width:4,height:4,channels:4,depth:8,data}))}}
test('trim, extrusion and metadata reconstruct the source position',()=>{const p=pack([frame('walk_0'),frame('walk_1')]);const a=p.atlas.frames.walk_0;assert.deepEqual(a.spriteSourceSize,{x:2,y:1,w:1,h:1});assert.equal(a.trimmed,true);const img=decode(p.png);const i=(a.frame.y*img.width+a.frame.x)*4;assert.deepEqual([...img.data.slice(i,i+4)],[255,50,20,255]);assert.deepEqual([...img.data.slice(i-4,i)],[255,50,20,255]);const files=unzipSync(p.zip);assert.equal(JSON.parse(strFromU8(files['animation.json']))[0].duration,125)});
test('reject duplicate names and unsupported inputs',()=>{assert.throws(()=>pack([frame('a'),frame('a')]));assert.throws(()=>pack([{name:'x',png:'YWJj'}]));assert.throws(()=>pack([frame('a')],{padding:-1}));assert.throws(()=>pack(Array(9).fill(frame('a'))))});
test('free MCP and paid quote',async()=>{const post=(p,b)=>worker.fetch(new Request('https://example.com'+p,{method:'POST',body:JSON.stringify(b)}));const m=await (await post('/mcp',{jsonrpc:'2.0',id:1,method:'tools/list'})).json();assert.equal(m.result.tools.length,3);assert.equal((await post('/v1/preview',{frames:[frame('a')]})).status,200);assert.equal((await post('/v1/pack',{frames:[frame('a')]})).status,402);assert.equal((await post('/v1/checkout',{frames:[frame('a')]})).status,503)});
