export const TOOL_NAMES={broad:'Geniş düz fırça',soap:'Sabun damlası',drop:'Damlalık',spray:'At kılı fırça',needle:'Biz',comb:'Tarak',swirl:'Helezon ucu',air:'Kamış pipet'};
export function pickAtelierTarget(raycaster,water,objects=[]){
 const hits=raycaster.intersectObjects([water,...objects],false);
 for(const hit of hits){if(hit.object===water&&hit.uv)return {type:'water',uv:hit.uv};const pick=hit.object.userData?.atelierPick;if(pick)return {...pick};}
 return null;
}
