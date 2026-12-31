// Only JS in this module is transport/memory handling; Blood owns all plans
// and every pigment pixel. No JS simulation fallback.
export const STRIDE = 8, LIMIT = 192;
export async function openCore(bytes) {
  const {instance} = await WebAssembly.instantiate(bytes, {});
  const e = instance.exports;
  e.__wasm_call_ctors?.();
  if (!e.ebru_plan || !e.ebru_render || !e.blood_alloc || !e.blood_free) throw new Error('Blood ABI missing');
  const reserve = (size) => {const p=e.blood_alloc(size,16)>>>0; if(!p) throw new Error('WASM allocation failed'); return p};
  function plan(style,theme,seed,aspect=1.5){
    const size=LIMIT*STRIDE*4, p=reserve(size);
    try{
      const n=e.ebru_plan(p,LIMIT*STRIDE,style,theme,seed>>>0,aspect);
      if(n<1||n>LIMIT)throw new Error('Invalid Blood plan');
      return new Float32Array(e.memory.buffer,p,n*STRIDE).slice();
    }finally{e.blood_free(p,size)}
  }
  function render(actions,width,height,ground=0xeee4cc){
    if(!(actions instanceof Float32Array)||actions.length%STRIDE||actions.length/STRIDE>LIMIT||!actions.every(Number.isFinite)||width<1||height<1||width>2048||height>2048)throw new Error('Invalid render parameters');
    const aSize=Math.max(4,actions.byteLength), pSize=width*height*4;
    const a=reserve(aSize), p=reserve(pSize);
    try {
      new Float32Array(e.memory.buffer,a,actions.length).set(actions);
      const ok=e.ebru_render(a,actions.length,p,pSize,width,height,ground);
      if(ok!==1)throw new Error('Blood render rejected');
      return new Uint8ClampedArray(e.memory.buffer,p,pSize).slice();
    }finally{e.blood_free(p,pSize);e.blood_free(a,aSize)}
  }
  return {plan,render,dropRadius:(r,t)=>e.ebru_drop_radius(r,t)};
}
