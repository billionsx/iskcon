"""Кадры Мадана Гопала из Белпукура в полном размере (пост 925 в канале)."""
import json, os, subprocess, urllib.request, hashlib, boto3
from pathlib import Path
out=Path('/tmp/o'); out.mkdir(exist_ok=True); f='/tmp/v.mp4'
tok=os.environ['CLOUDFLARE_API_TOKEN']; acc=os.environ['CLOUDFLARE_ACCOUNT_ID']
r=urllib.request.Request('https://api.cloudflare.com/client/v4/user/tokens/verify',headers={'Authorization':'Bearer '+tok})
tid=json.load(urllib.request.urlopen(r))['result']['id']
s3=boto3.client('s3',endpoint_url=f'https://{acc}.r2.cloudflarestorage.com',region_name='auto',aws_access_key_id=tid,aws_secret_access_key=hashlib.sha256(tok.encode()).hexdigest())
s3.download_file('mahabhava-media','chronicle/anudasa-925.mp4',f)
for a,b in ((5,9),(134,166),(208,214),(228,264)):
    subprocess.check_call(['ffmpeg','-y','-loglevel','error','-ss',str(a),'-to',str(b),'-i',f,'-vf','fps=1','-q:v','2',str(out/f'g{a:03d}_%02d.jpg')])
