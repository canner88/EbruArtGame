// Region-specific educational tool adapters. They keep purchased product identity and vary gesture response.
// Labels are cultural inspirations, not a claim every artistic tradition used these exact tools.
const PROFILES={
 osmanli:{brush:'Gül dalı / at kılı',needle:'Biz',comb:'Gelgit tarağı',drop:'Damlalık',swirl:'Helezon',shape:'round',scatter:1,drag:1,spacing:1,tip:1,size:1},
 iran:{brush:'Abrī ince serpme',needle:'İnce damar çubuğu',comb:'Bordür tarağı',drop:'Pigment damlatıcı',swirl:'Bulut kıvrımı',shape:'round',scatter:.84,drag:.85,spacing:.88,tip:.81,size:.88},
 cin:{brush:'İnce mürekkep fırçası',needle:'Su yönlendirme ucu',comb:'Akış tarağı',drop:'Mürekkep damlatıcı',swirl:'Su kıvrımı',shape:'point',scatter:.72,drag:.84,spacing:1.12,tip:.72,size:.76},
 japon:{brush:'Sumi ince uç',needle:'İnce çekiş ucu',comb:'Hassas deney tarağı',drop:'Sumi halka fırçası',swirl:'Nazik su kıvrımı',shape:'point',scatter:.65,drag:.69,spacing:.83,tip:.69,size:.74},
 hint:{brush:'Mineral renk fırçası',needle:'Nim-qalam esintili uç',comb:'Mermer damar tarağı',drop:'Pigment damlatıcı',swirl:'Damar kıvrımı',shape:'round',scatter:1.12,drag:1.14,spacing:1.18,tip:.84,size:1.08},
 arabic:{brush:'Arabesk serpme / yelpaze',needle:'İnce bezeme ucu',comb:'Geometrik ritim tarağı',drop:'Kontrast damlatıcı',swirl:'Rozet kıvrımı',shape:'fan',scatter:1.04,drag:.94,spacing:1.05,tip:.90,size:.96}
};
export function regionalGear(theme,category,product){const r=PROFILES[theme]??PROFILES.osmanli,p=product??{name:'Alet',effect:{}};const q={...p.effect};if(category==='brush'){q.scatter=(q.scatter??1)*r.scatter;q.size=(q.size??1)*r.size;if(p.id==='brush-basic'&&r.shape!=='round')q.shape=r.shape;}
 if(category==='comb'){q.spacing=(q.spacing??.39)*r.spacing;q.drag=(q.drag??1)*r.drag;}
 if(category==='needle')q.tip=(q.tip??1)*r.tip;
 return {...p,name:theme==='osmanli'?p.name:r[category]+' · '+p.name,effect:q};
}
export function regionalToolName(theme,tool,fallback){return theme==='osmanli'?fallback:(PROFILES[theme]?.[tool]??fallback);}
