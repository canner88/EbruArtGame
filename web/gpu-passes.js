// A pinned-Three-r188 fast path. It reuses Three render target allocations,
// but executes the simulation passes in one WebGL2 state transaction.
// All public rendering state is reset and restored before Three renders the studio.
const VS=`#version 300 es
precision highp float;
out vec2 uv0;
void main(){vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));uv0=p;gl_Position=vec4(p*2.-1.,0.,1.);}`;
export class FastFluidPasses {
 constructor(renderer,targets,uploadTexture){
  this.renderer=renderer;this.gl=renderer.getContext();this.targets=new WeakMap();this.programs=new Map();this.active=false;const gl=this.gl;this.vao=gl.createVertexArray();if(!this.vao)throw Error('WebGL2 vertex array not available');
  for(const t of targets){renderer.initRenderTarget(t);let fb=renderer.properties.get(t).__webglFramebuffer;while(Array.isArray(fb))fb=fb[0];if(!fb||!renderer.properties.get(t.texture).__webglTexture)throw Error('Render target handle unavailable');this.targets.set(t,fb);}
  renderer.initTexture(uploadTexture);
  renderer.resetState();gl.bindFramebuffer(gl.FRAMEBUFFER,null);renderer.setRenderTarget(null);
 }
 compile(name,frag){
  let p=this.programs.get(name);if(p)return p;const gl=this.gl;
  let fs='#version 300 es\n'+frag.replace(/varying\s+vec2\s+uv0\s*;/,'in vec2 uv0; out vec4 colorOut;').replace(/\btexture2D\s*\(/g,'texture(').replace(/\bgl_FragColor\b/g,'colorOut');
  const shader=(type,source)=>{const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)){const msg=gl.getShaderInfoLog(s);gl.deleteShader(s);throw Error(name+' shader: '+msg);}return s;};
  const vs=shader(gl.VERTEX_SHADER,VS),ps=shader(gl.FRAGMENT_SHADER,fs),prog=gl.createProgram();gl.attachShader(prog,vs);gl.attachShader(prog,ps);gl.linkProgram(prog);gl.deleteShader(vs);gl.deleteShader(ps);
  if(!gl.getProgramParameter(prog,gl.LINK_STATUS)){const info=gl.getProgramInfoLog(prog);gl.deleteProgram(prog);throw Error(name+' link: '+info);}
  let uniforms=[];for(let i=0;i<gl.getProgramParameter(prog,gl.ACTIVE_UNIFORMS);i++){const info=gl.getActiveUniform(prog,i);uniforms.push({name:info.name.replace(/\[0\]$/,''),loc:gl.getUniformLocation(prog,info.name),type:info.type,size:info.size,array:/\[0\]$/.test(info.name)});}p={prog,uniforms};this.programs.set(name,p);return p;
 }
 begin(){if(this.active)return;const gl=this.gl;this.previous=this.renderer.getRenderTarget();this.renderer.resetState();this.active=true;this.lastProgram=null;this.lastFb=null;this.lastScissor=null;gl.bindVertexArray(this.vao);gl.disable(gl.DEPTH_TEST);gl.disable(gl.STENCIL_TEST);gl.disable(gl.BLEND);gl.disable(gl.CULL_FACE);gl.disable(gl.SCISSOR_TEST);gl.depthMask(false);gl.colorMask(true,true,true,true);}
 end(){if(!this.active)return;const gl=this.gl;gl.bindVertexArray(null);gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.useProgram(null);this.active=false;this.renderer.resetState();this.renderer.setRenderTarget(this.previous);}
 draw(name,fragment,values,dst,rect=null){const owned=!this.active;if(owned)this.begin();try{const gl=this.gl,p=this.compile(name,fragment),fb=this.targets.get(dst);if(!fb)throw Error('Untargeted framebuffer');
  if(this.lastFb!==fb){gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.viewport(0,0,dst.width,dst.height);this.lastFb=fb;}
  const scissorKey=rect?rect.join(','):null;if(scissorKey!==this.lastScissor){if(rect){gl.enable(gl.SCISSOR_TEST);gl.scissor(rect[0],rect[1],rect[2],rect[3]);}else gl.disable(gl.SCISSOR_TEST);this.lastScissor=scissorKey;}
  if(this.lastProgram!==p.prog){gl.useProgram(p.prog);this.lastProgram=p.prog;}let unit=0;
  for(const u of p.uniforms){const v=values[u.name];if(v===undefined)throw Error('Missing uniform '+u.name);if(u.type===gl.SAMPLER_2D){const tex=this.renderer.properties.get(v).__webglTexture;if(!tex)throw Error('Texture unavailable '+u.name);gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,tex);gl.uniform1i(u.loc,unit++);}else if(u.type===gl.FLOAT_VEC4&&u.array)gl.uniform4fv(u.loc,v);else if(u.type===gl.FLOAT_VEC4)gl.uniform4f(u.loc,v.x,v.y,v.z,v.w);else if(u.type===gl.FLOAT_VEC2&&u.array)gl.uniform2fv(u.loc,v);else if(u.type===gl.FLOAT_VEC2)gl.uniform2f(u.loc,v.x,v.y);else if(u.type===gl.FLOAT_VEC3&&u.array)gl.uniform3fv(u.loc,v);else if(u.type===gl.FLOAT_VEC3)gl.uniform3f(u.loc,v.x,v.y,v.z);else if(u.type===gl.FLOAT&&u.array)gl.uniform1fv(u.loc,v);else if(u.type===gl.FLOAT)gl.uniform1f(u.loc,v);else if(u.type===gl.INT)gl.uniform1i(u.loc,v);else throw Error('Unexpected uniform type '+u.type);}
  gl.drawArrays(gl.TRIANGLES,0,3);
 }finally{if(owned)this.end();}}
 dispose(){try{this.end();}catch{};for(const p of this.programs.values())this.gl.deleteProgram(p.prog);this.gl.deleteVertexArray(this.vao);}
}
