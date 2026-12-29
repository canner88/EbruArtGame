// Portable single-artwork format: bounded raw RGBA, never account/economy data or external network access.
import {THEME_KEYS} from './themes.js';
const MAGIC=new Uint8Array([0x45,0x42,0x52,0x55,0x0d,0x0a,0x1a,0x0a]);
const HEADER=24,VERSION=1,MAX_METADATA=4096;
export const ARTWORK_MAX_WIDTH=2880,ARTWORK_MAX_HEIGHT=1920,ARTWORK_MAX_BYTES=HEADER+MAX_METADATA+ARTWORK_MAX_WIDTH*ARTWORK_MAX_HEIGHT*4;
export const ARTWORK_MIME='application/x-ebru-atlas';
const MODES=new Set(['career','lesson','free']),TOOLS=new Set(['drop','spray','needle','comb','swirl','dispersant','air','soap','broad']),THEMES=new Set(THEME_KEYS);
const META_KEYS=['width','height','theme','mode','tool','color','kitre','od'];
const fail=(message)=>{throw new TypeError(message);};
const byteView=v=>v instanceof ArrayBuffer?new Uint8Array(v):ArrayBuffer.isView(v)&&v.BYTES_PER_ELEMENT===1?new Uint8Array(v.buffer,v.byteOffset,v.byteLength):null;
const crcTable=new Uint32Array(256);
for(let i=0;i<256;i++){let c=i;for(let j=0;j<8;j++)c=(c&1)?0xedb88320^(c>>>1):c>>>1;crcTable[i]=c>>>0;}
export function artworkCRC32(bytes){let c=0xffffffff;for(let i=0;i<bytes.length;i++)c=crcTable[(c^bytes[i])&255]^(c>>>8);return (c^0xffffffff)>>>0;}
function validateMetadata(input,{strict=false}={}){
 if(!input||typeof input!=='object'||Array.isArray(input))fail('Geçersiz proje bilgileri.');
 if(strict){const keys=Object.keys(input);if(keys.length!==META_KEYS.length||keys.some(k=>!META_KEYS.includes(k))||META_KEYS.some(k=>!Object.hasOwn(input,k)))fail('Bu proje dosyasının bilgi alanları desteklenmiyor.');}
 const {width,height,theme,mode,tool,color,kitre,od}=input;
 if(!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1||width>ARTWORK_MAX_WIDTH||height>ARTWORK_MAX_HEIGHT)fail('Eser boyutu desteklenen sınırı aşıyor.');
 if(!THEMES.has(theme)||!MODES.has(mode)||!TOOLS.has(tool)||(tool==='dispersant'&&theme!=='japon'))fail('Geçersiz kültür, oyun modu veya çizim aracı.');
 if(typeof color!=='string'||!/^#[0-9a-f]{6}$/i.test(color))fail('Geçersiz renk değeri.');
 if(!Number.isFinite(kitre)||kitre<0||kitre>1||!Number.isFinite(od)||od<0||od>1)fail('Geçersiz kitre veya öd değeri.');
 return {width,height,theme,mode,tool,color:color.toLowerCase(),kitre,od};
}
export function encodeArtworkFile(draft){
 const meta=validateMetadata(draft),pixels=byteView(draft?.pixels);
 if(!pixels||pixels.byteLength!==meta.width*meta.height*4)fail('Eser piksel uzunluğu geçersiz.');
 const json=new TextEncoder().encode(JSON.stringify(meta));if(json.length>MAX_METADATA)fail('Proje bilgileri çok büyük.');
 const out=new Uint8Array(HEADER+json.length+pixels.length),view=new DataView(out.buffer);out.set(MAGIC);view.setUint16(8,VERSION,true);view.setUint16(10,0,true);view.setUint32(12,json.length,true);view.setUint32(16,pixels.length,true);
 out.set(json,HEADER);out.set(pixels,HEADER+json.length);view.setUint32(20,artworkCRC32(out.subarray(HEADER)),true);return out;
}
export function decodeArtworkFile(input){
 const bytes=byteView(input);if(!bytes||bytes.byteLength<HEADER||bytes.byteLength>ARTWORK_MAX_BYTES)fail('Proje dosyası boş, geçersiz veya çok büyük.');
 if(!MAGIC.every((v,i)=>bytes[i]===v))fail('Bu bir Ebru Atlası .ebru dosyası değil.');
 const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
 if(view.getUint16(8,true)!==VERSION||view.getUint16(10,true)!==0)fail('Bu proje dosyasının sürümü desteklenmiyor.');
 const metaLen=view.getUint32(12,true),pixelsLen=view.getUint32(16,true),checksum=view.getUint32(20,true);
 if(metaLen<2||metaLen>MAX_METADATA||pixelsLen<4||pixelsLen>ARTWORK_MAX_WIDTH*ARTWORK_MAX_HEIGHT*4||HEADER+metaLen+pixelsLen!==bytes.length)fail('Proje dosyası uzunluğu geçersiz.');
 let metadata;try{metadata=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes.subarray(HEADER,HEADER+metaLen)));}catch{fail('Proje bilgileri okunamadı.');}
 const meta=validateMetadata(metadata,{strict:true});
 if(pixelsLen!==meta.width*meta.height*4)fail('Proje görüntü boyutu ve piksel uzunluğu uyuşmuyor.');
 if(checksum!==artworkCRC32(bytes.subarray(HEADER)))fail('Proje dosyası bozulmuş (bütünlük kontrolü başarısız).');
 return {...meta,pixels:new Uint8ClampedArray(bytes.subarray(HEADER+metaLen))};
}
export function artworkFileName(draft,date=new Date()){
 const meta=validateMetadata(draft);
 const stamp=date.toISOString().slice(0,19).replace(/[T:]/g,'-');return 'ebru-'+meta.theme+'-'+meta.mode+'-'+stamp+'.ebru';
}
