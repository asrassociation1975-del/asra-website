/* Member profiles: edit your own from the header, view others from the forum. Signed in members only. */
(function(){
  var A=window.ASRAAuth;if(!A||!A.configured)return;
  function el(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e}
  function field(id,label,node,hint){var f=el('div','field'),l=el('label','',label);l.setAttribute('for',id);node.id=id;f.appendChild(l);f.appendChild(node);if(hint)f.appendChild(el('span','hint',hint));return f}
  function inp(type,max){var i=el('input');i.type=type||'text';if(max)i.maxLength=max;return i}
  function modal(title){
    var ov=el('div','rmodal'),box=el('div','rbox');ov.setAttribute('role','dialog');ov.setAttribute('aria-modal','true');ov.setAttribute('aria-label',title);
    box.appendChild(el('h2','',title));ov.appendChild(box);
    var api={box:box,close:close,force:shut,beforeClose:null};
    function shut(){ov.remove();document.removeEventListener('keydown',esc)}
    function close(){if(api.beforeClose&&api.beforeClose()===false)return;shut()}
    function esc(e){if(e.key==='Escape'&&!document.querySelector('.pbye'))close()}
    ov.addEventListener('mousedown',function(e){if(e.target===ov)close()});document.addEventListener('keydown',esc);
    document.body.appendChild(ov);return api}
  function safeLinkedIn(u){u=(u||'').trim();if(!u)return'';if(!/^https?:\/\//i.test(u))u='https://'+u;
    try{var x=new URL(u);if(/(^|\.)linkedin\.com$/i.test(x.hostname))return x.href}catch(e){}return null}
  function safeSite(u){u=(u||'').trim();if(!u)return'';if(!/^https?:\/\//i.test(u))u='https://'+u;
    try{var x=new URL(u);if(/^https?:$/.test(x.protocol)&&x.hostname.indexOf('.')>0)return x.href}catch(e){}return null}
  function hue(n){var h=0;n=String(n||'');for(var i=0;i<n.length;i++)h=(h*31+n.charCodeAt(i))%360;return h}
  function initialsOf(n){var p=String(n||'').replace(/@.*/,'').split(/[\s._]+/).filter(Boolean);return((p[0]||'?')[0]+(p[1]?p[1][0]:'')).toUpperCase()}
  function safeImg(u){u=(u||'').trim();return /^(https:\/\/|blob:)[^\s"'<>]+$/i.test(u)?u:''}
  function avatarEl(url,name,size){var a=el('span','pav');if(size)a.style.cssText='width:'+size+'px;height:'+size+'px;flex-basis:'+size+'px;font-size:'+Math.round(size*.36)+'px';
    var u=safeImg(url);if(u){var i=el('img');i.src=u;i.alt='';i.loading='lazy';i.onerror=function(){i.remove();a.textContent=initialsOf(name);a.style.background='hsl('+hue(name)+',45%,38%)'};a.appendChild(i)}
    else{a.textContent=initialsOf(name);a.style.background='hsl('+hue(name)+',45%,38%)'}a.setAttribute('aria-hidden','true');return a}
  function pathOf(url){var m=String(url||'').match(/\/object\/public\/avatars\/(.+?)(\?|$)/);return m?decodeURIComponent(m[1]):null}
  /* Crop panel: drag the photo, zoom with the slider, then use it. Calls done(blob) or done(null) if cancelled. */
  function cropper(file,done){
    var W=300,OUT=256,wrap=el('div','crop');wrap.appendChild(el('p','hint','Drag the photo to center your face in the circle. Use the slider to zoom.'));
    var stage=el('div','cropstage');stage.style.width=W+'px';stage.style.height=W+'px';var cv=document.createElement('canvas');cv.width=W;cv.height=W;stage.appendChild(cv);stage.appendChild(el('div','cropring'));wrap.appendChild(stage);
    var zl=el('label','cropzoom','Zoom '),z=inp('range');z.min='1';z.max='4';z.step='0.01';z.value='1';z.setAttribute('aria-label','Zoom');zl.appendChild(z);wrap.appendChild(zl);
    var row=el('div','rrow'),ok=el('button','btn','Use this photo'),no=el('button','btn line','Cancel');ok.type='button';no.type='button';row.appendChild(no);row.appendChild(ok);wrap.appendChild(row);
    var img=null,base=1,sc=1,ox=0,oy=0,ctx=cv.getContext('2d');
    function clamp(){var w=img.width*base*sc,h=img.height*base*sc;ox=Math.min(0,Math.max(W-w,ox));oy=Math.min(0,Math.max(H0()-h,oy))}
    function H0(){return W}
    function draw(){if(!img)return;clamp();ctx.fillStyle='#fff';ctx.fillRect(0,0,W,W);ctx.drawImage(img,ox,oy,img.width*base*sc,img.height*base*sc)}
    function load(){var p=window.createImageBitmap?createImageBitmap(file,{imageOrientation:'from-image'}).catch(function(){return null}):Promise.resolve(null);
      return p.then(function(b){if(b)return b;return new Promise(function(res,rej){var i=new Image(),u=URL.createObjectURL(file);i.onload=function(){res(i)};i.onerror=rej;i.src=u})})}
    load().then(function(i){img=i;base=Math.max(W/i.width,W/i.height);sc=1;ox=(W-i.width*base)/2;oy=(W-i.height*base)/2;draw()},function(){done(null,'That file could not be read as a picture.')});
    var drag=null;
    stage.addEventListener('pointerdown',function(e){drag={x:e.clientX,y:e.clientY,ox:ox,oy:oy};stage.setPointerCapture(e.pointerId)});
    stage.addEventListener('pointermove',function(e){if(!drag)return;ox=drag.ox+(e.clientX-drag.x);oy=drag.oy+(e.clientY-drag.y);draw()});
    stage.addEventListener('pointerup',function(){drag=null});stage.addEventListener('pointercancel',function(){drag=null});
    z.addEventListener('input',function(){if(!img)return;var old=sc,cx=(W/2-ox)/(img.width*base*old),cy=(W/2-oy)/(img.height*base*old);sc=parseFloat(z.value);ox=W/2-cx*img.width*base*sc;oy=W/2-cy*img.height*base*sc;draw()});
    no.onclick=function(){done(null)};
    ok.onclick=function(){if(!img)return;var o=document.createElement('canvas');o.width=OUT;o.height=OUT;var c=o.getContext('2d');c.fillStyle='#fff';c.fillRect(0,0,OUT,OUT);var k=OUT/W;c.drawImage(img,ox*k,oy*k,img.width*base*sc*k,img.height*base*sc*k);
      o.toBlob(function(b){done(b)},'image/jpeg',.86)};
    return wrap}
  function yearsOf(v){var n=parseInt(String(v==null?'':v).trim(),10);return(isNaN(n)||n<0||n>70)?null:n}
  function yearsText(n){return n==null?'':(n===1?'1 year of A&H experience':n+' years of A&H experience')}
  function tags(s){return(s||'').split(',').map(function(x){return x.trim()}).filter(Boolean).slice(0,12)}
  var LISTS={
    open_to:['Open to consult','Open to mentor','Open to network','Open to work'],
    types:['Actuary or analytics','Assistance company','Attorney or consultant','Broker or agent','Carrier','Claims administrator','MGA or MGU','Reinsurer','Technology or insurtech','Third party administrator (TPA)'],
    products:['Accidental death and dismemberment (AD&D)','Accident and health','Blanket accident','Business travel accident','Cancel for any reason (CFAR)','Critical illness','Dental and vision','Disability','Event cancellation','Group accident','Hospital indemnity','Kidnap and ransom','Medical stop loss','Occupational accident','Participant accident','Pet insurance','Special risk','Student and international health','Supplemental health','Travel insurance','Travel medical'],
    skills:['Actuarial','Assistance services','Brokerage and distribution','Claims','Compliance and regulatory','Data and analytics','Legal','Marketing','Policy administration','Pricing and rating','Product development','Program management','Reinsurance','Sales and business development','Technology and insurtech','Underwriting','Wholesale placement']
  };
  function group(title,key,sel){var d=el('details','pgroup');d.open=true;d.appendChild(el('summary','',title));var g=el('div','pgrid');LISTS[key].forEach(function(n,i){var l=el('label','pchk'),c=inp('checkbox');c.value=n;c.checked=sel.indexOf(n)>-1;c.setAttribute('data-k',key);l.appendChild(c);l.appendChild(document.createTextNode(' '+n));g.appendChild(l)});d.appendChild(g);return d}
  function picked(root,key){return Array.prototype.map.call(root.querySelectorAll('input[data-k="'+key+'"]:checked'),function(c){return c.value})}
  var OPENTIP={'Open to consult':'Open to consulting or advisory work','Open to mentor':'Open to mentoring newer members of the industry','Open to network':'Open to networking with other members','Open to work':'Open to new work opportunities'};
  var OPENCLS={'Open to consult':'bc','Open to mentor':'bm','Open to network':'bn','Open to work':'bw'};
  var OPENCOL={'Open to consult':'#0878b8','Open to mentor':'#7b3fa0','Open to network':'#e08a1e','Open to work':'#2e9b4f'};
  var OPENICON={
    'Open to mentor':'<polygon points="30,19 44,26 30,33 16,26" fill="COL"/><path d="M22 29.5v6c0 2.2 3.6 4 8 4s8-1.8 8-4v-6l-8 4z" fill="COL"/><line x1="42" y1="27" x2="42" y2="36" stroke="COL" stroke-width="1.8"/><circle cx="42" cy="37.5" r="1.8" fill="COL"/>',
    'Open to consult':'<polygon points="30,17 33.3,26 42.8,26.4 35.4,32.4 38,41.6 30,36.4 22,41.6 24.6,32.4 17.2,26.4 26.7,26" fill="COL"/>',
    'Open to network':'<g stroke="COL" stroke-width="2.4" fill="none"><line x1="22" y1="36" x2="38" y2="36"/><line x1="22" y1="36" x2="30" y2="23"/><line x1="38" y1="36" x2="30" y2="23"/></g><circle cx="22" cy="36" r="4.2" fill="COL"/><circle cx="38" cy="36" r="4.2" fill="COL"/><circle cx="30" cy="23" r="4.2" fill="COL"/>',
    'Open to work':'<rect x="19" y="26" width="22" height="15" rx="2.5" fill="COL"/><path d="M25 26v-3.5a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2V26" stroke="COL" stroke-width="2.4" fill="none"/><rect x="19" y="32" width="22" height="2" fill="#fff"/>'};
  function seal(n){var c=OPENCOL[n],pts=[],k;for(k=0;k<32;k++){var r=k%2?25.5:29.5,a=Math.PI*2*k/32;pts.push((30+r*Math.sin(a)).toFixed(1)+','+(30-r*Math.cos(a)).toFixed(1))}
    return '<svg viewBox="0 0 60 78" width="100%" aria-hidden="true" focusable="false"><path d="M18 52 L12 76 L22 70 L28 77 L31 54Z" fill="'+c+'" opacity=".85"/><path d="M42 52 L48 76 L38 70 L32 77 L29 54Z" fill="'+c+'" opacity=".7"/><polygon points="'+pts.join(' ')+'" fill="'+c+'"/><circle cx="30" cy="30" r="21" fill="#fff"/><circle cx="30" cy="30" r="19" fill="none" stroke="'+c+'" stroke-width="1.5" stroke-dasharray="2 2.4"/>'+OPENICON[n].replace(/COL/g,c)+'</svg>'}
  (function(){var st=document.createElement('style');st.textContent='.pbye{position:fixed;inset:0;z-index:9800;background:rgba(10,25,40,.55);display:flex;align-items:center;justify-content:center;padding:16px}.pbyebox{background:#fff;border-radius:12px;max-width:440px;width:100%;padding:22px 24px;box-shadow:0 12px 40px rgba(0,0,0,.3)}.pbyebox h2{margin:0 0 8px;font-size:1.3rem;color:#0b2f57}.pbyebox p{margin:0 0 10px}.pbyerow{display:flex;gap:10px;justify-content:flex-end;flex-wrap:wrap;margin-top:14px}.pbyehi{outline:3px solid #e6a700;outline-offset:2px}.pbadges{display:flex;flex-wrap:wrap;gap:6px 12px;margin:8px 0 6px}.pbadge{display:inline-flex;flex-direction:column;align-items:center;width:76px;text-align:center;cursor:default}.pbadge svg{display:block;width:62px;height:auto;filter:drop-shadow(0 2px 2px rgba(0,0,0,.25))}.pbadge b{display:block;margin-top:-2px;font:800 .64rem/1.15 var(--body,inherit);letter-spacing:.04em;text-transform:uppercase}.pbadge.bw b{color:#14612d}.pbadge.bc b{color:#0b4f82}.pbadge.bn b{color:#8a4a00}.pbadge.bm b{color:#5a2a78}.pyrs{margin:-4px 0 10px;color:#4b5b68;font-weight:600}.dircard .dav{display:flex;flex-direction:column;align-items:center;gap:2px;flex:0 0 auto}.dircard .dav .pbadges{margin:2px 0 0;gap:2px 4px;max-width:144px;justify-content:center}.dircard .dav .pbadge{width:66px}.dircard .dav .pbadge svg{width:50px}.dircard .dav .pbadge b{font-size:.56rem}.pnote{font-size:.85rem;color:var(--muted,#555);margin:4px 0 0}.pavhead .pbadges{margin-top:8px}.pmeter{margin:6px 0 12px}.pmtxt{margin:0 0 4px;font-size:.88rem;font-weight:700;color:#0b2f57}.pmbar{height:8px;border-radius:6px;background:#dbe6f1;overflow:hidden}.pmbar span{display:block;height:100%;background:#2e9b4f;transition:width .25s}';document.head.appendChild(st)})();
  function badges(arr){var w=el('div','pbadges');w.setAttribute('aria-label','Open to');(arr||[]).slice().sort().forEach(function(n){if(!OPENTIP[n])return;var b=el('div','pbadge '+OPENCLS[n]);b.title=OPENTIP[n];b.innerHTML=seal(n);b.appendChild(el('b','',n.replace('Open to ','Open to\n')));b.lastChild.style.whiteSpace='pre-line';w.appendChild(b)});return w.children.length?w:null}
  function groupOpen(sel){var d=group('Open to','open_to',sel);d.insertBefore(el('p','pnote','Only signed in members can see this. You can change it any time.'),d.children[1]);return d}
  function edit(opt){
    var u=A.user;if(!u)return;var md=u.user_metadata||{};
    var m=modal('Your member profile'),b=m.box;
    b.appendChild(el('p','hint','Other signed in members can open this when they click your name in the forum. Your email and phone stay private unless you choose to share them below.'));
    if(opt&&opt.welcome){var wp=el('p','hint','Welcome to ASRA. Take a minute to tell other members about yourself. You can skip this and finish it later with the Update member profile button at the top of any page.');wp.style.fontWeight='700';b.insertBefore(wp,b.children[1]||null)}
    var f=el('form','f');f.noValidate=true;
    var fn=inp('text',40),ln=inp('text',40),sd=inp('checkbox');fn.autocomplete='given-name';ln.autocomplete='family-name';sd.checked=true;
    var name={get value(){return (fn.value.trim()+' '+ln.value.trim()).trim()},set value(v){v=String(v||'').trim();var i=v.lastIndexOf(' ');if(i<0){fn.value=v;ln.value=''}else{fn.value=v.slice(0,i).trim();ln.value=v.slice(i+1).trim()}},focus:function(){(fn.value.trim()?ln:fn).focus()}};
    var co=inp('text',100),role=inp('text',100),yrs=inp('number',2),exp=inp('text',200),bio=el('textarea'),li=inp('url',200),web=inp('text',200),em=inp('email',120),ph=inp('tel',40),se=inp('checkbox'),sp=inp('checkbox');
    bio.maxLength=600;yrs.min='0';yrs.max='70';yrs.step='1';yrs.inputMode='numeric';yrs.style.maxWidth='120px';
    var photo={blob:null,remove:false,url:null,prev:null},ph0=el('div','photorow'),phBox=el('span','photoav'),phBtns=el('div','photobtns'),phAdd=el('button','btn line','Add a photo'),phDel=el('button','btn line','Remove photo'),phFile=inp('file');
    phFile.accept='image/*';phFile.hidden=true;phAdd.type='button';phDel.type='button';phDel.hidden=true;phBtns.appendChild(phAdd);phBtns.appendChild(phDel);phBtns.appendChild(phFile);ph0.appendChild(phBox);ph0.appendChild(phBtns);
    function paintPhoto(){phBox.innerHTML='';var shown=photo.prev||(photo.remove?'':photo.url);phBox.appendChild(avatarEl(shown,name.value||md.full_name||u.email,72));phAdd.textContent=shown?'Change photo':'Add a photo';phDel.hidden=!shown}
    phAdd.onclick=function(){phFile.value='';phFile.click()};
    phDel.onclick=function(){photo.blob=null;if(photo.prev){URL.revokeObjectURL(photo.prev);photo.prev=null}photo.remove=true;paintPhoto()};
    phFile.addEventListener('change',function(){var fl=phFile.files&&phFile.files[0];if(!fl)return;
      if(!/^image\//.test(fl.type)){say('Please choose a picture file.',true);return}
      var c=cropper(fl,function(blob,err){c.remove();f.style.display='';if(err){say(err,true);return}
        if(blob){photo.blob=blob;photo.remove=false;if(photo.prev)URL.revokeObjectURL(photo.prev);photo.prev=URL.createObjectURL(blob);paintPhoto()}});
      f.style.display='none';b.appendChild(c)});
    var meter=el('div','pmeter'),mbar=el('div','pmbar'),mfill=el('span'),mtxt=el('p','pmtxt');mbar.appendChild(mfill);meter.appendChild(mtxt);meter.appendChild(mbar);f.appendChild(meter);
    function meterUpdate(){
      var shown=photo.prev||(photo.remove?'':photo.url);
      var items=[['your first and last name',(fn.value.trim()&&ln.value.trim())?'ok':''],['company',co.value.trim()],['role',role.value.trim()],['a photo',shown],['a short description',bio.value.trim()],['LinkedIn',li.value.trim()],['a type, product or skill',f.querySelector('input[data-k=types]:checked,input[data-k=products]:checked,input[data-k=skills]:checked')]];
      var done=items.filter(function(i){return i[1]}).length,miss=items.filter(function(i){return !i[1]}).map(function(i){return i[0]});
      var pc=Math.round(done*100/items.length);mfill.style.width=pc+'%';
      mtxt.textContent='Profile '+pc+' percent complete'+(miss.length?'. Still to add: '+miss.join(', ')+'.':'. Nicely done.')}
    f.addEventListener('input',meterUpdate);f.addEventListener('change',meterUpdate);
    setTimeout(meterUpdate,0);setTimeout(meterUpdate,1500);
    f.appendChild(ph0);
    f.appendChild(field('pf_fn','First name *',fn));f.appendChild(field('pf_ln','Last name *',ln,'Your first and last name always show to other members.'));f.appendChild(field('pf_co','Company',co));f.appendChild(field('pf_web','Company website',web,'Optional. Your company name will link to it. For example www.yourcompany.com'));f.appendChild(field('pf_role','Current role',role));f.appendChild(field('pf_yrs','Years of A&H experience',yrs,'Optional. Whole years in accident and health.'));
    var gw=el('div','pgroups');f.appendChild(gw);
    f.appendChild(field('pf_exp','Anything else you are known for',exp,'Optional. Separate with commas.'));
    f.appendChild(field('pf_bio','Short description',bio,'Up to 600 characters.'));
    f.appendChild(field('pf_li','LinkedIn profile link',li,'For example https://www.linkedin.com/in/yourname'));
    var h0=el('h3','','Member Directory');h0.style.margin='14px 0 4px';f.appendChild(h0);
    var r0=el('label','fcheck');r0.appendChild(sd);r0.appendChild(document.createTextNode(' List me in the Member Directory'));f.appendChild(r0);
    f.appendChild(el('p','hint','If you are listed, other members always see your first and last name. Everything else on your profile is optional. Clear the box to leave the directory entirely.'));
    var h=el('h3','','Contact details (optional)');h.style.margin='14px 0 4px';f.appendChild(h);
    var r1=el('label','fcheck');r1.appendChild(se);r1.appendChild(document.createTextNode(' Let other members see my email address'));f.appendChild(r1);
    f.appendChild(field('pf_em','Email to show',em));
    var r2=el('label','fcheck');r2.appendChild(sp);r2.appendChild(document.createTextNode(' Let other members see my phone number'));f.appendChild(r2);
    f.appendChild(field('pf_ph','Phone to show',ph));
    var row=el('div','rrow'),save=el('button','btn','Save profile'),cancel=el('button','btn line','Cancel'),out=el('div','out');save.type='submit';cancel.type='button';
    var prev=el('button','btn line','Preview profile');prev.type='button';
    prev.onclick=function(){
      var shown=photo.prev||(photo.remove?'':photo.url),site=web.value.trim();
      var d={display_name:name.value.trim()||'Member',company:co.value.trim()||null,role_title:role.value.trim()||null,ah_years:yearsOf(yrs.value),website:site||null,expertise:tags(exp.value).join(', ')||null,open_to:picked(f,'open_to'),member_types:picked(f,'types'),products:picked(f,'products'),skills:picked(f,'skills'),bio:bio.value.trim()||null,linkedin:li.value.trim()||null,avatar_url:shown||null,email:se.checked?(em.value.trim()||null):null,phone:sp.checked?(ph.value.trim()||null):null};
      var pm=modal('Preview of your profile'),pb=pm.box,body=el('div');
      pb.appendChild(el('p','hint','This is how other signed in members see your profile. Nothing is saved until you press Save profile.'));pb.appendChild(body);
      fill(body,d,d.display_name,pb.querySelector('h2'));
      var pr=el('div','rrow'),pc=el('button','btn','Back to editing');pc.type='button';pc.onclick=pm.close;pr.appendChild(pc);pb.appendChild(pr)};
    row.appendChild(cancel);row.appendChild(prev);row.appendChild(save);f.appendChild(row);f.appendChild(out);b.appendChild(f);cancel.onclick=m.close;
    name.value=md.full_name||'';co.value=md.company||'';em.value=u.email||'';paintPhoto();
    gw.appendChild(groupOpen([]));gw.appendChild(group('Professional type','types',[]));gw.appendChild(group('Products I work with','products',[]));gw.appendChild(group('My skills','skills',[]));
    var loaded=false,saved=false;
    m.beforeClose=function(){
      if(saved||!loaded||li.value.trim()||bio.value.trim())return true;
      try{if(sessionStorage.getItem('asraPfBye'))return true;sessionStorage.setItem('asraPfBye','1')}catch(e){}
      var ov=el('div','pbye'),bx=el('div','pbyebox');ov.setAttribute('role','dialog');ov.setAttribute('aria-modal','true');ov.setAttribute('aria-label','Before you go');
      bx.appendChild(el('h2','','Before you go'));
      bx.appendChild(el('p','','Members who add their LinkedIn link or a few words about what they do and their company are much easier for other members to find and reach.'));
      bx.appendChild(el('p','','It only takes a minute. Add at least one of them now?'));
      var rw=el('div','pbyerow'),skip=el('button','btn line','Skip for now'),add=el('button','btn','Add it now');skip.type='button';add.type='button';
      rw.appendChild(skip);rw.appendChild(add);bx.appendChild(rw);ov.appendChild(bx);document.body.appendChild(ov);add.focus();
      function done(){ov.remove();document.removeEventListener('keydown',k)}
      function k(e){if(e.key==='Escape'){e.stopPropagation();done();m.force()}}
      document.addEventListener('keydown',k);
      skip.onclick=function(){done();m.force()};
      add.onclick=function(){done();[li,bio].forEach(function(x){x.classList.add('pbyehi')});li.scrollIntoView({block:'center',behavior:'smooth'});setTimeout(function(){li.focus()},300)};
      return false};
    A.client.from('member_profiles').select('*').eq('user_id',u.id).maybeSingle().then(function(r){loaded=true;var d=r&&r.data;if(!d)return;
      name.value=d.display_name||name.value;co.value=d.company||'';role.value=d.role_title||'';yrs.value=d.ah_years==null?'':d.ah_years;exp.value=d.expertise||'';bio.value=d.bio||'';li.value=d.linkedin||'';photo.url=d.avatar_url||null;paintPhoto();web.value=d.website||'';
      gw.innerHTML='';gw.appendChild(groupOpen(d.open_to||[]));gw.appendChild(group('Professional type','types',d.member_types||[]));gw.appendChild(group('Products I work with','products',d.products||[]));gw.appendChild(group('My skills','skills',d.skills||[]));
      sd.checked=d.show_in_directory!==false;se.checked=!!d.share_email;sp.checked=!!d.share_phone;if(d.contact_email)em.value=d.contact_email;ph.value=d.phone||''});
    function say(t,bad){out.className='out show';out.textContent=t;out.style.borderColor=bad?'#9b2c2c':''}
    f.addEventListener('submit',function(e){e.preventDefault();
      if(!fn.value.trim()){say('Please enter your first name.',true);fn.focus();return}
      if(!ln.value.trim()){say('Please enter your last name.',true);ln.focus();return}
      var site=safeSite(web.value);if(site===null){say('Enter a website address such as www.yourcompany.com.',true);web.focus();return}
      if(yrs.value.trim()&&yearsOf(yrs.value)===null){say('Years of A&H experience should be a whole number from 0 to 70.',true);yrs.focus();return}
      var link=safeLinkedIn(li.value);if(link===null){say('The LinkedIn link should be a linkedin.com address.',true);li.focus();return}
      if(se.checked&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em.value.trim())){say('Enter the email address you want to show.',true);em.focus();return}
      if(sp.checked&&!ph.value.trim()){say('Enter the phone number you want to show.',true);ph.focus();return}
      save.disabled=true;say('Saving...');
      var oldPath=pathOf(photo.url),newUrl=photo.url,chain=Promise.resolve();
      if(photo.blob){var np=u.id+'/'+Date.now()+'.jpg';
        chain=A.client.storage.from('avatars').upload(np,photo.blob,{contentType:'image/jpeg'}).then(function(r){if(r.error)throw r.error;newUrl=A.client.storage.from('avatars').getPublicUrl(np).data.publicUrl})}
      else if(photo.remove)newUrl=null;
      chain.then(function(){
      var row={user_id:u.id,display_name:name.value.trim(),company:co.value.trim()||null,role_title:role.value.trim()||null,ah_years:yearsOf(yrs.value),expertise:tags(exp.value).join(', ')||null,open_to:picked(f,'open_to'),member_types:picked(f,'types'),products:picked(f,'products'),skills:picked(f,'skills'),bio:bio.value.trim()||null,linkedin:link||null,website:site||null,avatar_url:newUrl||null,
        show_in_directory:sd.checked,share_email:se.checked,contact_email:em.value.trim()||null,share_phone:sp.checked,phone:ph.value.trim()||null,updated_at:new Date().toISOString()};
      return A.client.from('member_profiles').upsert(row,{onConflict:'user_id'}).then(function(r){
        if(r.error&&/ah_years/.test(r.error.message||'')){delete row.ah_years;return A.client.from('member_profiles').upsert(row,{onConflict:'user_id'})}return r}).then(function(r){
        save.disabled=false;if(r.error){say('We could not save your profile. '+r.error.message,true);return}
        if(oldPath&&(photo.blob||photo.remove)&&u.id===oldPath.split('/')[0])A.client.storage.from('avatars').remove([oldPath]);
        delete cache[u.id];
        A.client.auth.updateUser({data:{full_name:row.display_name,company:row.company||''}});
        saved=true;say('Saved. Thank you.');setTimeout(m.close,900)})}).catch(function(err){save.disabled=false;say('We could not save your photo. '+(err&&err.message||''),true)})})
  }
  var cache={};
  function get(id){if(cache[id])return cache[id];
    cache[id]=A.client.from('member_profiles_public').select('*').eq('user_id',id).maybeSingle().then(function(r){return(r&&r.data)||null},function(){delete cache[id];return null});return cache[id]}
  function fill(body,d,fallbackName,titleEl){
    body.innerHTML='';
    if(!d){body.appendChild(el('p','','This member has not filled in a profile yet.'));return}
    if(titleEl){titleEl.textContent=d.display_name||fallbackName||'Member profile';var pe=titleEl.parentNode.querySelector('.pavhead');if(!pe){pe=el('div','pavhead');titleEl.parentNode.insertBefore(pe,titleEl)}pe.innerHTML='';pe.appendChild(avatarEl(d.avatar_url,d.display_name||fallbackName,64))}
    if(d.role_title||d.company){var sp0=el('p','prsub');if(d.role_title)sp0.appendChild(document.createTextNode(d.role_title+(d.company?' at ':'')));if(d.company){var ws=safeSite(d.website);if(ws){var ca=el('a','cowl',d.company);ca.title='Opens the company website';ca.href=ws;ca.target='_blank';ca.rel='noopener';sp0.appendChild(ca)}else sp0.appendChild(document.createTextNode(d.company))}body.appendChild(sp0)}
    if(d.ah_years!=null&&d.ah_years!==''){body.appendChild(el('p','pyrs',yearsText(+d.ah_years)))}
    var ob=badges(d.open_to);if(ob){var pav=titleEl&&titleEl.parentNode.querySelector('.pavhead');if(pav)pav.appendChild(ob);else body.appendChild(ob)}
    if(d.bio){var p=el('p','',d.bio);p.style.whiteSpace='pre-wrap';body.appendChild(p)}
    [['Professional type',d.member_types],['Products',d.products],['Skills',d.skills],['Also known for',tags(d.expertise)]].forEach(function(x){if(x[1]&&x[1].length){var w=el('p','');w.appendChild(el('strong','',x[0]+': '));w.appendChild(document.createTextNode(x[1].join(', ')));body.appendChild(w)}});
    var l=safeLinkedIn(d.linkedin);if(l){var p2=el('p',''),a=el('a','','LinkedIn profile');a.href=l;a.target='_blank';a.rel='noopener';p2.appendChild(a);body.appendChild(p2)}
    var any=false;
    if(d.email){any=true;var p3=el('p',''),a3=el('a','',d.email);a3.href='mailto:'+d.email;a3.target='_blank';a3.rel='noopener';p3.appendChild(el('strong','','Email: '));p3.appendChild(a3);body.appendChild(p3)}
    if(d.phone){any=true;var p4=el('p','');p4.appendChild(el('strong','','Phone: '));p4.appendChild(document.createTextNode(d.phone));body.appendChild(p4)}
    if(!any)body.appendChild(el('p','hint','This member has not shared contact details.'))}
  function view(id,fallbackName){
    hideCard(true);
    var m=modal(fallbackName||'Member profile'),b=m.box,body=el('div');b.appendChild(body);body.appendChild(el('p','hint','Loading...'));
    var row=el('div','rrow'),c=el('button','btn line','Close');c.type='button';c.onclick=m.close;row.appendChild(c);
    get(id).then(function(d){fill(body,d,fallbackName,b.querySelector('h2'));b.appendChild(row)})}
  /* Hover card: appears when you point at or tab to a name, stays while the pointer is on it or the card. Clicking opens the full popup. */
  var card=null,showT=null,hideT=null;
  function hideCard(now){clearTimeout(showT);clearTimeout(hideT);var go=function(){if(card){card.remove();card=null}};if(now)go();else hideT=setTimeout(go,250)}
  function hover(anchor,id,name){
    if(anchor.__hov)return;anchor.__hov=true;
    function open(){clearTimeout(hideT);clearTimeout(showT);showT=setTimeout(function(){
      if(card)card.remove();
      var c=el('div','pcard');c.setAttribute('role','tooltip');var h=el('strong','pcname',name||'Member');c.appendChild(h);var body=el('div');body.appendChild(el('p','hint','Loading...'));c.appendChild(body);
      c.addEventListener('mouseenter',function(){clearTimeout(hideT)});c.addEventListener('mouseleave',function(){hideCard()});
      document.body.appendChild(c);card=c;
      var r=anchor.getBoundingClientRect(),w=c.offsetWidth,left=Math.min(Math.max(8,r.left),window.innerWidth-w-8),below=r.bottom+6;
      c.style.left=(left+window.scrollX)+'px';c.style.top=(below+window.scrollY)+'px';
      get(id).then(function(d){if(card!==c)return;fill(body,d,name,h);
        var r2=anchor.getBoundingClientRect();if(r2.bottom+6+c.offsetHeight>window.innerHeight&&r2.top>c.offsetHeight+10)c.style.top=(r2.top-c.offsetHeight-6+window.scrollY)+'px'})},280)}
    anchor.addEventListener('mouseenter',open);anchor.addEventListener('focus',open);
    anchor.addEventListener('mouseleave',function(){clearTimeout(showT);hideCard()});anchor.addEventListener('blur',function(){clearTimeout(showT);hideCard()});
    open()}
  window.ASRAProfile={badges:badges,avatar:avatarEl,safeImg:safeImg,safeSite:safeSite,safeLinkedIn:safeLinkedIn,edit:edit,view:view,hover:hover,lists:LISTS,get:get,all:function(){return A.client.from('member_profiles_public').select('*').neq('show_in_directory',false).order('display_name')}};
})();
