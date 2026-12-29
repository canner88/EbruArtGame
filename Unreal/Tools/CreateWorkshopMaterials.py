"""Create original Unreal materials for the first native workshop. Add-only per asset.
Run with UE 5.9 UnrealEditor-Cmd -run=pythonscript -script=...
"""
import unreal

LIB = unreal.MaterialEditingLibrary
TOOLS = unreal.AssetToolsHelpers.get_asset_tools()
DIR = "/Game/Ebru/Materials"
MP = unreal.MaterialProperty

def create(name, cls, factory):
    path = DIR + "/" + name
    current = unreal.EditorAssetLibrary.load_asset(path) if unreal.EditorAssetLibrary.does_asset_exist(path) else None
    if current:
        return current, False
    obj = TOOLS.create_asset(name, DIR, cls, factory)
    if not obj:
        raise RuntimeError("Asset create failed: " + name)
    return obj, True

def expr(mat, cls, x, y):
    e = LIB.create_material_expression(mat, cls, x, y)
    if not e:
        raise RuntimeError("Expression create failed: " + str(cls))
    return e

def c1(mat, val, x=-500, y=0):
    e=expr(mat, unreal.MaterialExpressionConstant,x,y)
    e.set_editor_property("r",val)
    return e

def c3(mat, val, x=-500, y=0):
    e=expr(mat,unreal.MaterialExpressionConstant3Vector,x,y)
    e.set_editor_property("constant",unreal.LinearColor(*val,1.0))
    return e

def scalar(mat, name, val, x=-500, y=0):
    e=expr(mat,unreal.MaterialExpressionScalarParameter,x,y)
    e.set_editor_property("parameter_name",name)
    e.set_editor_property("default_value",val)
    return e

def vector(mat,name,val,x=-500,y=0):
    e=expr(mat,unreal.MaterialExpressionVectorParameter,x,y)
    e.set_editor_property("parameter_name",name)
    e.set_editor_property("default_value",unreal.LinearColor(*val,1.0))
    return e

def prop(e,name,p):
    if not LIB.connect_material_property(e,name,p):
        raise RuntimeError("Property pin failed: " + str(p))

def connect(src,out,dst,inp):
    if not LIB.connect_material_expressions(src,out,dst,inp):
        raise RuntimeError("Pin failed: "+str(inp)+" inputs="+str(LIB.get_material_expression_input_names(dst)))

def custom(mat,code,inputs,typ,x=-180,y=0):
    e=expr(mat,unreal.MaterialExpressionCustom,x,y)
    e.set_editor_property("code",code)
    e.set_editor_property("output_type",typ)
    names=[]
    for name,node,out in inputs:
        entry=unreal.CustomInput()
        entry.set_editor_property("input_name",name)
        names.append(entry)
    e.set_editor_property("inputs",names)
    for name,node,out in inputs: connect(node,out,e,name)
    return e

def finish(mat):
    LIB.layout_material_expressions(mat)
    # Persist creation in commandlet; regular UE renderer compiles shaders on load.
    if not unreal.EditorAssetLibrary.save_loaded_asset(mat,only_if_is_dirty=False):
        raise RuntimeError("Save failed: "+mat.get_name())
    unreal.log("EBRU_ASSET_SAVED "+mat.get_path_name())

def render_target(name,rgba):
    rt,new=create(name,unreal.TextureRenderTarget2D,unreal.TextureRenderTargetFactoryNew())
    if new:
        rt.set_editor_property("size_x",4)
        rt.set_editor_property("size_y",4)
        rt.set_editor_property("render_target_format",unreal.TextureRenderTargetFormat.RTF_RGBA16F)
        rt.set_editor_property("clear_color",unreal.LinearColor(*rgba))
        unreal.EditorAssetLibrary.save_loaded_asset(rt,only_if_is_dirty=False)
        unreal.log("EBRU_RT_SAVED "+rt.get_path_name())
    return rt

film=render_target("RT_FilmPlaceholder",(0,0,0,0))
normal=render_target("RT_NormalPlaceholder",(0.5,0.5,1,1))

def sample(mat,name,texture,y):
    e=expr(mat,unreal.MaterialExpressionTextureSampleParameter2D,-600,y)
    e.set_editor_property("parameter_name",name)
    e.set_editor_property("texture",texture)
    e.set_editor_property("sampler_type",unreal.MaterialSamplerType.SAMPLERTYPE_LINEAR_COLOR)
    return e

water,new=create("M_EbruSingleLayerWater",unreal.Material,unreal.MaterialFactoryNew())
if new:
    water.set_editor_property("shading_model",unreal.MaterialShadingModel.MSM_SINGLE_LAYER_WATER)
    water.set_editor_property("blend_mode",unreal.BlendMode.BLEND_OPAQUE)
    film_node=sample(water,"FilmLayer",film,0)
    wave_node=sample(water,"WaveNormal",normal,220)
    # Raw RGB is unpremultiplied, alpha is pigment coverage. UE's physical single-layer water model handles volume optics.
    prop(film_node,"RGB",MP.MP_BASE_COLOR)
    opacity=custom(water,"return saturate(0.015+0.965*Coverage);",[("Coverage",film_node,"A")],unreal.CustomMaterialOutputType.CMOT_FLOAT1,-200,150)
    prop(opacity,"",MP.MP_OPACITY)
    prop(c1(water,0.10,y=350),"",MP.MP_ROUGHNESS)
    prop(c1(water,0.5,y=400),"",MP.MP_SPECULAR)
    n=custom(water,"return normalize(Wave*2.0-1.0);",[("Wave",wave_node,"RGB")],unreal.CustomMaterialOutputType.CMOT_FLOAT3,-160,250)
    prop(n,"",MP.MP_NORMAL)
    out=expr(water,unreal.MaterialExpressionSingleLayerWaterMaterialOutput,400,420)
    pins=list(LIB.get_material_expression_input_names(out))
    unreal.log("EBRU_WATER_PINS "+str(pins))
    if len(pins)<4: raise RuntimeError("Missing water material inputs")
    connect(c3(water,(0.0012,0.0015,0.0014),y=500),"",out,pins[0])
    connect(c3(water,(0.002,0.0012,0.0008),y=600),"",out,pins[1])
    connect(c1(water,0.15,y=650),"",out,pins[2])
    connect(c3(water,(1.0,1.0,1.0),y=700),"",out,pins[3])
    finish(water)

solid,new=create("M_EbruSolid",unreal.Material,unreal.MaterialFactoryNew())
if new:
    prop(vector(solid,"Tint",(0.30,0.20,0.10)),"",MP.MP_BASE_COLOR)
    prop(scalar(solid,"Roughness",0.48,y=150),"",MP.MP_ROUGHNESS)
    prop(scalar(solid,"Metallic",0.0,y=250),"",MP.MP_METALLIC)
    prop(scalar(solid,"Specular",0.5,y=350),"",MP.MP_SPECULAR)
    finish(solid)

wood,new=create("M_EbruWood",unreal.Material,unreal.MaterialFactoryNew())
if new:
    uv=expr(wood,unreal.MaterialExpressionTextureCoordinate,-580,0)
    tint=vector(wood,"Tint",(0.26,0.125,0.052),-580,200)
    # Original procedural anisotropic timber grain. No borrowed image assets.
    code="""
    float y=UV.y + 0.004*sin(17*UV.x) + 0.0025*sin(49*UV.x);
    float fine=sin(1050*y+1.3*sin(19*UV.x));
    float longgrain=sin(165*y+2.5*sin(9*UV.x));
    float streak=pow(abs(sin(520*y+sin(12*UV.x))),11);
    float value=0.92+0.085*longgrain+0.035*fine-0.04*streak;
    return saturate(Tint*value);
    """
    grain=custom(wood,code,[("UV",uv,""),("Tint",tint,"")],unreal.CustomMaterialOutputType.CMOT_FLOAT3,-200,0)
    prop(grain,"",MP.MP_BASE_COLOR)
    prop(scalar(wood,"Roughness",0.47,y=350),"",MP.MP_ROUGHNESS)
    prop(c1(wood,0.45,y=450),"",MP.MP_SPECULAR)
    finish(wood)
unreal.log("EBRU_WORKSHOP_MATERIALS_COMPLETE")
