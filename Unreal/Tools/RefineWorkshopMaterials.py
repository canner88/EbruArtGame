"""Refine only project-generated Ebru materials (no engine assets changed)."""
import unreal
LIB=unreal.MaterialEditingLibrary
PATH="/Game/Ebru/Materials/"
solid=unreal.EditorAssetLibrary.load_asset(PATH+"M_EbruSolid")
wood=unreal.EditorAssetLibrary.load_asset(PATH+"M_EbruWood")
if not solid or not wood: raise RuntimeError("Missing generated material")
solid_nodes=list(LIB.get_material_expressions(solid))
tint=next((n for n in solid_nodes if isinstance(n,unreal.MaterialExpressionVectorParameter) and str(n.get_editor_property("parameter_name"))=="Tint"),None)
if not tint: raise RuntimeError("Missing original Tint parameter")
if not any(isinstance(n,unreal.MaterialExpressionScalarParameter) and str(n.get_editor_property("parameter_name"))=="Glow" for n in solid_nodes):
    glow=LIB.create_material_expression(solid,unreal.MaterialExpressionScalarParameter,-500,550)
    glow.set_editor_property("parameter_name","Glow")
    glow.set_editor_property("default_value",0.0)
    mul=LIB.create_material_expression(solid,unreal.MaterialExpressionMultiply,-180,420)
    assert LIB.connect_material_expressions(tint,"",mul,"A")
    assert LIB.connect_material_expressions(glow,"",mul,"B")
    assert LIB.connect_material_property(mul,"",unreal.MaterialProperty.MP_EMISSIVE_COLOR)
    LIB.layout_material_expressions(solid)
    assert unreal.EditorAssetLibrary.save_loaded_asset(solid,only_if_is_dirty=False)
custom=next((n for n in LIB.get_material_expressions(wood) if isinstance(n,unreal.MaterialExpressionCustom)),None)
if not custom:raise RuntimeError("Missing original custom grain")
custom.set_editor_property("code","""
float curve=UV.y+0.005*sin(UV.x*13.7)+0.0015*sin(UV.x*52.9+UV.y*9.1);
float2 q=float2(UV.x*10.0,curve*420.0);
float2 i=floor(q),f=frac(q);f=f*f*(3.0-2.0*f);
float a=frac(sin(dot(i,float2(127.1,311.7)))*43758.5453);
float b=frac(sin(dot(i+float2(1,0),float2(127.1,311.7)))*43758.5453);
float c=frac(sin(dot(i+float2(0,1),float2(127.1,311.7)))*43758.5453);
float d=frac(sin(dot(i+1,float2(127.1,311.7)))*43758.5453);
float fine=lerp(lerp(a,b,f.x),lerp(c,d,f.x),f.y);
float band=sin(106*curve+0.9*sin(14*UV.x+7*UV.y));
float fleck=sin(1600*curve+1.2*sin(25*UV.x));
float v=0.99+0.15*(fine-0.5)+0.035*band+0.02*fleck;
return saturate(Tint.rgb*v);
""")
LIB.layout_material_expressions(wood)
assert unreal.EditorAssetLibrary.save_loaded_asset(wood,only_if_is_dirty=False)
unreal.log("EBRU_G3C_MATERIALS_UPDATED")
