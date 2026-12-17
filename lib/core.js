/* 雾山书港 WSG 台账核心（浏览器与 Node 共用）MIT */
(function(g){
var TYPES={W:"世界设定",C:"角色",L:"场景",SND:"声音",A:"资产",SP:"故事提案",SD:"短剧",SB:"分镜"};
var FMT={W:/^W\d{3}$/,C:/^C\d{3}$/,L:/^L\d{3}$/,SND:/^SND\d{3}$/,A:/^A-(C|L)\d{3}-\d{2}$/,SP:/^SP\d{3}$/,SD:/^SD\d{3}$/,SB:/^SB\d{3}-\d{2}$/};
function parse(D){ var R={items:{},order:[],dup:[],shots:[],facts:[]};
  (D.items||[]).forEach(function(l){ var a=l.split("|"); var it={id:a[0],type:a[1],name:a[2],desc:a[3]||"",refs:a[4]?a[4].split(","):[],tags:a[5]?a[5].split(","):[]}; if(R.items[it.id]) R.dup.push(it.id); R.items[it.id]=it; R.order.push(it.id); });
  (D.shots||[]).forEach(function(l){ var a=l.split("|"); R.shots.push({id:a[0],loc:a[1],chars:a[2]?a[2].split(","):[],snd:a[3],desc:a[4]||"",sd:"SD"+a[0].slice(2,5),added:/^\[补\]/.test(a[4]||"")}); });
  (D.facts||[]).forEach(function(l){ var a=l.split("|"); R.facts.push({s:a[0],k:a[1],v:a[2],src:a[3]}); });
  return R; }
function full(id){ return "WSG-"+id; }
function check(D){ var R=parse(D), out=[]; function add(rule,level,id,msg,fix){ out.push({rule:rule,level:level,id:id,msg:msg,fix:fix}); }
  R.dup.forEach(function(id){ add("K1","错误",id,full(id)+" 编号重复","后登记的那条换下一个空号"); });
  R.order.forEach(function(id){ var it=R.items[id];
    if(!FMT[it.type]) add("K1","错误",id,full(id)+" 类型 "+it.type+" 不在编号规则里","类型只能是 "+Object.keys(TYPES).join("/"));
    else if(!FMT[it.type].test(id)) add("K1",it.tags.indexOf("旧格式")>-1?"提醒":"错误",id,full(id)+" 不符合 "+TYPES[it.type]+"编号格式"+(it.type==="A"?"（统一为 WSG-A-C001-01 这种「归属-序号」写法）":""),it.type==="A"?"对话里同时出现了 WSG-A001 和 WSG-A-L001-01 两种写法，建议只保留后者，旧号做映射":"改成规定格式");
    it.refs.forEach(function(r){ if(!R.items[r]) add("K2","错误",id,full(id)+" 引用了不存在的 "+full(r),"先登记 "+full(r)+"，或删掉引用"); });
    if(it.tags.indexOf("未经同意")>-1 && it.tags.indexOf("记忆交换")>-1) add("K3","错误",id,full(id)+"「"+it.name+"」是未经对方同意的记忆存取，违反 WSG-W004「须双方自愿」","二选一：改剧情（奶奶知情并同意），或修改 W004，写明「自愿」的例外和代价");
    it.tags.filter(function(t){return t.indexOf("未建档:")===0;}).forEach(function(t){ add("K4","提醒",id,full(id)+" 出现未建档角色「"+t.slice(4)+"」","要复用就登记为新角色（下一个空号见「新编号」），一次性路人可不建档"); });
  });
  var fk={}; R.facts.forEach(function(f){ var k=f.s+"|"+f.k; (fk[k]=fk[k]||[]).push(f); });
  Object.keys(fk).forEach(function(k){ var vs={}; fk[k].forEach(function(f){ vs[f.v]=(vs[f.v]||[]).concat(f.src); }); if(Object.keys(vs).length>1){ var p=k.split("|"); add("K5","错误",p[0],full(p[0])+"「"+p[1]+"」有 "+Object.keys(vs).length+" 种说法："+Object.keys(vs).map(function(v){return "「"+v+"」("+vs[v].map(full).join("、")+")";}).join(" / "),"定一个说法写回角色档案，其余出处统一改掉"); } });
  var mem=R.order.filter(function(id){ return R.items[id].tags.indexOf("记忆交换")>-1; });
  if(mem.length && !/存放.*代价|代价.*存放/.test((R.items.W004||{}).desc||"")) add("K6","提醒","W004","W004 只写了「读取」的代价，没写「存放」的代价；"+mem.length+" 个提案涉及存放或交换（"+mem.map(full).join("、")+"）","给「存放」补一条代价规则，否则存记忆变成零成本，冲突会塌");
  var sds={}; R.order.forEach(function(id){ if(R.items[id].type==="SD") sds[id]=R.items[id]; });
  R.shots.forEach(function(s){ var sd=sds[s.sd];
    if(!FMT.SB.test(s.id)) add("K1","错误",s.id,full(s.id)+" 镜号格式不对","写成 SB短剧号-两位镜头序号");
    if(!sd){ add("K2","错误",s.id,full(s.id)+" 对应的 "+full(s.sd)+" 不存在","先登记短剧"); return; }
    if(!R.items[s.loc]) add("K2","错误",s.id,full(s.id)+" 的场景 "+full(s.loc)+" 不存在","改成已登记场景");
    else if(sd.refs.indexOf(s.loc)<0) add("K7","提醒",s.id,full(s.id)+" 用了 "+full(s.loc)+"，但 "+full(s.sd)+" 的场景清单里没有它","把场景加进短剧清单，方便统计复用");
    s.chars.forEach(function(c){ if(!R.items[c]) add("K2","错误",s.id,full(s.id)+" 的角色 "+full(c)+" 不存在","先建档"); else if(sd.refs.indexOf(c)<0) add("K7","错误",s.id,full(s.id)+" 出现 "+R.items[c].name+"，但不在 "+full(s.sd)+" 的演员表里","加进演员表，或换人"); });
    var L=R.items[s.loc], snd=R.items[s.snd];
    if(!snd) add("K2","错误",s.id,full(s.id)+" 的声音 "+full(s.snd)+" 不存在","用 SND001–005 或登记新声音");
    else if(L && L.refs.indexOf(s.snd)<0 && snd.tags.indexOf("叠加层")<0) add("K8","提醒",s.id,full(s.id)+" 在 "+L.name+" 用了 "+snd.name+"（"+full(s.snd)+"），与场景默认声音 "+L.refs.filter(function(r){return /^SND/.test(r);}).map(full).join("")+" 不一致","确认是有意转场；否则换回场景默认声音");
  });
  Object.keys(sds).forEach(function(id){ if(!R.shots.some(function(s){return s.sd===id;})) add("K9","提醒",id,full(id)+"「"+sds[id].name+"」还没有分镜","按 SB"+id.slice(2)+"-01 起写分镜"); });
  return { reg:R, issues:out, errors:out.filter(function(x){return x.level==="错误";}).length, warns:out.filter(function(x){return x.level==="提醒";}).length,
    counts:(function(){ var c={}; R.order.forEach(function(id){ var t=TYPES[R.items[id].type]||"?"; c[t]=(c[t]||0)+1; }); c["分镜"]=R.shots.length; return c; })() };
}
function nextId(D,type,owner){ var R=parse(D), max=0;
  if(type==="A"){ if(!owner||!R.items[owner]) return ""; R.order.forEach(function(id){ var m=id.match(/^A-(\w+)-(\d{2})$/); if(m&&m[1]===owner) max=Math.max(max,+m[2]); }); return "A-"+owner+"-"+String(max+1).padStart(2,"0"); }
  if(type==="SB"){ if(!owner||!R.items[owner]) return ""; R.shots.forEach(function(s){ if(s.sd===owner) max=Math.max(max,+s.id.slice(6)); }); return "SB"+owner.slice(2)+"-"+String(max+1).padStart(2,"0"); }
  R.order.forEach(function(id){ if(R.items[id].type===type){ var m=id.match(/(\d{3})/); if(m&&FMT[type].test(id)) max=Math.max(max,+m[1]); } }); return type+String(max+1).padStart(3,"0"); }
function usedBy(D,id){ var R=parse(D), u=[]; R.order.forEach(function(x){ if(R.items[x].refs.indexOf(id)>-1) u.push(x); }); R.shots.forEach(function(s){ if(s.loc===id||s.snd===id||s.chars.indexOf(id)>-1) u.push(s.id); }); return u; }
function matrix(D){ var R=parse(D), sdIds=R.order.filter(function(id){return R.items[id].type==="SD";}), rows=[];
  R.order.filter(function(id){ return /^(C|L|SND)$/.test(R.items[id].type); }).forEach(function(id){ var row={id:id,name:R.items[id].name,cells:{},n:0};
    sdIds.forEach(function(sd){ var inRef=R.items[sd].refs.indexOf(id)>-1, inShot=R.shots.filter(function(s){ return s.sd===sd&&(s.loc===id||s.snd===id||s.chars.indexOf(id)>-1); }).length; var v=inShot||(inRef?"·":""); row.cells[sd]=v; if(v) row.n++; }); rows.push(row); });
  return { cols:sdIds, rows:rows }; }
function parseShotText(txt){ return txt.split(/\n/).map(function(l){return l.trim();}).filter(Boolean).map(function(l){ return l.split(/\s*[|｜]\s*/).map(function(x){return x.replace(/^WSG-/,"").replace(/，/g,",").replace(/,\s*WSG-/g,",");}).join("|"); }); }
function toCSV(D){ var R=parse(D); return ["镜号,短剧,场景,角色,声音,描述"].concat(R.shots.map(function(s){ return [full(s.id),full(s.sd),full(s.loc),s.chars.map(full).join(" "),full(s.snd),'"'+s.desc.replace(/"/g,'""')+'"'].join(","); })).join("\n"); }
function toFountain(D,sd){ var R=parse(D), it=R.items[sd]; if(!it) return ""; var L=["Title: "+it.name+"（"+full(sd)+"）","Credit: 雾山书港 WSG","",""]; var last="";
  R.shots.filter(function(s){return s.sd===sd;}).forEach(function(s){ var loc=R.items[s.loc]; if(s.loc!==last){ L.push((loc&&loc.tags.indexOf("外景")>-1?"EXT. ":"INT. ")+(loc?loc.name:s.loc)); L.push(""); last=s.loc; }
    L.push("["+"["+full(s.id)+" · "+full(s.snd)+"]"+"]"); L.push(s.desc.replace(/^\[补\]\s*/,"")); L.push(""); });
  return L.join("\n"); }
var API={TYPES:TYPES,FMT:FMT,parse:parse,check:check,nextId:nextId,usedBy:usedBy,matrix:matrix,parseShotText:parseShotText,toCSV:toCSV,toFountain:toFountain,full:full};
if(typeof module!=="undefined") module.exports=API; else g.WSGCore=API;
})(typeof window!=="undefined"?window:globalThis);
