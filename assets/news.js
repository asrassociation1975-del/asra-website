(function(){
  var ORDER=["Mergers and acquisitions","Legislative and regulatory","New products","Claims settlements and lawsuits","Everything else"];
  var M=["January","February","March","April","May","June","July","August","September","October","November","December"];
  function fd(iso){var p=iso.split("-");return M[+p[1]-1]+" "+(+p[2])+", "+p[0]}
  function el(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e}
  var box=document.getElementById("nwList");if(!box)return;
  fetch("/assets/news.json?v="+Date.now(),{cache:"no-store"}).then(function(r){return r.json()}).then(function(d){
    var u=document.getElementById("nwUpd");if(u&&d.updated)u.textContent=fd(d.updated);
    box.textContent="";
    var jb=el("nav","nwjump");jb.setAttribute("aria-label","Jump to a section");jb.appendChild(el("span","nwjl","Jump to"));
    ORDER.forEach(function(sec){
      var rows=(d.items||[]).filter(function(i){return i.s===sec}).sort(function(a,b){return a.d<b.d?1:a.d>b.d?-1:0});
      if(!rows.length)return;
      var id="nw-"+sec.toLowerCase().replace(/[^a-z]+/g,"-"),ja=el("a","",sec+" ("+rows.length+")");ja.href="#"+id;jb.appendChild(ja);
      var w=el("section","nwsec");w.setAttribute("data-k",ORDER.indexOf(sec));w.id=id;w.appendChild(el("h2","",sec));
      rows.forEach(function(i){
        var c=el("article","nwitem"),h=el("h3"),a=el("a","",i.h);a.href=i.u;a.target="_blank";a.rel="noopener";h.appendChild(a);c.appendChild(h);
        var mt=el("p","nwmeta");mt.appendChild(el("span","nwsrc",i.src));mt.appendChild(el("span","",fd(i.d)));c.appendChild(mt);c.appendChild(el("p","nwt",i.t));
        var ac=el("p","nwact"),db=el("a","nwdisc","Discuss with members");db.href="/signin/?next="+encodeURIComponent("/forum/?article="+encodeURIComponent(i.u));db.target="_blank";db.rel="noopener";
        db.setAttribute("data-u",i.u);ac.appendChild(db);ac.appendChild(el("span","nwmem","Members only. Sign in to join."));c.appendChild(ac);w.appendChild(c)});
      box.appendChild(w)});
    box.insertBefore(jb,box.firstChild);
    /* Sections are built after the page loads, so a link from the side panel (/news/#nw-...) lands before they exist. Jump once they are in place. */
    function toHash(){var h=location.hash.replace('#','');if(!h)return;var t=document.getElementById(h);if(t)t.scrollIntoView({block:'start'})}
    toHash();setTimeout(toHash,250);
    var A=window.ASRAAuth;
    if(A&&A.configured&&A.onChange)A.onChange(function(u){
      var links=box.querySelectorAll("a.nwdisc");
      function plain(){Array.prototype.forEach.call(links,function(a){var x=a.getAttribute("data-u");a.href="/forum/?article="+encodeURIComponent(x);
        a.textContent="Discuss with members";a.parentNode.querySelector(".nwmem").textContent="Starts a conversation in Fino’s Member Forum."})}
      if(!u)return;
      plain();
      A.client.rpc("news_threads").then(function(r){
        var map={};((r&&r.data)||[]).forEach(function(t){map[t.article_url]=t});
        Array.prototype.forEach.call(links,function(a){var t=map[a.getAttribute("data-u")];if(!t)return;
          var n=+t.replies||0;a.textContent="Join the discussion";
          a.parentNode.querySelector(".nwmem").textContent=n?(n+(n===1?" member comment":" member comments")):"Be the next to comment.";
          a.href="/forum/?article="+encodeURIComponent(a.getAttribute("data-u"))})
      },function(){})
    });
  }).catch(function(){box.textContent="The news list could not load right now. Please try again shortly."});
})();
