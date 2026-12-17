#!/bin/bash
# T2：台账导出的 Fountain 交给 screenplain 转 HTML 和 FDX（Final Draft）
cd "$(dirname "$0")"; mkdir -p out
node -e 'const C=require("../lib/core.js"),D=require("../data/seed.js");require("fs").writeFileSync("out/SD002.fountain",C.toFountain(D,"SD002"))'
. .venv/bin/activate
screenplain --format html out/SD002.fountain out/SD002.html && screenplain --format fdx out/SD002.fountain out/SD002.fdx
H=$(python3 -c "import html;t=html.unescape(open('out/SD002.html').read());print(t.count('旧港码头')+t.count('记忆之页书店'))"); F=$(grep -o '<Paragraph Type="Scene Heading">' out/SD002.fdx | wc -l)
python3 -c "import json;r={'ok':$H>0 and $F==3,'html_hits':$H,'fdx_scene_headings':$F,'html_bytes':$(wc -c <out/SD002.html),'fdx_bytes':$(wc -c <out/SD002.fdx)};json.dump(r,open('t2_result.json','w'),ensure_ascii=False);print(json.dumps(r))"
