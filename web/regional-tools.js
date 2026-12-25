// Region-specific educational tool adapters. They keep purchased product identity and vary gesture response.
// Labels are cultural inspirations, not a claim every artistic tradition used these exact tools.
const PROFILES={
 osmanli:{brush:'Gül dalı / at kılı',needle:'Biz',comb:'Gelgit tarağı',drop:'Damlalık',swirl:'Helezon',shape:'round',scatter:1,drag:1,spacing:1,tip:1,size:1},
 iran:{brush:'Abrī ince serpme',needle:'İnce damar çubuğu',comb:'Bordür tarağı',drop:'Pigment damlatıcı',swirl:'Bulut kıvrımı',shape:'round',scatter:.84,drag:.85,spacing:.88,tip:.81,size:.88},
 cin:{brush:'İnce mürekkep fırçası',needle:'Su yönlendirme ucu',comb:'Akış tarağı',drop:'Mürekkep damlatıcı',swirl:'Su kıvrımı',shape:'point',scatter:.72,drag:.84,spacing:1.12,tip:.72,size:.76},
 japon:{brush:'Sumi ince uç',needle:'İnce çekiş ucu',comb:'Hassas deney tarağı',drop:'Sumi halka fırçası',swirl:'Nazik su kıvrımı',shape:'point',scatter:.65,drag:.69,spacing:.83,tip:.69,size:.74},
 hint:{brush:'Mineral renk fırçası',needle:'Nim-qalam esintili uç',comb:'Mermer damar tarağı',drop:'Pigment damlatıcı',swirl:'Damar kıvrımı',shape:'round',scatter:1.12,drag:1.14,spacing:1.18,tip:.84,size:1.08},
 arabic:{brush:'Arabesk serpme / yelpaze',needle:'İnce bezeme ucu',comb:'Geometrik ritim tarağı',drop:'Kontrast damlatıcı',swirl:'Rozet kıvrımı',shape:'fan',scatter:1.04,drag:.94,spacing:1.05,tip:.90,size:.96},
 italya:{brush:'Cam damarı mini fırça',needle:'İnce spiral ucu',comb:'Cilt damar tarağı',drop:'Cam halka damlatıcı',swirl:'Venedik ince spirali',shape:'point',scatter:.53,drag:.78,spacing:.74,tip:.58,size:.62,brushDrops:.78,jitter:.62,combTip:.76},
 meksika:{brush:'Festival yelpazesi',needle:'Geniş renk yönlendirici',comb:'Alebrije renk tarağı',drop:'Canlı renk damlatıcı',swirl:'Festival kıvrımı',shape:'fan',scatter:1.42,drag:1.16,spacing:1.36,tip:1.16,size:1.19,brushDrops:1.28,jitter:1.12,combTip:1.12},
 afrika:{brush:'Toprak pigment fırçası',needle:'Dokuma ritim ucu',comb:'Ritmik şerit tarağı',drop:'Mineral renk damlatıcı',swirl:'Dokuma kıvrımı',shape:'round',scatter:.96,drag:1.26,spacing:.69,tip:.97,size:1.03,brushDrops:.95,jitter:.89,combTip:.91,combStagger:.12},
 amerika:{brush:'Neon geniş serpme fırçası',needle:'Geniş jest akış ucu',comb:'Soyut döküş tarağı',drop:'Neon döküş damlatıcı',swirl:'Modern akış girdabı',shape:'fan',scatter:1.68,drag:1.31,spacing:1.55,tip:1.82,size:1.40,brushDrops:1.16,jitter:1.28,combTip:1.55}
};
export function regionalGear(theme,category,product){const r=PROFILES[theme]??PROFILES.osmanli,p=product??{name:'Alet',effect:{}};const q={...p.effect};if(category==='brush'){q.scatter=(q.scatter??1)*r.scatter;q.size=(q.size??1)*r.size;if(p.id==='brush-basic'&&r.shape!=='round')q.shape=r.shape;if(r.brushDrops!==undefined)q.drops=Math.max(1,Math.min(32,Math.round((q.drops??7)*r.brushDrops)));if(r.jitter!==undefined)q.jitter=(q.jitter??1)*r.jitter;}
 if(category==='comb'){q.spacing=(q.spacing??.39)*r.spacing;q.drag=(q.drag??1)*r.drag;if(r.combTip!==undefined)q.tip=(q.tip??.17)*r.combTip;if(r.combStagger!==undefined)q.stagger=(q.stagger??0)+r.combStagger;}
 if(category==='needle')q.tip=(q.tip??1)*r.tip;
 return {...p,name:theme==='osmanli'?p.name:r[category]+' · '+p.name,effect:q};
}
export function regionalToolName(theme,tool,fallback){return theme==='osmanli'?fallback:(PROFILES[theme]?.[tool]??fallback);}
