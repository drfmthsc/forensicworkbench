/* Reading Room: ten mixed questions a day, drawn from every chapter. Questions you missed come back first. */
(function(){
"use strict";
var host=document.getElementById("mix");if(!host)return;
var T={
 en:{h:"Today’s mix",p:"Ten questions from different chapters, in no fixed order. Mixing topics makes you work out which idea applies, as you must in an examination or on the table. Questions you miss come back another day.",go:"Start today’s ten",more:"Ten more",n:"Next",end:"See my result",ok:"Right. ",no:"Not this one. The answer is: ",read:"Read the chapter",of:" of ",res:function(s,n){return "You got "+s+" of "+n+"."},rev:"Chapters worth another look:",fail:"The questions didn’t load. Check your connection and try again."},
 hi:{h:"आज का मिश्रण",p:"अलग-अलग अध्यायों से दस प्रश्न, बिना किसी तय क्रम के। विषय मिले-जुले हों तो आपको ख़ुद तय करना पड़ता है कि कौन सा सिद्धांत लागू होगा, जैसा परीक्षा में और शव-परीक्षण में होता है। जो प्रश्न छूटे, वे किसी और दिन लौटेंगे।",go:"आज के दस शुरू करें",more:"दस और",n:"अगला",end:"परिणाम देखें",ok:"सही। ",no:"यह नहीं। सही उत्तर है: ",read:"अध्याय पढ़ें",of:" में से ",res:function(s,n){return n+" में से "+s+" सही।"},rev:"इन अध्यायों को फिर देखें:",fail:"प्रश्न नहीं खुले। इंटरनेट देखकर फिर कोशिश करें।"}
};
function get(k,d){try{var v=JSON.parse(localStorage.getItem(k));return v==null?d:v}catch(e){return d}}
function put(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}
function mk(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e}
function shuffle(a){for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1)),t=a[i];a[i]=a[j];a[j]=t}return a}
var lang=get("rr.mix.lang","en")==="hi"?"hi":"en",bank={},body=mk("div");
function home(){
  var t=T[lang];host.textContent="";host.lang=lang;
  var top=mk("div","mixtop");top.appendChild(mk("h2","",t.h));
  var l=mk("button","btn ghost",lang==="en"?"हिन्दी":"English");l.type="button";l.lang=lang==="en"?"hi":"en";l.onclick=function(){lang=lang==="en"?"hi":"en";put("rr.mix.lang",lang);home()};top.appendChild(l);
  host.appendChild(top);body=mk("div");body.appendChild(mk("p","",t.p));
  var b=mk("button","btn",t.go);b.type="button";b.onclick=load;body.appendChild(b);host.appendChild(body);
}
function load(){
  if(bank[lang])return start();
  var L=lang;fetch("/notes/bank."+L+".json").then(function(r){if(!r.ok)throw 0;return r.json()}).then(function(j){bank[L]=j;if(L===lang)start()})
  .catch(function(){if(!body.querySelector(".msg"))body.appendChild(mk("p","msg err",T[L].fail))});
}
function start(){
  /* state per question: 1 = missed, 2 = known. The key is chapter and position, shared by both languages. */
  var st=get("rr.mix.v1",{})||{},miss=[],fresh=[],known=[];
  bank[lang].forEach(function(c){c.q.forEach(function(q,i){var k=c.c+"."+i,o={k:k,c:c,q:q};(st[k]===1?miss:st[k]===2?known:fresh).push(o)})});
  var pool=shuffle(miss).slice(0,4).concat(shuffle(fresh),shuffle(known)),seen={},pick=[];
  pool.forEach(function(o){if(pick.length<10&&!seen[o.c.c]){seen[o.c.c]=1;pick.push(o)}});
  ask(shuffle(pick),0,0,[],st);
}
function ask(P,n,score,bad,st){
  var t=T[lang],o=P[n],q=o.q;body.textContent="";
  body.appendChild(mk("p","mixn",(lang==="hi"?P.length+t.of+(n+1):(n+1)+t.of+P.length)));
  var h=mk("h3","mixq",q[0]);h.tabIndex=-1;body.appendChild(h);if(n)h.focus({preventScroll:true});
  var box=mk("div","mixo"),ex=mk("div","mixe");ex.setAttribute("aria-live","polite");
  shuffle(q[1].map(function(_,i){return i})).forEach(function(i){
    var b=mk("button","",q[1][i]);b.type="button";b._i=i;
    b.onclick=function(){
      var ok=i===q[2];box.querySelectorAll("button").forEach(function(x){x.disabled=true;if(x._i===q[2])x.className="ok"});
      if(ok)score++;else{b.className="no";bad.push(o.c)}
      st[o.k]=ok?2:1;put("rr.mix.v1",st);
      ex.appendChild(mk("p","",(ok?t.ok:t.no+q[1][q[2]]+". ")+q[3]));
      var a=mk("a","",o.c.t+": "+t.read);a.href="/notes/"+o.c.c+"/"+(lang==="hi"?"hi/":"");ex.appendChild(a);
      var r=mk("div","row"),nx=mk("button","btn",n+1<P.length?t.n:t.end);nx.type="button";
      nx.onclick=function(){n+1<P.length?ask(P,n+1,score,bad,st):done(P.length,score,bad)};r.appendChild(nx);ex.appendChild(r);
    };box.appendChild(b)});
  body.appendChild(box);body.appendChild(ex);
}
function done(n,s,bad){
  var t=T[lang];body.textContent="";body.appendChild(mk("h3","mixq",t.res(s,n)));
  if(bad.length){body.appendChild(mk("p","",t.rev));var u=mk("ul");bad.forEach(function(c){var l=mk("li"),a=mk("a","",c.t);a.href="/notes/"+c.c+"/"+(lang==="hi"?"hi/":"");l.appendChild(a);u.appendChild(l)});body.appendChild(u)}
  var b=mk("button","btn",t.more);b.type="button";b.onclick=start;body.appendChild(b);
}
home();
})();
