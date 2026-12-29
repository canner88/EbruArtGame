from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
root=Path(__file__).resolve().parents[2]
dest=root/'PreUnreal/EbruAtlas-Web-Portable.zip'
with ZipFile(dest,'w',ZIP_DEFLATED,compresslevel=6) as z:
    for f in sorted((root/'web/dist').rglob('*')):
        if f.is_file(): z.write(f,'site/'+f.relative_to(root/'web/dist').as_posix())
    for f in sorted((root/'PreUnreal/portable-web').iterdir()):
        if f.is_file(): z.write(f,f.name)
    for name in ['README.md','ebru-contract.json','inventory-reference.json','handcraft-poses.json']:
        z.write(root/'PreUnreal'/name,'reference/'+name)
    z.write(root/'web/node_modules/three/LICENSE','licenses/THREE-LICENSE.txt')
print(dest.name,dest.stat().st_size,'bytes')
