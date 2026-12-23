/* =====================================================================
   Bố cục kiểu phòng thi cho Level II (đi kèm l2-exam.css)
   Nạp ở cuối <body>, sau các khối render / qnote / qcheck.
   ===================================================================== */
(function(){
  if(typeof render!=="function" || !document.getElementById("quiz")) return;
  var quiz = document.getElementById("quiz");
  var slug = PROG_KEY.replace(/^cfa:prog:/,"");
  var wide = window.matchMedia("(min-width:1000px)");
  document.body.classList.add("l2x");

  /* ---------- chiều cao thanh trên cùng (vignette dính ngay dưới nó) ---------- */
  var header = document.querySelector("body > header");
  function measure(){ if(header) document.documentElement.style.setProperty("--l2-hh", header.offsetHeight+"px"); }
  measure();
  if(header && "ResizeObserver" in window) new ResizeObserver(measure).observe(header);
  else window.addEventListener("resize", measure);

  /* ---------- gom các câu cùng vignette vào một case ---------- */
  function buildCases(){
    var cur=null, curHtml=null, split=false;
    DATA.forEach(function(q,i){
      var card=$("q-"+i); if(!card) return;
      var item=card.closest(".qrow")||card;
      var vig=card.querySelector(".stem > .vig"), body=vig&&vig.querySelector(".vig-body");
      if(!body){
        cur=null;
        var solo=document.createElement("div"); solo.className="l2-solo";
        quiz.insertBefore(solo,item); solo.appendChild(item);
        return;
      }
      split=true;
      if(!cur || body.innerHTML!==curHtml){
        curHtml=body.innerHTML;
        cur=document.createElement("section"); cur.className="l2-case";
        var left=document.createElement("div"); left.className="l2-vig";
        var right=document.createElement("div"); right.className="l2-qs";
        quiz.insertBefore(cur,item);
        cur.appendChild(left); cur.appendChild(right);
        vig.open=true; left.appendChild(vig);
        body.dataset.hl="v"+i;
        // màn hình rộng: vignette luôn mở, bấm tiêu đề không làm nó đóng lại
        var sum=vig.querySelector("summary");
        sum.addEventListener("click",function(e){ if(wide.matches) e.preventDefault(); });
        var clr=document.createElement("button");
        clr.type="button"; clr.className="hl-clear"; clr.textContent="Xoá bôi đậm"; clr.hidden=true;
        clr.onclick=function(e){ e.preventDefault(); e.stopPropagation(); setRanges(body,[]); };
        sum.appendChild(clr);
      }else vig.remove();
      cur.lastChild.appendChild(item);
    });
    document.body.classList.toggle("l2x-split",split);
    DATA.forEach(function(q,i){
      var card=$("q-"+i), t=card&&card.querySelector(".qtext"); if(t) t.dataset.hl="q"+i;
      addNoteButton(i,card);
      var cell=$("cell-"+i);
      if(cell) cell.onclick=function(){
        var c=card.closest(".l2-case"), v=c&&c.querySelector(".vig");
        // màn hình hẹp: chừa chỗ cho vignette đang ghim phía trên
        card.style.scrollMarginTop=(v && !wide.matches)?(v.offsetHeight+4)+"px":"";
        card.scrollIntoView({behavior:"smooth",block:"start"}); toggleNav(); };
    });
    document.querySelectorAll("[data-hl]").forEach(paint);
  }
  wide.addEventListener("change",function(){
    if(wide.matches) document.querySelectorAll(".l2-vig .vig").forEach(function(v){ v.open=true; });
  });

  /* ---------- nút ghi chú ---------- */
  var NKEY="cfa:note:"+slug;
  function hasNote(i){ try{ return !!((JSON.parse(localStorage.getItem(NKEY)||"{}")||{})[i]||"").trim(); }catch(e){ return false; } }
  function addNoteButton(i,card){
    var head=card&&card.querySelector(".card-head"); if(!head || head.querySelector(".l2-note-btn")) return;
    var b=document.createElement("button");
    b.type="button"; b.className="l2-note-btn"; b.title="Ghi chú cho câu này"; b.setAttribute("aria-label","Ghi chú cho câu "+DATA[i].n);
    b.setAttribute("aria-expanded","false");
    b.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></svg><span></span>';
    function label(){ var h=hasNote(i); b.classList.toggle("has",h); b.lastChild.textContent=h?"Có ghi chú":"Ghi chú"; }
    label();
    b.onclick=function(){
      var row=card.closest(".qrow"); if(!row) return;
      var open=row.classList.toggle("note-open");
      b.setAttribute("aria-expanded",open?"true":"false");
      var ta=row.querySelector(".qnote textarea");
      if(ta && !ta.dataset.l2){ ta.dataset.l2="1"; ta.addEventListener("input",label); }
      if(open && ta) ta.focus();
    };
    head.insertBefore(b,head.querySelector(".pin"));
  }

  /* ---------- bôi đậm ----------
     Lưu theo vị trí ký tự + chính đoạn chữ đó: nếu sau này nội dung được sửa thì tìm lại theo chữ. */
  var HKEY="cfa:hl:"+slug;
  function loadHl(){ try{ return JSON.parse(localStorage.getItem(HKEY)||"{}")||{}; }catch(e){ return {}; } }
  var store=loadHl();
  function saveHl(){
    try{ if(Object.keys(store).length) localStorage.setItem(HKEY,JSON.stringify(store)); else localStorage.removeItem(HKEY); }catch(e){}
  }
  function ranges(el){
    var text=el.textContent, out=[];
    (store[el.dataset.hl]||[]).forEach(function(r){
      var s=r[0], t=r[2];
      if(text.substr(s,t.length)!==t){
        var best=-1;
        for(var p=text.indexOf(t); p>=0; p=text.indexOf(t,p+1)) if(best<0 || Math.abs(p-s)<Math.abs(best-s)) best=p;
        if(best<0) return;
        s=best;
      }
      out.push([s,s+t.length]);
    });
    return out;
  }
  function setRanges(el,list){
    list=list.filter(function(r){ return r[1]>r[0]; }).sort(function(a,b){ return a[0]-b[0]; });
    var m=[];
    list.forEach(function(r){ var l=m[m.length-1]; if(l && r[0]<=l[1]) l[1]=Math.max(l[1],r[1]); else m.push([r[0],r[1]]); });
    var text=el.textContent;
    if(m.length) store[el.dataset.hl]=m.map(function(r){ return [r[0],r[1],text.slice(r[0],r[1])]; });
    else delete store[el.dataset.hl];
    saveHl(); paint(el);
  }
  function paint(el){
    el.querySelectorAll("mark.hl").forEach(function(m){ var p=m.parentNode; while(m.firstChild) p.insertBefore(m.firstChild,m); m.remove(); });
    el.normalize();
    var rs=ranges(el), nodes=[], pos=0, w=document.createTreeWalker(el,NodeFilter.SHOW_TEXT), n;
    while((n=w.nextNode())){ nodes.push([n,pos]); pos+=n.data.length; }
    nodes.forEach(function(x){
      var node=x[0], start=x[1], len=node.data.length;
      if(!node.data.trim()) return;                       // khoảng trắng giữa các ô bảng
      for(var k=rs.length-1;k>=0;k--){                    // từ cuối về đầu để vị trí phía trước không đổi
        var s=Math.max(rs[k][0]-start,0), e=Math.min(rs[k][1]-start,len);
        if(e<=s) continue;
        var mid=node.splitText(s); mid.splitText(e-s);
        var mk=document.createElement("mark"); mk.className="hl";
        mid.parentNode.insertBefore(mk,mid); mk.appendChild(mid);
      }
    });
    var clr=el.parentNode.querySelector(".hl-clear"); if(clr) clr.hidden=!rs.length;
  }
  function offset(el,node,off){ var r=document.createRange(); r.selectNodeContents(el); r.setEnd(node,off); return r.toString().length; }
  // các đoạn đang được chọn, cắt gọn theo từng vùng chữ
  function selected(){
    var sel=window.getSelection(), out=[];
    if(!sel || !sel.rangeCount || sel.isCollapsed) return out;
    var r=sel.getRangeAt(0);
    document.querySelectorAll("[data-hl]").forEach(function(el){
      if(!r.intersectsNode(el)) return;
      var text=el.textContent;
      var s=el.contains(r.startContainer)?offset(el,r.startContainer,r.startOffset):0;
      var e=el.contains(r.endContainer)?offset(el,r.endContainer,r.endOffset):text.length;
      while(s<e && /\s/.test(text[s])) s++;
      while(e>s && /\s/.test(text[e-1])) e--;
      if(e>s) out.push([el,s,e]);
    });
    return out;
  }
  function subtract(list,s,e){
    var o=[]; list.forEach(function(r){
      if(r[1]<=s || r[0]>=e){ o.push(r); return; }
      if(r[0]<s) o.push([r[0],s]);
      if(r[1]>e) o.push([e,r[1]]);
    }); return o;
  }

  var pop=document.createElement("div"); pop.id="hlPop"; pop.setAttribute("role","toolbar"); pop.setAttribute("aria-label","Bôi đậm");
  pop.innerHTML='<button type="button" data-a="add"><span class="sw"></span>Bôi đậm</button><button type="button" data-a="del">Bỏ bôi đậm</button>';
  document.body.appendChild(pop);
  var target=[];
  function hidePop(){ pop.classList.remove("show"); target=[]; }
  function showPop(rect,list,canAdd,canDel){
    target=list;
    pop.children[0].hidden=!canAdd; pop.children[1].hidden=!canDel;
    pop.classList.add("show");
    var touch=window.matchMedia("(pointer:coarse)").matches;
    var top=touch?rect.bottom+12:rect.top-pop.offsetHeight-8;      // cảm ứng: tránh menu sao chép của máy
    var minTop=(header?header.offsetHeight:0)+6;
    if(top<minTop) top=rect.bottom+8;
    top=Math.min(top, window.innerHeight-pop.offsetHeight-8);
    var left=rect.left+rect.width/2-pop.offsetWidth/2;
    left=Math.max(8,Math.min(left,document.documentElement.clientWidth-pop.offsetWidth-8));
    pop.style.top=(top+window.scrollY)+"px"; pop.style.left=(left+window.scrollX)+"px";
  }
  function fromSelection(){
    var list=selected(); if(!list.length) return false;
    var add=false, del=false;
    list.forEach(function(x){
      var rs=ranges(x[0]);
      if(rs.some(function(r){ return r[0]<x[2] && r[1]>x[1]; })) del=true;
      if(!rs.some(function(r){ return r[0]<=x[1] && r[1]>=x[2]; })) add=true;
    });
    showPop(window.getSelection().getRangeAt(0).getBoundingClientRect(),list,add,del);
    return true;
  }
  pop.addEventListener("pointerdown",function(e){ e.preventDefault(); });   // giữ nguyên vùng đang chọn
  pop.addEventListener("mousedown",function(e){ e.preventDefault(); });
  pop.addEventListener("click",function(e){
    var b=e.target.closest("button"); if(!b) return;
    target.forEach(function(x){
      var rest=subtract(ranges(x[0]),x[1],x[2]);
      if(b.dataset.a==="add") rest=ranges(x[0]).concat([[x[1],x[2]]]);
      setRanges(x[0],rest);
    });
    window.getSelection().removeAllRanges(); hidePop();
  });
  var down=false, timer=null;
  document.addEventListener("pointerdown",function(e){ down=true; if(!pop.contains(e.target)) hidePop(); });
  document.addEventListener("pointercancel",function(){ down=false; });
  document.addEventListener("pointerup",function(e){
    down=false; if(pop.contains(e.target)) return;
    var mk=e.target.closest&&e.target.closest("mark.hl");
    setTimeout(function(){
      if(fromSelection() || !mk || !mk.isConnected) return;
      var el=mk.closest("[data-hl]"), at=offset(el,mk.firstChild,0);
      var hit=ranges(el).filter(function(r){ return r[0]<=at && r[1]>at; })[0];
      if(hit) showPop(mk.getBoundingClientRect(),[[el,hit[0],hit[1]]],false,true);
    },0);
  });
  // chọn bằng bàn phím hoặc kéo hai đầu chọn trên điện thoại
  document.addEventListener("selectionchange",function(){
    clearTimeout(timer);
    timer=setTimeout(function(){ if(!down && !window.getSelection().isCollapsed) fromSelection(); },260);
  });
  window.addEventListener("resize",hidePop);
  document.addEventListener("scroll",function(e){ if(e.target!==document) hidePop(); },true);  // cuộn trong vignette
  document.addEventListener("keydown",function(e){ if(e.key==="Escape") hidePop(); });

  /* ---------- chạy lại mỗi khi trang vẽ lại câu hỏi ("Làm lại") ---------- */
  var _render=render;
  render=function(){ _render.apply(this,arguments); buildCases(); };
  buildCases();
})();
