/* 雾山书港 WSG · 页面交互与可视化（零依赖） */
(function(){
"use strict";
var $=function(s,c){return (c||document).querySelector(s);};
var $$=function(s,c){return [].slice.call((c||document).querySelectorAll(s));};
function esc(s){return String(s==null?"":s).replace(/[&<>"]/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;"}[c];});}
var reduce=window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches;
var SEED=window.WSG_SEED, C=window.WSGCore;

/* 1. 顶栏状态 + 阅读进度 */
(function(){
  var bar=$("#scroll-bar"), top=$("#topbar");
  if(!bar||!top) return;
  var raf=0;
  function onScroll(){
    raf=0;
    var y=window.scrollY||document.documentElement.scrollTop||0;
    var h=document.documentElement.scrollHeight-window.innerHeight;
    var p=h>0?Math.min(1,Math.max(0,y/h)):0;
    bar.style.transform="scaleX("+p+")";
    top.classList.toggle("is-scrolled", y>18);
  }
  window.addEventListener("scroll",function(){ if(!raf) raf=requestAnimationFrame(onScroll); },{passive:true});
  onScroll();
})();

/* 2. 导航高亮（章节进入视口中段时） */
(function(){
  var links=$$(".nav a[href^='#']");
  if(!links.length||!("IntersectionObserver" in window)) return;
  var map={};
  links.forEach(function(a){ map[a.getAttribute("href").slice(1)]=a; });
  var targets=Object.keys(map).map(function(id){return document.getElementById(id);}).filter(Boolean);
  var io=new IntersectionObserver(function(entries){
    entries.forEach(function(en){
      if(en.isIntersecting){
        links.forEach(function(a){ a.classList.remove("is-active"); a.removeAttribute("aria-current"); });
        var a=map[en.target.id];
        if(a){ a.classList.add("is-active"); a.setAttribute("aria-current","true"); }
      }
    });
  },{rootMargin:"-38% 0px -55% 0px",threshold:0});
  targets.forEach(function(t){ io.observe(t); });
  var hero=new IntersectionObserver(function(entries){
    if(entries[0].isIntersecting){ links.forEach(function(a){ a.classList.remove("is-active"); a.removeAttribute("aria-current"); }); }
  },{rootMargin:"-20% 0px -60% 0px"});
  var top=document.getElementById("top"); if(top) hero.observe(top);
})();

/* 3. 滚动显现 */
(function(){
  var els=$$(".reveal");
  if(!els.length) return;
  if(reduce||!("IntersectionObserver" in window)){ els.forEach(function(e){ e.classList.add("in"); }); return; }
  var io=new IntersectionObserver(function(entries){
    entries.forEach(function(en){ if(en.isIntersecting){ en.target.classList.add("in"); io.unobserve(en.target); } });
  },{rootMargin:"0px 0px -8% 0px",threshold:0.08});
  els.forEach(function(e){ io.observe(e); });
})();

/* 4. 数字滚动 */
(function(){
  var els=$$(".count[data-to]");
  if(!els.length) return;
  function run(el){
    var to=parseInt(el.getAttribute("data-to"),10)||0;
    if(reduce){ el.textContent=String(to); return; }
    var t0=null, dur=900;
    function step(ts){
      if(!t0) t0=ts;
      var p=Math.min(1,(ts-t0)/dur), e=1-Math.pow(1-p,3);
      el.textContent=String(Math.round(to*e));
      if(p<1) requestAnimationFrame(step); else el.textContent=String(to);
    }
    requestAnimationFrame(step);
  }
  if(!("IntersectionObserver" in window)){ els.forEach(run); return; }
  els.forEach(function(e){ if(!reduce) e.textContent="0"; });
  var io=new IntersectionObserver(function(entries){
    entries.forEach(function(en){ if(en.isIntersecting){ run(en.target); io.unobserve(en.target); } });
  },{threshold:0.4});
  els.forEach(function(e){ io.observe(e); });
})();

/* 5. 声音波形 */
(function(){
  var patterns={
    s1:[35,60,80,45,70,90,55,40,75,95,60,45,85,70,50,90,65,40,72,55],
    s2:[25,45,65,85,55,35,50,80,95,70,40,30,60,85,55,45,75,90,50,35],
    s3:[70,55,40,65,85,95,60,45,35,55,75,90,65,50,40,70,85,60,45,30],
    s4:[25,18,22,40,62,30,20,25,18,22,40,62,30,20,25,18,22,40,62,25],
    s5:[20,28,24,32,22,26,30,24,20,28,25,32,22,26,24,30,22,25,28,20]
  };
  $$(".wave").forEach(function(w){
    var p=patterns[w.getAttribute("data-wave")];
    if(!p) return;
    w.innerHTML=p.map(function(h,i){ return "<i style='height:"+h+"%;transition-delay:"+(i*16)+"ms'></i>"; }).join("");
  });
})();

/* 6. 世界地图：地点档案 */
(function(){
  if(!SEED||!C) return;
  var pins=$$(".map-pin"), detail=$("#map-detail"), mapWrap=$(".map-wrap");
  if(!pins.length||!detail) return;
  var R=C.parse(SEED);
  function show(id){
    var it=R.items[id]; if(!it) return;
    var activePin=null;
    pins.forEach(function(p){
      var on=p.getAttribute("data-loc")===id;
      if(on) activePin=p;
      p.classList.toggle("is-active",on);
      p.setAttribute("aria-pressed",on?"true":"false");
    });
    if(activePin&&mapWrap&&mapWrap.scrollWidth>mapWrap.clientWidth+4){
      var pr=activePin.getBoundingClientRect(), wr=mapWrap.getBoundingClientRect();
      if(pr.left<wr.left+24||pr.right>wr.right-24){
        mapWrap.scrollTo({left:mapWrap.scrollLeft+(pr.left-wr.left)-wr.width*0.34,behavior:reduce?"auto":"smooth"});
      }
    }
    var sndRef=it.refs.filter(function(r){return /^SND/.test(r);})[0];
    var snd=sndRef?R.items[sndRef]:null;
    var sds=R.order.filter(function(x){ return R.items[x].type==="SD" && R.items[x].refs.indexOf(id)>-1; });
    detail.innerHTML=
      "<div class='md-main'><div class='md-title'><span class='chip t-L'>WSG-"+esc(id)+"</span><h4>"+esc(it.name)+"</h4></div><p>"+esc(it.desc)+"</p></div>"+
      "<dl class='md-facts'>"+
        "<div><dt class='k'>默认声音</dt><dd>"+(snd?"<span class='chip t-SND'>WSG-"+esc(sndRef)+"</span> "+esc(snd.name):"—")+"</dd></div>"+
        "<div><dt class='k'>出现在短剧</dt><dd>"+sds.length+" 部"+(sds.length?"<span class='md-sds'>"+sds.map(function(s){return esc(s);}).join(" ")+"</span>":"")+"</dd></div>"+
      "</dl>";
  }
  pins.forEach(function(p){
    var id=p.getAttribute("data-loc");
    p.setAttribute("aria-pressed", p.classList.contains("is-active")?"true":"false");
    p.addEventListener("click",function(){ show(id); });
    p.addEventListener("keydown",function(e){ if(e.key==="Enter"||e.key===" "){ e.preventDefault(); show(id); } });
  });
  show("L001");
})();

/* 7. 编号解剖 */
(function(){
  if(!SEED||!C) return;
  var tabs=$$(".type-tab"), disp=$("#id-display"), info=$("#anatomy-info");
  if(!tabs.length||!disp||!info) return;
  var R=C.parse(SEED);
  var SAMPLE={W:"W004",C:"C001",L:"L001",SND:"SND004",A:"A-C001-01",SP:"SP004",SD:"SD002",SB:"SB001-03"};
  var DASH="<span class='id-dash' aria-hidden='true'>-</span>";
  function seg(text,label,cls,type){ return "<span class='id-seg "+(cls||"")+"'"+(type?" style='--tc:var(--chip-"+type+")'":"")+"><b>"+esc(text)+"</b><small>"+esc(label)+"</small></span>"; }
  function render(type){
    tabs.forEach(function(t){ var on=t.getAttribute("data-type")===type; t.classList.toggle("is-active",on); t.setAttribute("aria-pressed",on?"true":"false"); });
    var id=SAMPLE[type]; if(!id) return;
    var tname=(C.TYPES[type]||type);
    var segs=[];
    if(type==="SB"){
      var s=R.shots.filter(function(x){return x.id===id;})[0];
      segs.push(seg("WSG","项目前缀","s-pre"));
      segs.push(seg("SB","分镜","s-type",type));
      segs.push(seg(id.slice(2,5),"短剧号","s-num"));
      segs.push(seg(id.slice(6),"镜头号","s-num"));
      var loc=R.items[s.loc], snd=R.items[s.snd], sd=R.items["SD"+id.slice(2,5)];
      disp.innerHTML=segs.join(DASH);
      info.innerHTML="<h4>"+esc(id)+" · "+esc(s.desc.replace(/^\[补\]\s*/,""))+"</h4><p>场景 <code>WSG-"+esc(s.loc)+"</code> "+esc(loc?loc.name:"")+" · 声音 <code>WSG-"+esc(s.snd)+"</code> "+esc(snd?snd.name:"")+(s.chars.length?" · 角色 "+s.chars.map(function(c){return "<code>WSG-"+esc(c)+"</code> "+esc(R.items[c]?R.items[c].name:"");}).join("、"):"")+"</p><p class='anatomy-meta'>属于 <code>WSG-"+esc(s.sd)+"</code> "+esc(sd?sd.name:"")+" · 格式：SB + 短剧号 + 两位镜头号</p>";
      return;
    }
    var it=R.items[id]; if(!it) return;
    var parts=id.split("-");
    segs.push(seg("WSG","项目前缀","s-pre"));
    if(type==="A"){
      segs.push(seg("A","资产","s-type",type));
      segs.push(seg(parts[1],"归属 "+parts[1],"s-num"));
      segs.push(seg(parts[2],"两位序号","s-num"));
    }else{
      segs.push(seg(parts[0],"类型","s-type",type));
      segs.push(seg(parts[1],"顺序号","s-num"));
    }
    disp.innerHTML=segs.join(DASH);
    var next=C.nextId(SEED,type,type==="A"?"C001":null);
    var used=C.usedBy(SEED,id);
    var meta="下一个空号 <code>WSG-"+esc(next)+"</code>"+(used.length?" · 被 "+used.length+" 处引用":" · 暂未被直接引用");
    info.innerHTML="<h4>"+esc(id)+" · "+esc(it.name)+"</h4><p>"+esc(it.desc)+"</p><p class='anatomy-meta'>"+meta+"</p>";
  }
  tabs.forEach(function(t){ t.addEventListener("click",function(){ render(t.getAttribute("data-type")); }); });
  render("W");
})();

/* 8. 仓库调研：分类 + 排行图 */
(function(){
  var repos=window.WSG_REPOS||[];
  var chart=$("#repo-chart"), cats=$("#repo-cats");
  if(!repos.length||!chart) return;
  if(cats){
    var order=["制作管线","剧本与分镜","剪辑与时间线","声音","生成与视频"];
    var colors=["var(--c-fit)","var(--c-run)","var(--c-col)","#c7a6d6","#e89a7a"];
    var groups={};
    repos.forEach(function(r){ (groups[r.cat]=groups[r.cat]||[]).push(r); });
    cats.innerHTML=order.filter(function(c){return groups[c];}).map(function(c,i){
      var list=groups[c], avg=Math.round(list.reduce(function(s,r){return s+r.total;},0)/list.length);
      var top=list.slice().sort(function(a,b){return b.total-a.total;})[0];
      return "<div class='cat'><div class='cat-name'><span>"+esc(c)+"</span><em>"+list.length+" 个</em></div>"+
        "<div class='cat-avg'><b>"+avg+"</b><small>均分 / 100</small></div>"+
        "<div class='cat-bar' aria-hidden='true'><i style='--w:"+avg+"%;--c:"+colors[i%colors.length]+"'></i></div>"+
        "<div class='cat-top'>最高："+esc(top.name.split("/").pop())+" "+top.total+"</div></div>";
    }).join("");
  }
  function stCls(s){ return s==="实测通过"?"st-ok":s==="实测受限"?"st-warn":"st-neutral"; }
  chart.innerHTML=repos.slice().sort(function(a,b){return a.rank-b.rank;}).map(function(r){
    var segs=[["fit",r.fit,"var(--c-fit)"],["col",r.col,"var(--c-col)"],["run",r.run,"var(--c-run)"],["mt",r.mt,"var(--c-mt)"]].map(function(s,i){
      return "<i style='--w:"+s[1]+"%;--c:"+s[2]+";--i:"+i+"'></i>";
    }).join("");
    return "<details class='repo-row'>"+
      "<summary aria-label='"+esc(r.name+"，总分 "+r.total+"，"+r.status)+"'>"+
        "<span class='rr-rank'>"+String(r.rank).padStart(2,"0")+"</span>"+
        "<span class='rr-name'>"+esc(r.name)+"</span>"+
        "<span class='rr-bar' aria-hidden='true'>"+segs+"</span>"+
        "<span class='rr-total'>"+r.total+"</span>"+
        "<span class='rr-caret' aria-hidden='true'></span>"+
      "</summary>"+
      "<div class='rr-body'>"+
        "<p><b>可移植机制</b> "+esc(r.mech)+"</p>"+
        "<p><b>记录</b> "+esc(r.note)+"</p>"+
        "<p class='rr-meta'><span class='chip t-SP'>"+esc(r.cat)+"</span><span class='st "+stCls(r.status)+"'>"+esc(r.status)+"</span><span>★ "+Number(r.stars).toLocaleString("en-US")+"</span><span>"+esc(r.lic)+"</span><span>"+esc(r.sha)+" · "+esc(r.date)+"</span><a href='https://github.com/"+esc(r.name)+"' target='_blank' rel='noopener'>打开仓库 ↗</a></p>"+
      "</div>"+
    "</details>";
  }).join("");
})();

/* 9. 风险筛选 */
(function(){
  var chips=$$(".filter-chip"), cards=$$("#risk-grid .risk-card"), count=$("#risk-count");
  if(!chips.length||!cards.length) return;
  chips.forEach(function(chip){
    chip.addEventListener("click",function(){
      var lv=chip.getAttribute("data-risk");
      chips.forEach(function(c){ var on=c===chip; c.classList.toggle("is-active",on); c.setAttribute("aria-pressed",on?"true":"false"); });
      var n=0;
      cards.forEach(function(card){
        var show=(lv==="all"||card.getAttribute("data-level")===lv);
        card.hidden=!show; if(show) n++;
      });
      if(count) count.textContent = lv==="all" ? "显示全部 "+n+" 项" : "显示「"+lv+"」"+n+" 项（共 "+cards.length+" 项）";
    });
  });
})();

/* 10. 复制命令 */
(function(){
  var btns=$$(".copy-btn");
  if(!btns.length) return;
  function fallback(text){
    var ta=document.createElement("textarea"); ta.value=text; ta.setAttribute("readonly","");
    ta.style.position="fixed"; ta.style.top="-1000px"; document.body.appendChild(ta);
    ta.select(); var ok=false; try{ ok=document.execCommand("copy"); }catch(e){}
    document.body.removeChild(ta); return ok;
  }
  btns.forEach(function(btn){
    btn.addEventListener("click",function(){
      var text=btn.getAttribute("data-copy")||"";
      var done=function(ok){
        var old=btn.textContent;
        btn.textContent=ok?"已复制":"复制失败";
        btn.classList.toggle("done",!!ok);
        setTimeout(function(){ btn.textContent=old==="已复制"?"复制":old; btn.classList.remove("done"); },1600);
      };
      if(navigator.clipboard&&navigator.clipboard.writeText){
        navigator.clipboard.writeText(text).then(function(){done(true);},function(){done(fallback(text));});
      }else{ done(fallback(text)); }
    });
  });
})();

})();
