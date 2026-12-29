// The semi-Lagrangian advection pass below is adapted from
// Pavel Dobryakov, WebGL-Fluid-Simulation (2017), MIT.
// Upstream script.js blob: d0db5af6bac342d9eb00205435d8b8997ebee815
// https://github.com/PavelDoGreat/WebGL-Fluid-Simulation/blob/master/script.js
// License: LICENSE-PAVEL.txt. Adaptations: Three.js uv/uniform naming,
// bounded tray UVs, mobility, and zero pigment dissipation.
import {FILM_RECONSTRUCTION_GLSL} from './film-reconstruction.js';
export const PAVEL_TRANSPORT=`
precision highp float;
varying vec2 uv0;
uniform sampler2D flow,src;
uniform vec2 cell,srcCell;
uniform float dt,dissipation,mobility;
vec4 bilerp(sampler2D sam, vec2 uv, vec2 tsize) {
    uv = clamp(uv, tsize * 0.5, vec2(1.0) - tsize * 0.5);
    vec2 st = uv / tsize - 0.5;
    vec2 iuv = floor(st);
    vec2 fuv = fract(st);
    vec4 a = texture2D(sam, (iuv + vec2(0.5, 0.5)) * tsize);
    vec4 b = texture2D(sam, (iuv + vec2(1.5, 0.5)) * tsize);
    vec4 c = texture2D(sam, (iuv + vec2(0.5, 1.5)) * tsize);
    vec4 d = texture2D(sam, (iuv + vec2(1.5, 1.5)) * tsize);
    return mix(mix(a,b,fuv.x),mix(c,d,fuv.x),fuv.y);
}
void main() {
    vec2 coord = uv0 - dt * mobility * bilerp(flow, uv0, cell).xy * cell;
    vec4 result = bilerp(src, coord, srcCell);
    float decay = 1.0 + dissipation * dt;
    gl_FragColor = vec4(result.rgb / decay, 1.0);
}
`;

// Pigment only: preserve baseline velocity advection; use the already bounded
// film reconstruction at the backtraced point. Skip unchanged pixels.
export const PAVEL_PIGMENT_TRANSPORT=PAVEL_TRANSPORT
 .replace('vec4 bilerp(',FILM_RECONSTRUCTION_GLSL+'\nvec4 bilerp(')
 .replace('vec4 result = bilerp(src, coord, srcCell);',
  'vec4 result = length(coord-uv0)<srcCell.y*.0001 ? texture2D(src,uv0) : vec4(filmReconstruct(src,coord,srcCell),1.);');