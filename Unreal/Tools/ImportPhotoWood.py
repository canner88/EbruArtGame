"""Import two licensed Poly Haven CC0 2K photoscan texture sets; add-only.
The downloaded original maps and MD5 provenance are in SourceArt/PolyHaven.
"""
import os, json
import unreal
TOOLS=unreal.AssetToolsHelpers.get_asset_tools()
LIB=unreal.MaterialEditingLibrary
ROOT=os.path.join(unreal.Paths.project_dir(),"SourceArt","PolyHaven")
DIR="/Game/Ebru/Materials/PhotoWood"
with open(os.path.join(ROOT,"provenance.json"),encoding="utf-8") as f:
    records=json.load(f)

def tex(asset,key,name):
    dest=DIR+"/"+name
    if unreal.EditorAssetLibrary.does_asset_exist(dest):
        obj=unreal.EditorAssetLibrary.load_asset(dest)
    else:
        row=next(x for x in records if x["asset"]==asset and x["map"]==key)
        task=unreal.AssetImportTask()
        task.set_editor_property("filename",os.path.join(ROOT,row["path"].replace("\\",os.sep)))
        task.set_editor_property("destination_path",DIR)
        task.set_editor_property("destination_name",name)
        task.set_editor_property("automated",True)
        task.set_editor_property("replace_existing",False)
        task.set_editor_property("save",True)
        TOOLS.import_asset_tasks([task])
        obj=unreal.EditorAssetLibrary.load_asset(dest)
        if not obj:raise RuntimeError("Texture import failed: "+dest)
    if key=="nor_dx":
        obj.set_editor_property("compression_settings",unreal.TextureCompressionSettings.TC_NORMALMAP)
        obj.set_editor_property("srgb",False)
    elif key=="Rough":
        obj.set_editor_property("compression_settings",unreal.TextureCompressionSettings.TC_DEFAULT)
        obj.set_editor_property("srgb",False)
    else:obj.set_editor_property("srgb",True)
    assert unreal.EditorAssetLibrary.save_loaded_asset(obj,only_if_is_dirty=False)
    unreal.log("EBRU_PHOTO_TEXTURE "+obj.get_path_name())
    return obj

def expr(mat,cls,x,y):return LIB.create_material_expression(mat,cls,x,y)
def sample(mat,name,obj,typ,y):
    e=expr(mat,unreal.MaterialExpressionTextureSampleParameter2D,-650,y)
    e.set_editor_property("parameter_name",name)
    e.set_editor_property("texture",obj)
    e.set_editor_property("sampler_type",typ)
    return e
def custom(mat,code,nodes,typ,y):
    e=expr(mat,unreal.MaterialExpressionCustom,-180,y)
    e.set_editor_property("code",code);e.set_editor_property("output_type",typ)
    inputs=[]
    for name,node,out in nodes:
        i=unreal.CustomInput();i.set_editor_property("input_name",name);inputs.append(i)
    e.set_editor_property("inputs",inputs)
    for name,node,out in nodes:assert LIB.connect_material_expressions(node,out,e,name)
    return e
def make(asset,tag):
    color=tex(asset,"Diffuse","T_"+tag+"_Albedo")
    normal=tex(asset,"nor_dx","T_"+tag+"_Normal")
    rough=tex(asset,"Rough","T_"+tag+"_Roughness")
    name="M_EbruPhoto"+tag
    if unreal.EditorAssetLibrary.does_asset_exist(DIR+"/"+name):
        unreal.log("EBRU_PHOTO_ALREADY_EXISTS "+name);return
    m=TOOLS.create_asset(name,DIR,unreal.Material,unreal.MaterialFactoryNew())
    c=sample(m,"PhotoAlbedo",color,unreal.MaterialSamplerType.SAMPLERTYPE_COLOR,0)
    n=sample(m,"PhotoNormal",normal,unreal.MaterialSamplerType.SAMPLERTYPE_NORMAL,260)
    r=sample(m,"PhotoRoughness",rough,unreal.MaterialSamplerType.SAMPLERTYPE_LINEAR_COLOR,500)
    tint=expr(m,unreal.MaterialExpressionVectorParameter,-600,150)
    tint.set_editor_property("parameter_name","Tint");tint.set_editor_property("default_value",unreal.LinearColor(1,1,1,1))
    override=expr(m,unreal.MaterialExpressionScalarParameter,-600,700)
    override.set_editor_property("parameter_name","Roughness");override.set_editor_property("default_value",0.45)
    base=custom(m,"return Color*lerp(float3(1,1,1),Tint.rgb,0.18);",[("Color",c,"RGB"),("Tint",tint,"")],unreal.CustomMaterialOutputType.CMOT_FLOAT3,0)
    mixing=custom(m,"return saturate(lerp(Photo,Override,0.20));",[("Photo",r,"R"),("Override",override,"")],unreal.CustomMaterialOutputType.CMOT_FLOAT1,450)
    assert LIB.connect_material_property(base,"",unreal.MaterialProperty.MP_BASE_COLOR)
    assert LIB.connect_material_property(n,"RGB",unreal.MaterialProperty.MP_NORMAL)
    assert LIB.connect_material_property(mixing,"",unreal.MaterialProperty.MP_ROUGHNESS)
    LIB.layout_material_expressions(m)
    assert unreal.EditorAssetLibrary.save_loaded_asset(m,only_if_is_dirty=False)
    unreal.log("EBRU_PHOTO_MATERIAL "+m.get_path_name())

make("wood_table_001","Table")
make("dark_wood","Dark")
unreal.log("EBRU_PHOTO_IMPORT_COMPLETE")
