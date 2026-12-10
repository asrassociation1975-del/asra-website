/* Discuss with members: adds a members only discussion button to ASRA Insights cards and articles. */
(function(){
  var ORIGIN="https://www.asrassociation.com";
  function el(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e}
  var st=document.createElement("style");
  st.textContent=".insdisc{display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin:12px 0 0}.insdisc a{display:inline-block;padding:6px 14px;border-radius:999px;background:#0878b8;color:#fff;text-decoration:none;font-weight:700;font-size:.88rem}.insdisc a:hover,.insdisc a:focus{background:#0b2f57}.insdisc span{font-size:.82rem;color:#5a6b7d}.article .insdisc{border-top:1px solid #cfdceb;padding-top:14px;margin-top:28px}";
  document.head.appendChild(st);
  var items=[];
  function make(path){
    var url=ORIGIN+path,box=el("p","insdisc"),a=el("a","","Discuss with members"),n=el("span","","Members only. Sign in to join.");
    a.href="/signin/?next="+encodeURIComponent("/forum/?article="+encodeURIComponent(url));a.target="_blank";a.rel="noopener";
    box.appendChild(a);box.appendChild(n);items.push({url:url,a:a,n:n});return box}
  var cards=document.querySelectorAll("article.post-card");
  if(cards.length){
    Array.prototype.forEach.call(cards,function(c){
      var l=c.querySelector("h2 a[href^='/insights/']");if(!l)return;
      var path=l.getAttribute("href");if(!/^\/insights\/[a-z0-9-]+\/$/.test(path))return;
      (c.querySelector(".ptxt")||c).appendChild(make(path))});
  }else{
    var art=document.querySelector("article.article"),m=location.pathname.match(/^\/insights\/[a-z0-9-]+\/$/);
    if(art&&m)art.appendChild(make(m[0]));
  }
  if(!items.length)return;
  function ready(){
    var A=window.ASRAAuth;
    if(!(A&&A.configured&&A.onChange)){return setTimeout(ready,300)}
    A.onChange(function(u){
      if(!u)return;
      items.forEach(function(i){i.a.href="/forum/?article="+encodeURIComponent(i.url);i.n.textContent="Starts a conversation in Fino’s Member Forum."});
      A.client.rpc("news_threads").then(function(r){
        var map={};((r&&r.data)||[]).forEach(function(t){map[t.article_url]=t});
        items.forEach(function(i){var t=map[i.url];if(!t)return;var c=+t.replies||0;
          i.a.textContent="Join the discussion";i.n.textContent=c?(c+(c===1?" member comment":" member comments")):"Be the next to comment."})
      },function(){})})}
  ready();
})();
