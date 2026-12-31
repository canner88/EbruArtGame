// Only JS in this module is transport/memory handling; Blood owns all plans
// and every pigment pixel. No JS simulation fallback.
export const STRIDE = 8, LIMIT = 512;
export async function openCore(bytes) {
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
  function render(actions,width,height,ground=0xeee4cc,antialias=false){
    if(!(actions instanceof Float32Array)||actions.length%STRIDE||actions.length/STRIDE>LIMIT||!actions.every(Number.isFinite)||width<1||height<1||width>2048||height>2048)throw new Error('Invalid render parameters');
    const aSize=Math.max(4,actions.byteLength), pSize=width*height*4;
    const a=reserve(aSize), p=reserve(pSize);
    try {
      new Float32Array(e.memory.buffer,a,actions.length).set(actions);
      const renderFn=antialias?e.ebru_render_aa:e.ebru_render;
      const ok=renderFn(a,actions.length,p,pSize,width,height,ground);
      if(ok!==1)throw new Error('Blood render rejected');
      return new Uint8ClampedArray(e.memory.buffer,p,pSize).slice();
    }finally{e.blood_free(p,pSize);e.blood_free(a,aSize)}
  }
  function renderRows(actions,width,height,start,rows,ground=0xeee4cc,antialias=false){
    if(!(actions instanceof Float32Array)||actions.length%STRIDE||actions.length/STRIDE>LIMIT||!actions.every(Number.isFinite)||!Number.isInteger(width)||!Number.isInteger(height)||!Number.isInteger(start)||!Number.isInteger(rows)||width<1||height<1||width>2048||height>2048||start<0||rows<1||start+rows>height)throw new Error('Invalid tile parameters');
    const aSize=Math.max(4,actions.byteLength),pSize=width*rows*4,a=reserve(aSize),p=reserve(pSize);
    try{
      new Float32Array(e.memory.buffer,a,actions.length).set(actions);
      const fn=antialias?e.ebru_render_rows_aa:e.ebru_render_rows;
      if(fn(a,actions.length,p,pSize,width,height,start,rows,ground)!==1)throw new Error('Blood tile rejected');
      return new Uint8ClampedArray(e.memory.buffer,p,pSize).slice();
    }finally{e.blood_free(p,pSize);e.blood_free(a,aSize)}
  }
  function printRows(actions,width,height,start,rows){
    if(!(actions instanceof Float32Array)||actions.length%STRIDE||actions.length/STRIDE>LIMIT||!actions.every(Number.isFinite)||![width,height,start,rows].every(Number.isInteger)||width<1||height<1||width>2048||height>2048||start<0||rows<1||start+rows>height)throw new Error('Invalid print rows');
    const aSize=Math.max(4,actions.byteLength),pSize=width*rows*4,a=reserve(aSize),p=reserve(pSize);
    try{
      new Float32Array(e.memory.buffer,a,actions.length).set(actions);
      if(e.ebru_print_rows(a,actions.length,p,pSize,width,height,start,rows)!==1)throw new Error('Blood print rejected');
      return new Uint8ClampedArray(e.memory.buffer,p,pSize).slice()
    }finally{e.blood_free(p,pSize);e.blood_free(a,aSize)}
  }
  function coverageRows(actions,width,height,start,rows){
    if(!(actions instanceof Float32Array)||actions.length%STRIDE||actions.length/STRIDE>LIMIT||!actions.every(Number.isFinite)||width<1||height<1||width>2048||height>2048||start<0||rows<1||start+rows>height)throw new Error('Invalid coverage');
    const aSize=Math.max(4,actions.byteLength),pSize=width*rows,a=reserve(aSize),p=reserve(pSize);
    try{new Float32Array(e.memory.buffer,a,actions.length).set(actions);
      if(e.ebru_coverage_rows(a,actions.length,p,pSize,width,height,start,rows)!==1)throw new Error('Coverage rejected');
      return new Uint8Array(e.memory.buffer,p,pSize).slice()
    }finally{e.blood_free(p,pSize);e.blood_free(a,aSize)}
  }
  function spray(x,y,r,color,seed,aspect=1.5) {
    const size=10*STRIDE*4,p=reserve(size);
    try{const n=e.ebru_spray(p,10*STRIDE,x,y,r,color>>>0,seed>>>0,aspect);
      if(n!==10)throw new Error('Invalid Blood spray');
      return new Float32Array(e.memory.buffer,p,n*STRIDE).slice();
    }finally{e.blood_free(p,size)}
  }
  return {plan,planSmart,render,renderRows,printRows,coverageRows,spray,sprayRadius:(r,t)=>e.ebru_spray_radius(r,t),dropRadius:(r,t)=>e.ebru_drop_radius(r,t),observedDropRadius:(r,t)=>e.ebru_observed_drop_radius(r,t),materialRadius:(r,k,o,d)=>e.ebru_material_radius(r,k,o,d),materialSeconds:(t,k,o,d)=>e.ebru_material_seconds(t,k,o,d)};
}
