"""Серии @mahabhava 1–9 → рабочие копии и листы кадров. Мастера серий 8–9 кладутся рядом с прежними в хранилище."""
import json, os, subprocess, sys, urllib.request, hashlib, boto3
from pathlib import Path
CODES={1:'DhPRzD7JcT1',2:'DhPUuChsCk5',3:'DhPVNleB2PY',4:'DhQczcsvdWm',5:'DhSI1LWTSMc',6:'DhUN6UCBrCR',7:'DhW7wrlPpKQ',8:'DhbBXCGBa_4',9:'DhcwESmh_Aa'}
n=int(sys.argv[1]); code=CODES[n]; out=Path('/tmp/o'); out.mkdir(exist_ok=True); f=f'/tmp/{n}.mp4'
tok=os.environ['CLOUDFLARE_API_TOKEN']; acc=os.environ['CLOUDFLARE_ACCOUNT_ID']
r=urllib.request.Request('https://api.cloudflare.com/client/v4/user/tokens/verify',headers={'Authorization':'Bearer '+tok})
tid=json.load(urllib.request.urlopen(r))['result']['id']
s3=boto3.client('s3',endpoint_url=f'https://{acc}.r2.cloudflarestorage.com',region_name='auto',aws_access_key_id=tid,aws_secret_access_key=hashlib.sha256(tok.encode()).hexdigest())
B='mahabhava-media'; key=f'chronicle/ig-{code}.mp4'
try: s3.download_file(B,key,f); print('из хранилища')
except Exception as e:
    print('нет в хранилище:',str(e)[:80]); u=json.load(open('src.json'))[str(n)]['mp4']
    q=urllib.request.Request(u,headers={'User-Agent':'Mozilla/5.0'}); open(f,'wb').write(urllib.request.urlopen(q,timeout=120).read())
    s3.upload_file(f,B,key,ExtraArgs={'ContentType':'video/mp4','CacheControl':'public, max-age=31536000, immutable'})
info=json.loads(subprocess.check_output(['ffprobe','-v','error','-show_streams','-show_format','-of','json',f]))
json.dump(info,open(out/'probe.json','w'),indent=1)
subprocess.check_call(['ffmpeg','-y','-loglevel','error','-i',f,'-vf','scale=540:-2','-c:v','libx264','-crf','27','-preset','slow','-c:a','aac','-b:a','64k',str(out/f'ep{n}.mp4')])
if n==1:
    p=s3.get_paginator('list_objects_v2'); L=[(o['Key'],o['Size']) for pre in ('chronicle/','guests/','sp/','site/','loops/','dhama/') for g in p.paginate(Bucket=B,Prefix=pre) for o in g.get('Contents',[])]
    json.dump(L,open(out/'r2.json','w'))
