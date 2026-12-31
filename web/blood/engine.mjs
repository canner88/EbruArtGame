// Only JS in this module is transport/memory handling; Blood owns all plans
// and every pigment pixel. No JS simulation fallback.
export const STRIDE = 8, LIMIT = 512;
export async function openCore(bytes,options={}) {
  const {instance} = await WebAssembly.instantiate(bytes, {});
  const e = instance.exports;
  e.__wasm_call_ctors?.();
  if (!e.ebru_plan || !e.ebru_render || !e.blood_alloc || !e.blood_free) throw new Error('Blood ABI missing');
  const reserve = (size) => {const p=e.blood_alloc(size,16)>>>0; if(!p) throw new Error('WASM allocation failed'); return p};
  function makePlan(fn,style,theme,seed,aspect=1.5){
    const size=LIMIT*STRIDE*4, p=reserve(size);
    try{
      const n=fn(p,LIMIT*STRIDE,style,theme,seed>>>0,aspect);
      if(n<1||n>LIMIT)throw new Error('Invalid Blood plan');
      return new Float32Array(e.memory.buffer,p,n*STRIDE).slice();
    }finally{e.blood_free(p,size)}
  }
  function plan(style,theme,seed,aspect=1.5){return makePlan(e.ebru_plan,style,theme,seed,aspect)}
  function planSmart(style,theme,seed,aspect=1.5){if(!e.ebru_plan_smart)throw new Error("Akıllı Blood planlayıcı bulunamadı");return makePlan(e.ebru_plan_smart,style,theme,seed,aspect)}
  function planArt(style,theme,seed,aspect=1.5){if(!e.ebru_plan_art)throw new Error("Blood sanat planlayıcı bulunamadı");return makePlan(e.ebru_plan_art,style,theme,seed,aspect)}
  // Exact deterministic Blood coordinate maps, never cached pixel colors.
  // Each private WASM instance, including a worker, owns one bounded LRU.
  // Cache hits are keyed by the precise f32 event bits and tray aspect.
  const MAP_FLOATS=97*49*2, MAX_MAPS=24, MAX_EVENTS=12;
  const limit=options.cacheLimit===0?0:MAX_MAPS, cache=new Map();
  let solvedMaps=0, cacheHits=0;
  function flowCacheInfo(){return {entries:cache.size,bytes:cache.size*(MAP_FLOATS+9)*4,maxEntries:limit,solvedMaps,cacheHits,wasmBytes:e.memory.buffer.byteLength}}
  function computeMap(key){
    const aSize=STRIDE*4,mSize=MAP_FLOATS*4,a=reserve(aSize);let m=0;
    try{
      m=reserve(mSize);
      new Float32Array(e.memory.buffer,a,STRIDE).set(key.subarray(0,STRIDE));
      if(e.ebru_r5_grid(a,STRIDE,m,MAP_FLOATS,key[8],0,1)!==1)throw new Error('Blood flow map rejected');
      return {key,map:new Float32Array(e.memory.buffer,m,MAP_FLOATS).slice()};
    }finally{if(m)e.blood_free(m,mSize);e.blood_free(a,aSize)}
  }
  function prepare(actions,width,height){
    if(!e.ebru_r6_render_prepared || !e.ebru_r5_grid)return null;
    const n=actions.length/STRIDE,indices=[];
    for(let i=0;i<n;i++)if(actions[i*STRIDE]===13)indices.push(i);
    if(!indices.length)return null;
    if(indices.length>MAX_EVENTS)throw new Error('Blood flow event limit');
    const slots=new Uint32Array(n),keys=new Float32Array(indices.length*9),maps=new Float32Array(indices.length*MAP_FLOATS);
    // New maps and LRU promotions are staged until native render succeeds.
    // Invalid late event or malformed render leaves successful cache intact.
    const staged=new Map(),promote=[];let misses=0,hits=0;
    const aspect=Math.fround(width/height);
    for(let j=0;j<indices.length;j++){
      const i=indices[j],key=new Float32Array(9);
      key.set(actions.subarray(i*STRIDE,(i+1)*STRIDE)); key[8]=aspect;
      const id=new Uint32Array(key.buffer).join(':');
      let entry=staged.get(id)||cache.get(id);
      if(entry){hits++}else{entry=computeMap(key);staged.set(id,entry);misses++}
      promote.push([id,entry]);slots[i]=j+1;
      // Use the cached entry's original exact metadata, not the incoming key.
      keys.set(entry.key,j*9);maps.set(entry.map,j*MAP_FLOATS);
    }
    return {slots,keys,maps,commit(){
      solvedMaps+=misses;cacheHits+=hits;
      if(!limit)return;
      for(const [id,entry] of promote){cache.delete(id);cache.set(id,entry)}
      while(cache.size>limit)cache.delete(cache.keys().next().value);
    }};
  }
  function draw(actions,width,height,start,rows,ground,mode,label,full=false){
    if(!(actions instanceof Float32Array)||actions.length%STRIDE||actions.length/STRIDE>LIMIT||!actions.every(Number.isFinite)||![width,height,start,rows].every(Number.isInteger)||width<1||height<1||width>2048||height>2048||start<0||rows<1||start+rows>height)throw new Error('Invalid '+label+' parameters');
    const prepared=prepare(actions,width,height);
    const allocations=[],alloc=size=>{const actual=Math.max(4,size),p=reserve(actual);allocations.push([p,actual]);return p};
    try {
      const a=alloc(actions.byteLength),pSize=width*rows*(mode===3?1:4),p=alloc(pSize);
      new Float32Array(e.memory.buffer,a,actions.length).set(actions);
      // Reserve all arrays before taking views; WASM growth invalidates views.
      let ok;
      if(prepared){
        const slot=alloc(prepared.slots.byteLength),key=alloc(prepared.keys.byteLength),map=alloc(prepared.maps.byteLength);
        new Uint32Array(e.memory.buffer,slot,prepared.slots.length).set(prepared.slots);
        new Float32Array(e.memory.buffer,key,prepared.keys.length).set(prepared.keys);
        new Float32Array(e.memory.buffer,map,prepared.maps.length).set(prepared.maps);
        ok=e.ebru_r6_render_prepared(a,actions.length,slot,prepared.slots.length,key,prepared.keys.length,map,prepared.maps.length,p,pSize,width,height,start,rows,ground,mode);
      }else if(mode===2)ok=e.ebru_print_rows(a,actions.length,p,pSize,width,height,start,rows);
      else if(mode===3)ok=e.ebru_coverage_rows(a,actions.length,p,pSize,width,height,start,rows);
      else if(full)ok=(mode===1?e.ebru_render_aa:e.ebru_render)(a,actions.length,p,pSize,width,height,ground);
      else ok=(mode===1?e.ebru_render_rows_aa:e.ebru_render_rows)(a,actions.length,p,pSize,width,height,start,rows,ground);
      if(ok!==1)throw new Error('Blood '+label+' rejected');
      const out=mode===3?new Uint8Array(e.memory.buffer,p,pSize).slice():new Uint8ClampedArray(e.memory.buffer,p,pSize).slice();
      prepared?.commit();
      return out;
    }finally{for(let i=allocations.length-1;i>=0;i--)e.blood_free(...allocations[i])}
  }
  function render(actions,width,height,ground=0xeee4cc,antialias=false){return draw(actions,width,height,0,height,ground,antialias?1:0,'render',true)}
  function renderRows(actions,width,height,start,rows,ground=0xeee4cc,antialias=false){return draw(actions,width,height,start,rows,ground,antialias?1:0,'tile')}
  function printRows(actions,width,height,start,rows){return draw(actions,width,height,start,rows,0,2,'print')}
  function coverageRows(actions,width,height,start,rows){return draw(actions,width,height,start,rows,0,3,'coverage')}
  function spray(x,y,r,color,seed,aspect=1.5) {
    const size=10*STRIDE*4,p=reserve(size);
    try{const n=e.ebru_spray(p,10*STRIDE,x,y,r,color>>>0,seed>>>0,aspect);
      if(n!==10)throw new Error('Invalid Blood spray');
      return new Float32Array(e.memory.buffer,p,n*STRIDE).slice();
    }finally{e.blood_free(p,size)}
  }
  return {plan,planSmart,planArt,flowCacheInfo,render,renderRows,printRows,coverageRows,spray,sprayRadius:(r,t)=>e.ebru_spray_radius(r,t),dropRadius:(r,t)=>e.ebru_drop_radius(r,t),observedDropRadius:(r,t)=>e.ebru_observed_drop_radius(r,t),observedMaterialRadius:(r,k,o,d)=>e.ebru_observed_material_radius(r,k,o,d),materialRadius:(r,k,o,d)=>e.ebru_material_radius(r,k,o,d),materialSeconds:(t,k,o,d)=>e.ebru_material_seconds(t,k,o,d)};
}
