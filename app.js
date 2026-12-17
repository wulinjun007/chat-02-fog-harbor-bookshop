/* 雾山书港 · WSG 场记台 */
(function(){
var C=window.WSGCore, SEED=window.WSG_SEED, KEY="wsg-data-v1";
function load(){ try{ var s=localStorage.getItem(KEY); if(s) return JSON.parse(s); }catch(e){} return JSON.parse(JSON.stringify(SEED)); }
var D=load(), $=function(s){return document.querySelector(s);};
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;"}[c];});}
function save(){ try{localStorage.setItem(KEY,JSON.stringify(D));}catch(e){} }
var RN={K1:"编号格式",K2:"引用",K3:"自愿规则",K4:"未建档",K5:"说法不一",K6:"规则缺口",K7:"演员表/场景单",K8:"声音",K9:"缺分镜"};
function stats(r){ $("#ws-stats").innerHTML=Object.keys(r.counts).map(function(k){return "<span><b>"+r.counts[k]+"</b>"+k+"</span>";}).join("")+"<span class='"+(r.errors?"bad":"good")+"'><b>"+r.errors+"</b>处冲突</span><span><b>"+r.warns+"</b>条提醒</span>"; }
function issuesHTML(list){ return list.length? list.map(function(i){ return "<div class='iss "+(i.level==="错误"?"err":"warn")+"'><span class='tag'>"+i.rule+" "+RN[i.rule]+"</span><span class='iid'>WSG-"+esc(i.id)+"</span><p>"+esc(i.msg)+"</p><p class='fix'>改法："+esc(i.fix)+"</p></div>"; }).join("") : "<p class='ok'>没有问题。</p>"; }
function runCheck(){ var r=C.check(D); stats(r); var lv=$("#ck-level").value; $("#ck-list").innerHTML=issuesHTML(r.issues.filter(function(i){return lv==="all"||i.level===lv;})); return r; }
function renderReg(){ var R=C.parse(D), t=$("#rg-type").value, q=$("#rg-q").value.trim();
  var ids=R.order.filter(function(id){ var it=R.items[id]; return (t==="all"||it.type===t) && (!q || (id+it.name+it.desc+it.tags.join("")).indexOf(q.replace(/^WSG-/,""))>-1); });
  $("#rg-count").textContent=ids.length+" 条";
  $("#rg-list").innerHTML=ids.map(function(id){ var it=R.items[id]; return "<button class='card' data-id='"+id+"' data-type='"+it.type+"'><span class='cid'>WSG-"+id+"</span><b>"+esc(it.name)+"</b><span class='cd'>"+esc(it.desc.slice(0,46))+(it.desc.length>46?"…":"")+"</span></button>"; }).join("");
  [].forEach.call(document.querySelectorAll("#rg-list .card"),function(b){ b.onclick=function(){ showDetail(b.dataset.id); }; }); }
function showDetail(id){ var R=C.parse(D), it=R.items[id], u=C.usedBy(D,id);
  $("#rg-detail").innerHTML="<h4>WSG-"+id+" · "+esc(it.name)+"</h4><p>"+esc(it.desc)+"</p>"+(it.refs.length?"<p><b>引用：</b><span class='ref-list'>"+it.refs.map(function(r){return "<a href='#' data-go='"+r+"'>WSG-"+r+"</a>";}).join("")+"</span></p>":"")+(function(){ var ui=u.filter(function(r){return R.items[r];}), us=u.filter(function(r){return !R.items[r];}); return "<p><b>被条目引用（"+ui.length+"）：</b>"+(ui.length?"<span class='ref-list'>"+ui.map(function(r){return "<a href='#' data-go='"+r+"'>WSG-"+r+"</a>";}).join("")+"</span>":"暂无")+"</p>"+(us.length?"<p><b>出现在镜头（"+us.length+"）：</b><span class='shots'>"+us.map(function(r){return "WSG-"+r;}).join(" ")+"</span></p>":""); })()+(it.tags.length?"<p><b>标签：</b>"+it.tags.map(esc).join("、")+"</p>":"");
  [].forEach.call(document.querySelectorAll("#rg-detail a[data-go]"),function(a){ a.onclick=function(e){ e.preventDefault(); showDetail(a.dataset.go); }; }); }
function shotText(){ return C.parse(D).shots.map(function(s){ return ["WSG-"+s.id,"WSG-"+s.loc,s.chars.map(function(c){return "WSG-"+c;}).join(","),"WSG-"+s.snd,s.desc].join(" | "); }).join("\n"); }
function checkShots(){ var lines=C.parseShotText($("#sb-text").value); var bad=lines.filter(function(l){return l.split("|").length<5;});
  if(bad.length){ $("#sb-out").innerHTML="<p class='msg'>有 "+bad.length+" 行不够 5 栏（镜号 | 场景 | 角色 | 声音 | 描述）："+esc(bad[0])+"</p>"; return; }
  var X=JSON.parse(JSON.stringify(D)); X.shots=lines; var r=C.check(X), mine=r.issues.filter(function(i){return /^SB/.test(i.id);});
  $("#sb-out").innerHTML="<p class='msg'>共 "+lines.length+" 个镜头，"+mine.filter(function(i){return i.level==="错误";}).length+" 处冲突，"+mine.filter(function(i){return i.level==="提醒";}).length+" 条提醒。</p>"+issuesHTML(mine);
  return {X:X,mine:mine}; }
function applyShots(){ var res=checkShots(); if(!res) return; D.shots=res.X.shots; save(); runCheck(); renderMatrix(); $("#sb-msg").textContent="已存入台账"; }
function renderMatrix(){ var m=C.matrix(D);
  $("#mx").innerHTML="<thead><tr><th>元素</th>"+m.cols.map(function(c){return "<th>WSG-"+c+"</th>";}).join("")+"<th>复用</th></tr></thead><tbody>"+m.rows.map(function(r){ return "<tr><td><b>WSG-"+r.id+"</b> "+esc(r.name)+"</td>"+m.cols.map(function(c){ var v=r.cells[c]; return "<td class='"+(v===""?"":typeof v==="number"?"hot":"dot")+"'>"+(v===""?"":v)+"</td>"; }).join("")+"<td><b>"+r.n+"</b></td></tr>"; }).join("")+"</tbody>"; }
function renderNext(){ var t=$("#nx-type").value, o=$("#nx-owner"); var R=C.parse(D);
  var need=(t==="A"||t==="SB"); $("#nx-owner-wrap").hidden=!need;
  if(need){ var pool=R.order.filter(function(id){ var ty=R.items[id].type; return t==="A"?(ty==="C"||ty==="L"):ty==="SD"; }); var cur=o.value; o.innerHTML=pool.map(function(id){return "<option value='"+id+"'>WSG-"+id+" "+esc(R.items[id].name)+"</option>";}).join(""); if(pool.indexOf(cur)>-1) o.value=cur; }
  var id=C.nextId(D,t,need?o.value:null); var name=$("#nx-name").value.trim();
  var dup=name? R.order.filter(function(x){ return R.items[x].name===name; }):[];
  $("#nx-out").innerHTML="<div class='big'>WSG-"+id+"</div>"+(dup.length?"<p class='msg'>注意：已有同名条目 "+dup.map(function(x){return "WSG-"+x;}).join("、")+"，确认不是同一个再登记。</p>":"")+"<p>登记行（复制到 data/seed.js）：</p><code>"+esc(t==="SB"?("\""+id+"|L001||SND001|"+(name||"镜头描述")+"\""):("\""+id+"|"+t+"|"+(name||"名称")+"|说明||\""))+"</code>";
  $("#nx-add").hidden=(t==="SB"||!name); $("#nx-add").dataset.id=id; }
function addItem(){ var id=$("#nx-add").dataset.id, t=$("#nx-type").value, name=$("#nx-name").value.trim(); if(!id||!name) return;
  var refs=(t==="A")?$("#nx-owner").value:""; D.items.push([id,t,name,"（待补说明）",refs,""].join("|")); save(); runCheck(); renderReg(); renderMatrix(); renderNext(); $("#nx-msg").textContent="已登记 WSG-"+id; }
function dl(name,text,type){ var a=document.createElement("a"); a.href=URL.createObjectURL(new Blob([text],{type:(type||"text/plain")+";charset=utf-8"})); a.download=name; a.click(); setTimeout(function(){URL.revokeObjectURL(a.href);},500); }
function fillSD(){ var R=C.parse(D); $("#ex-sd").innerHTML=R.order.filter(function(id){return R.items[id].type==="SD" && R.shots.some(function(s){return s.sd===id;});}).map(function(id){return "<option value='"+id+"'>WSG-"+id+" "+esc(R.items[id].name)+"</option>";}).join(""); $("#ex-out").value=C.toFountain(D,$("#ex-sd").value); }
function activateTab(b){ [].forEach.call(document.querySelectorAll(".ws-tabs button"),function(x){x.setAttribute("aria-selected",x===b?"true":"false"); x.tabIndex=x===b?0:-1;}); [].forEach.call(document.querySelectorAll(".ws-pane"),function(p){p.hidden=p.id!==b.dataset.pane;}); if(b.dataset.pane==="p-ex") fillSD(); }
function tabs(){ var btns=[].slice.call(document.querySelectorAll(".ws-tabs button"));
  btns.forEach(function(b,i){ b.onclick=function(){ activateTab(b); };
    b.onkeydown=function(e){ var k=e.key, n=null; if(k==="ArrowRight") n=btns[(i+1)%btns.length]; else if(k==="ArrowLeft") n=btns[(i-1+btns.length)%btns.length]; else if(k==="Home") n=btns[0]; else if(k==="End") n=btns[btns.length-1]; if(n){ e.preventDefault(); activateTab(n); n.focus(); } };
  });
  var sel=btns.filter(function(b){return b.getAttribute("aria-selected")==="true";})[0]||btns[0]; if(sel) btns.forEach(function(b){ b.tabIndex=b===sel?0:-1; }); }
function init(){ if(!C||!SEED) return; tabs(); runCheck(); renderReg(); showDetail("L001"); $("#sb-text").value=shotText(); renderMatrix(); renderNext();
  $("#ck-level").onchange=runCheck; $("#rg-type").onchange=renderReg; $("#rg-q").oninput=renderReg;
  $("#sb-check").onclick=checkShots; $("#sb-apply").onclick=applyShots;
  $("#sb-demo").onclick=function(){ $("#sb-text").value=shotText()+"\nWSG-SB003-01 | WSG-L003 | WSG-C002 | WSG-SND001 | 苏小禾在码头采访老周\nWSG-SB003-02 | WSG-L009 | WSG-C003 | WSG-SND002 | 苏小禾回到出租屋整理录音"; checkShots(); };
  $("#nx-type").onchange=renderNext; $("#nx-owner").onchange=renderNext; $("#nx-name").oninput=renderNext; $("#nx-add").onclick=addItem;
  $("#ex-sd").onchange=function(){ $("#ex-out").value=C.toFountain(D,this.value); };
  $("#ex-fountain").onclick=function(){ dl("WSG-"+$("#ex-sd").value+".fountain",$("#ex-out").value); };
  $("#ex-csv").onclick=function(){ dl("WSG-分镜表.csv","\ufeff"+C.toCSV(D),"text/csv"); };
  $("#ex-json").onclick=function(){ dl("WSG-台账-V"+D.meta.version+".json",JSON.stringify(D,null,1),"application/json"); };
  $("#ex-reset").onclick=function(){ if(!confirm("恢复成 V0.1.0 台账？本机修改会被覆盖。")) return; D=JSON.parse(JSON.stringify(SEED)); save(); runCheck(); renderReg(); $("#sb-text").value=shotText(); renderMatrix(); renderNext(); fillSD(); };
}
if(document.readyState!=="loading") init(); else document.addEventListener("DOMContentLoaded",init);
})();
