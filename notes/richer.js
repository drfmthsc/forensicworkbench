/* Reading Room: teaching layer. Reads CH and CARDS from the page and, where present, the chapter text in deep.js. */
(function(){
"use strict";
if(typeof CH==="undefined"||!document.getElementById("chapters"))return;
var hi=document.documentElement.lang==="hi";
var D=window.DEEP||{};
var slug=(location.pathname.match(/notes\/([^\/]+)/)||[])[1]||document.title;
var T=hi?{
 listen:"सुनें",stop:"रोकें",cover:"ढककर याद करें",match:"जोड़े मिलाएँ",
 coverHint:"हर बिंदु का उत्तर पहले ज़ोर से बोलें, फिर उस पर छूकर खोलें।",
 matchHint:"पहले शब्द छुएँ, फिर उसका अर्थ।",matchDone:"सब जोड़े सही। नया सेट खोलें या आगे पढ़ें।",again:"नया सेट",
 under:"समझें",cas:"एक मामला हल करें",show:"उत्तर देखें",hide:"उत्तर छिपाएँ",say:"अपने शब्दों में लिखें",ph:"यहाँ लिखें, फिर मिलाएँ",cmp:"आदर्श उत्तर से मिलाएँ",
 sr:"आज दोहराने के कार्ड",srText:"जो कार्ड याद रहा वह कुछ दिन बाद लौटेगा। जो भूला वह कल।",due:function(n){return "आज "+n+" कार्ड दोहराने हैं"},none:"आज के कार्ड पूरे हुए। कल फिर आइए।",turn:"उत्तर देखें",knew:"याद था",forgot:"भूल गया",box:function(d){return "यह कार्ड "+d+" दिन बाद लौटेगा।"},noVoice:"इस फ़ोन या browser में हिन्दी आवाज़ उपलब्ध नहीं है।"
}:{
 listen:"Listen",stop:"Stop",cover:"Cover and recall",match:"Match the pairs",
 coverHint:"Say each answer aloud first, then tap it to uncover.",
 matchHint:"Tap a term, then tap its meaning.",matchDone:"All matched. Try a new set or read on.",again:"New set",
 under:"Understand it",cas:"Work through a case",show:"Show the answer",hide:"Hide the answer",say:"Say it in your own words",ph:"Write your answer, then compare",cmp:"Compare with a model answer",
 sr:"Cards due today",srText:"A card you knew comes back after some days. A card you forgot comes back tomorrow.",due:function(n){return n+(n===1?" card":" cards")+" to review today"},none:"Today’s cards are done. Come back tomorrow.",turn:"Show the answer",knew:"I knew it",forgot:"I forgot",box:function(d){return "This card comes back in "+d+(d===1?" day.":" days.")},noVoice:"This browser can’t read the page aloud."
};
function get(k,d){try{var v=JSON.parse(localStorage.getItem(k));return v==null?d:v}catch(e){return d}}
function put(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}
function mk(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e}
function btn(x,c){var b=mk("button",c||"rx-b",x);b.type="button";return b}
function mix(a){a=a.slice();for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1)),t=a[i];a[i]=a[j];a[j]=t}return a}

/* listen */
var synth=window.speechSynthesis,playing=null;
function stopTalk(){if(synth)synth.cancel();if(playing){playing.textContent=T.listen;playing.setAttribute("aria-pressed","false");playing=null}}
function talk(b,parts,live){
  if(playing===b){stopTalk();return}
  stopTalk();
  if(!synth||!window.SpeechSynthesisUtterance){live.textContent=T.noVoice;return}
  var vs=synth.getVoices(),want=hi?/^hi/i:/^en/i;
  var v=vs.filter(function(x){return hi?want.test(x.lang):/^en[-_]IN/i.test(x.lang)})[0]||vs.filter(function(x){return want.test(x.lang)})[0];
  if(hi&&vs.length&&!v){live.textContent=T.noVoice;return}
  live.textContent="";playing=b;b.textContent=T.stop;b.setAttribute("aria-pressed","true");
  var q=[];parts.forEach(function(p){(p.match(/[^.?!।]+[.?!।]*/g)||[p]).forEach(function(s){if(s.trim())q.push(s.trim())})});
  q.forEach(function(s,i){var u=new SpeechSynthesisUtterance(s);u.lang=hi?"hi-IN":"en-IN";if(v)u.voice=v;u.rate=.95;
    if(i===q.length-1)u.onend=function(){if(playing===b)stopTalk()};synth.speak(u)});
}
window.addEventListener("pagehide",stopTalk);

/* reveal helper */
function reveal(b,ans,a,z){ans.hidden=!ans.hidden;b.textContent=ans.hidden?a:z;b.setAttribute("aria-expanded",String(!ans.hidden))}

function items(c){var r=[];c.groups.forEach(function(g){(g.items||[]).forEach(function(i){if(i[0]&&i[1])r.push([i[0],i[1]])})});return r}

function matchBox(c){
  var box=mk("div","rx-box");box.appendChild(mk("h4","",T.match));box.appendChild(mk("p","rx-hint",T.matchHint));
  var grid=mk("div","rx-match"),live=mk("p","rx-live"),again=btn(T.again);live.setAttribute("aria-live","polite");
  box.appendChild(grid);box.appendChild(live);box.appendChild(again);
  function cut(s){if(s.length<=130)return s;var t=s.slice(0,130);return t.slice(0,t.lastIndexOf(" "))+" …"}
  function draw(){
    grid.textContent="";live.textContent="";var seen={},pool=mix(items(c)).filter(function(i){if(seen[i[0]]||i[1].length<12)return false;seen[i[0]]=1;return true}).slice(0,4);
    var L=mk("div","rx-col"),R=mk("div","rx-col"),sel=null,left=pool.length;
    pool.forEach(function(p){var b=btn(p[0],"");b.onclick=function(){if(b.classList.contains("ok"))return;if(sel)sel.classList.remove("sel");sel=b;b.classList.add("sel")};b._k=p[0];L.appendChild(b)});
    mix(pool).forEach(function(p){var b=btn(cut(p[1]),"");b.onclick=function(){
      if(!sel||b.classList.contains("ok"))return;
      if(sel._k===p[0]){[b,sel].forEach(function(x){x.classList.remove("sel","no");x.classList.add("ok")});sel=null;if(!--left)live.textContent=T.matchDone}
      else{b.classList.add("no");setTimeout(function(){b.classList.remove("no")},600)}};R.appendChild(b)});
    grid.appendChild(L);grid.appendChild(R);
  }
  again.onclick=draw;draw();return box;
}

CH.forEach(function(c){
  var art=document.getElementById(c.id);if(!art)return;
  var body=art.querySelector(".chbody");if(!body)return;
  var d=D[c.id],its=items(c);
  var bar=mk("div","rx-tools"),live=mk("p","rx-hint");live.setAttribute("aria-live","polite");
  var bl=btn(T.listen,"");bl.setAttribute("aria-pressed","false");
  bl.onclick=function(){talk(bl,(d?d.e:[c.lede]).concat(d?[]:its.map(function(i){return i[0]+". "+i[1]})),live)};
  bar.appendChild(bl);
  if(its.length){
    var bc=btn(T.cover,"");bc.setAttribute("aria-pressed","false");
    bc.onclick=function(){var on=art.classList.toggle("rx-cover");bc.setAttribute("aria-pressed",String(on));live.textContent=on?T.coverHint:"";
      art.querySelectorAll(".item").forEach(function(i){i.classList.remove("rx-open");var x=i.querySelector(".x");if(!x)return;if(on){x.tabIndex=0;x.setAttribute("role","button")}else{x.removeAttribute("tabindex");x.removeAttribute("role")}})};
    bar.appendChild(bc);
    function open(e){if(!art.classList.contains("rx-cover"))return;var x=e.target.closest(".item .x");if(x){x.parentNode.parentNode.classList.toggle("rx-open");if(e.type==="keydown")e.preventDefault()}}
    body.addEventListener("click",open);
    body.addEventListener("keydown",function(e){if(e.key==="Enter"||e.key===" ")open(e)});
  }
  var first=body.firstChild;
  body.insertBefore(bar,first);body.insertBefore(live,first);
  if(d){
    var ex=mk("div","rx-box rx-ex");ex.appendChild(mk("h4","",T.under));d.e.forEach(function(p){ex.appendChild(mk("p","",p))});body.insertBefore(ex,first);
  }
  var end=body.querySelector(".gotit");
  if(d){
    var cs=mk("div","rx-box rx-case");cs.appendChild(mk("h4","",T.cas));cs.appendChild(mk("p","",d.x[0]));cs.appendChild(mk("p","rx-ask",d.x[1]));
    var a=mk("div","rx-ans",d.x[2]);a.hidden=true;var b=btn(T.show);b.setAttribute("aria-expanded","false");b.onclick=function(){reveal(b,a,T.show,T.hide)};cs.appendChild(b);cs.appendChild(a);body.insertBefore(cs,end);
    var sy=mk("div","rx-box rx-say"),id="rx-"+c.id;sy.appendChild(mk("h4","",T.say));var lb=mk("label","",d.q[0]);lb.htmlFor=id;sy.appendChild(lb);
    var ta=mk("textarea");ta.id=id;ta.placeholder=T.ph;var key="rr.say."+slug+(hi?".hi":"");ta.value=(get(key,{})||{})[c.id]||"";
    ta.addEventListener("input",function(){var o=get(key,{})||{};o[c.id]=ta.value;put(key,o)});sy.appendChild(ta);
    var a2=mk("div","rx-ans",d.q[1]);a2.hidden=true;var b2=btn(T.cmp);b2.setAttribute("aria-expanded","false");b2.onclick=function(){reveal(b2,a2,T.cmp,T.hide)};sy.appendChild(b2);sy.appendChild(a2);body.insertBefore(sy,end);
  }
  if(its.length>=4){
    var mb=null,bm=btn(T.match,"");bm.setAttribute("aria-pressed","false");
    bm.onclick=function(){if(mb){mb.remove();mb=null;bm.setAttribute("aria-pressed","false");return}mb=matchBox(c);live.after(mb);bm.setAttribute("aria-pressed","true")};
    bar.appendChild(bm);
  }
});

/* spaced review of the flashcards: five boxes, 1, 3, 7, 14 and 30 days */
(function(){
  var host=document.getElementById("t-cards"),bar=document.getElementById("fcbar");if(!host||!bar||typeof CARDS==="undefined")return;
  var GAP=[1,3,7,14,30],key="rr.srs."+slug,st=get(key,{})||{};
  function day(){var n=new Date();return Math.floor((n.getTime()-n.getTimezoneOffset()*6e4)/864e5)}
  var box=mk("div","rx-box rx-sr");box.appendChild(mk("h4","",T.sr));box.appendChild(mk("p","rx-hint",T.srText));
  var q=mk("div","rx-q"),a=mk("div","rx-ans"),row=mk("div","rx-row"),live=mk("p","rx-live");live.setAttribute("aria-live","polite");
  [q,a,row,live].forEach(function(e){box.appendChild(e)});bar.parentNode.insertBefore(box,bar);
  function due(){var t=day(),old=[],fresh=[];CARDS.forEach(function(_,i){var s=st[i];if(!s)fresh.push(i);else if(s[1]<=t)old.push(i)});
    var made=st._d===t?(st._n||0):0;return old.concat(fresh.slice(0,Math.max(0,10-made)))}
  function next(){
    var L=due();row.textContent="";a.hidden=true;a.textContent="";
    if(!L.length){q.textContent=T.none;return}
    var i=L[0],c=CARDS[i];q.textContent=c[1];
    var n=mk("span","micro",T.due(L.length)),b=btn(T.turn);row.appendChild(b);row.appendChild(n);
    b.onclick=function(){a.textContent=c[2]+(c[3]?". "+c[3]:"");a.hidden=false;row.textContent="";
      var k=btn(T.knew,"rx-b on"),f=btn(T.forgot);row.appendChild(k);row.appendChild(f);k.focus();
      function rate(ok){var s=st[i],t=day();if(!s){if(st._d!==t){st._d=t;st._n=0}st._n++}
        var lv=ok?Math.min((s?s[0]:-1)+1,4):0;if(ok&&!s)lv=1;st[i]=[lv,t+GAP[lv]];put(key,st);next();live.textContent=T.box(GAP[lv])}
      k.onclick=function(){rate(true)};f.onclick=function(){rate(false)}};
  }
  next();
})();
})();
