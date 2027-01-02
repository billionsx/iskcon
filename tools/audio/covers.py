import urllib.request,io,os
from PIL import Image,ImageDraw
IDS="""ct15-096 ct15-144 ct15-146 ct13-063 ct24-214 ct22-183 ct22-182 ct22-195 ct47-026 ct03-089 ct04-056 ct04-186 ct06-052 ct06-121 ct07-158 ct06-168 ct05-032 ct05-079 ct05-186 ct09-113 ct14-087 ct13-203
ct04-173 ct06-146 ct14-091 ct20-114 ct21-128 ct16-078 ct41-094 ct42-007 ct35-210 ct13-016 ct06-018 ct05-083 ct03-045 ct27-187 ct41-031
ct21-044 ct14-096 ct13-011 ct30-096 ct44-086 ct05-054 ct39-035 ct02-066 ct46-022 ct43-087
ct16-028 ct16-066 ct15-047 ct03-069 ct06-217 ct09-035 ct06-061 ct22-135 ct42-047 ct10-070 ct32-095 ct21-097 ct09-096
ct06-123 ct06-138 ct10-056 ct15-214 ct16-012 ct16-001 ct08-031 ct14-055 ct32-087 ct55-203
ct18-195 ct06-073 ct05-182 ct24-014 ct14-094""".split()
os.makedirs('out',exist_ok=True); ims=[]
for i in IDS:
    try:
        r=urllib.request.urlopen(urllib.request.Request(f'https://mahabhava.com/media/sp-archive/small/{i}.webp',headers={'User-Agent':'Mozilla/5.0'}),timeout=30).read()
        im=Image.open(io.BytesIO(r)).convert('RGB'); im.save(f'out/{i}.jpg',quality=90); ims.append((i,im))
    except Exception as e: print(i,e)
print(len(ims), ims[0][1].size if ims else '')
