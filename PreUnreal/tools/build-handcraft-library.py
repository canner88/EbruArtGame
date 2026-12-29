"""Offline MIT Handcraft source pose sampler; no render or game-engine changes."""
import bpy, json, sys, hashlib, math
from pathlib import Path

root=Path(__file__).resolve().parents[2]
assets=root/"Unreal"/"Plugins"/"Handcraft"/"SourceArt"
out=root/"PreUnreal"/"handcraft-poses.json"
gestures=("Stylus","Pinch","RollGrip","TakeHold","LeaveHold","Flick","Fan","Press")
def reset_import(path):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.fbx(filepath=str(path))
    rigs=[o for o in bpy.context.scene.objects if o.type=="ARMATURE"]
    if len(rigs)!=1: raise ValueError("Expected one armature in "+path.name)
    return rigs[0]
def vec(value):
    x=[round(float(v),7) for v in value]
    if not all(map(math.isfinite,x)): raise ValueError("Non-finite data")
    return x
def digest(path): return hashlib.sha256(path.read_bytes()).hexdigest()
reference=assets/"ReferenceHands.fbx"
rig=reset_import(reference)
skeleton={"source":"ReferenceHands.fbx","sha256":digest(reference),"worldMatrix":[vec(row) for row in rig.matrix_world],
          "bones":[{"name":b.name,"parent":b.parent.name if b.parent else None,"head":vec(b.head_local),"tail":vec(b.tail_local),
                    "restMatrix":[vec(row) for row in b.matrix_local]} for b in rig.data.bones]}
clips=[]
for gesture in gestures:
    for side in ("l","r"):
        for layer in ("Fingers","Wrist"):
            name=f"{gesture}_{side}"+("_wrist" if layer=="Wrist" else "")+".fbx"
            file=assets/layer/name
            rig=reset_import(file)
            action=rig.animation_data.action if rig.animation_data else None
            if action is None: raise ValueError("Animation missing in "+name)
            start,end=map(float,action.frame_range)
            if not(math.isfinite(start) and math.isfinite(end) and end>=start): raise ValueError("Invalid frames")
            fps=bpy.context.scene.render.fps/bpy.context.scene.render.fps_base
            samples=[]
            bones=[b for b in rig.pose.bones if b.name.endswith("_"+side) and (layer=="Fingers" or b.name.startswith(("lowerarm_","hand_")))]
            if not bones: raise ValueError("Relevant bones missing")
            for j in range(13):
                f=start+(end-start)*j/12
                bpy.context.scene.frame_set(math.floor(f),subframe=f-math.floor(f))
                bpy.context.view_layer.update()
                samples.append({"t":round(j/12,6),"bones":{b.name:{"qWXYZ":vec(b.matrix_basis.to_quaternion()),"translation":vec(b.matrix_basis.to_translation())} for b in bones}})
            clips.append({"gesture":gesture,"side":side,"layer":layer.lower(),"source":layer+"/"+name,"sha256":digest(file),"durationSeconds":round((end-start)/fps,6),"sourceFps":fps,"samples":samples})
            print("POSE "+layer+"/"+name,flush=True)
data={"schemaVersion":1,"sourceLicense":"MIT, Copyright 2026 Kevin Ngo; see Unreal/Plugins/Handcraft/LICENSE and NOTICE",
      "space":"Blender FBX-imported armature local bind space; qWXYZ; translations in imported rig units; worldMatrix converts to Blender world. Resample for target rig and contact, not ready-made human skin.",
      "skeleton":skeleton,"clips":clips}
out.write_text(json.dumps(data,ensure_ascii=False,separators=(",",":")),encoding="utf-8")
print(f"HANDCRAFT_LIBRARY bones={len(skeleton['bones'])} clips={len(clips)} bytes={out.stat().st_size}",flush=True)