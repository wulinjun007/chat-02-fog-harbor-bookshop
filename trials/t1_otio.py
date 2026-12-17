# T1：把 SD001 的 5 个镜头做成 OpenTimelineIO 时间线，WSG 编号写进每个片段的 metadata，写出 .otio 再读回
import json, subprocess, os, opentimelineio as otio
here=os.path.dirname(os.path.abspath(__file__))
R=json.loads(subprocess.check_output(["node","-e","const C=require('../lib/core.js'),D=require('../data/seed.js');process.stdout.write(JSON.stringify(C.parse(D)))"],cwd=here))
tl=otio.schema.Timeline(name="WSG-SD001 未署名的日记"); tr=otio.schema.Track(name="V1"); tl.tracks.append(tr)
for s in [x for x in R["shots"] if x["sd"]=="SD001"]:
    c=otio.schema.Clip(name="WSG-"+s["id"], source_range=otio.opentime.TimeRange(otio.opentime.RationalTime(0,24),otio.opentime.RationalTime(72,24)))
    c.metadata["wsg"]={"shot":"WSG-"+s["id"],"location":"WSG-"+s["loc"],"chars":["WSG-"+x for x in s["chars"]],"sound":"WSG-"+s["snd"]}
    tr.append(c)
os.makedirs(os.path.join(here,"out"),exist_ok=True); p=os.path.join(here,"out/SD001.otio"); otio.adapters.write_to_file(tl,p)
back=otio.adapters.read_from_file(p); clips=list(back.find_clips())
res={"ok": len(clips)==5 and clips[2].metadata["wsg"]["sound"]=="WSG-SND004" and abs(back.duration().to_seconds()-15.0)<1e-6,
     "clips":len(clips),"duration_s":back.duration().to_seconds(),"clip3_meta":{k:(list(v) if not isinstance(v,str) else v) for k,v in clips[2].metadata["wsg"].items()},"otio":otio.__version__,"file_bytes":os.path.getsize(p)}
json.dump(res,open(os.path.join(here,"t1_result.json"),"w"),ensure_ascii=False,indent=1); print(json.dumps(res,ensure_ascii=False))
