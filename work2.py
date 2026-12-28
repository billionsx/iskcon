"""Полные мастера серий и рабочие листы встреч с Мадана Гопалом (Белпукур)."""
import json, os, subprocess, sys, urllib.request, hashlib, boto3
from pathlib import Path
CODES={1:'DhPRzD7JcT1',2:'DhPUuChsCk5',3:'DhPVNleB2PY',4:'DhQczcsvdWm',5:'DhSI1LWTSMc',6:'DhUN6UCBrCR',7:'DhW7wrlPpKQ',8:'DhbBXCGBa_4',9:'DhcwESmh_Aa'}
n=int(sys.argv[1]); out=Path('/tmp/o'); out.mkdir(exist_ok=True); f=f'/tmp/{n}.mp4'
tok=os.environ['CLOUDFLARE_API_TOKEN']; acc=os.environ['CLOUDFLARE_ACCOUNT_ID']
r=urllib.request.Request('https://api.cloudflare.com/client/v4/user/tokens/verify',headers={'Authorization':'Bearer '+tok})
tid=json.load(urllib.request.urlopen(r))['result']['id']
s3=boto3.client('s3',endpoint_url=f'https://{acc}.r2.cloudflarestorage.com',region_name='auto',aws_access_key_id=tid,aws_secret_access_key=hashlib.sha256(tok.encode()).hexdigest())
key=f'chronicle/ig-{CODES[n]}.mp4' if n<100 else f'chronicle/anudasa-{n}.mp4'
s3.download_file('mahabhava-media',key,f)
if n<100: os.rename(f,out/f'm{n}.mp4')
else:
    json.dump(json.loads(subprocess.check_output(['ffprobe','-v','error','-show_streams','-show_format','-of','json',f])),open(out/'probe.json','w'))
    subprocess.check_call(['ffmpeg','-y','-loglevel','error','-i',f,'-vf','fps=1/6,scale=320:-2,tile=8x6','-q:v','4',str(out/'sheet%02d.jpg')])
