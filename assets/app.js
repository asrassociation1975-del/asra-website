/* LAUNCH: paste the Formspree form URL between the quotes, for example https://formspree.io/f/xxxxxxxx */
window.ASRA_FORM_ENDPOINT='https://formspree.io/f/mjyrvyjl';
(function(){
  var mb=document.getElementById('menuBtn'),nav=document.getElementById('mainNav');
  mb.addEventListener('click',function(){
    var o=nav.classList.toggle('open');mb.setAttribute('aria-expanded',o?'true':'false');
  });

  var pb=document.getElementById('postBtn'),post=document.getElementById('post1');
  if(pb)pb.addEventListener('click',function(){
    var o=post.classList.toggle('open');
    pb.textContent=o?'Show less':'Read more';
    pb.setAttribute('aria-expanded',o?'true':'false');
  });

  if(document.getElementById('j_type'))document.getElementById('j_type').addEventListener('input',function(){
    var v=this.value.trim();
    var known=['Administrator','Broker','Consultant','Reinsurer','Service provider','Underwriter'];
    document.getElementById('j_other_wrap').hidden=!(v&&known.indexOf(v)<0);
  });

  function checked(name){
    var other=document.getElementById(name.charAt(0)+'_city_other');
    return Array.prototype.map.call(document.querySelectorAll('input[name="'+name+'"]:checked'),function(i){
      if(i.value==='Other'){var o=other?other.value.trim():'';return o?'Other: '+o:'Other';}
      return i.value;
    }).join(', ');
  }
  ['e','j'].forEach(function(p){
    var cb=document.getElementById(p+'_city_other_cb'),wrap=document.getElementById(p+'_city_other_wrap');
    if(!cb)return;
    cb.addEventListener('change',function(){
      wrap.hidden=!cb.checked;
      if(cb.checked)document.getElementById(p+'_city_other').focus();
    });
    cb.form.addEventListener('reset',function(){wrap.hidden=true;});
  });
  function val(id){return document.getElementById(id).value.trim()}
  function prepare(formId,outId,subject,build,required,side){
    var fm0=document.getElementById(formId);if(!fm0)return;
    fm0.addEventListener('submit',function(ev){
      ev.preventDefault();
      var out=document.getElementById(outId);
      for(var i=0;i<required.length;i++){
        if(!val(required[i])){document.getElementById(required[i]).focus();out.className='out show';out.textContent='Please fill in the required fields marked with an asterisk.';return;}
      }
      var body=build();
      var form=document.getElementById(formId);
      if(form.querySelector('.hp').value){return;}
      if(side){try{side()}catch(e){}}
      out.className='out show';
      out.innerHTML='';
      var endpoint=window.ASRA_FORM_ENDPOINT||'';
      function showDraft(msg){
        var p=document.createElement('div');
        p.innerHTML=msg+' You can also send it to <a href="mailto:ASRAssociation@Outlook.com" target="_blank" rel="noopener">ASRAssociation@Outlook.com</a>.';
        var pre=document.createElement('pre');
        pre.textContent='Subject: '+subject()+'\n\n'+body;
        var b=document.createElement('button');
        b.className='btn';b.type='button';b.textContent='Copy message';
        b.addEventListener('click',function(){
          try{navigator.clipboard.writeText(pre.textContent).then(function(){b.textContent='Copied'},function(){b.textContent='Select the text and copy it'})}catch(e){b.textContent='Select the text and copy it'}
        });
        out.appendChild(p);out.appendChild(pre);out.appendChild(b);
      }
      if(!endpoint){
        showDraft('<strong>Sending is switched on when the site launches.</strong> Your message is ready to copy. Nothing has been sent.');
        return;
      }
      var btn=form.querySelector('button[type=submit]');
      btn.disabled=true;out.textContent='Sending...';
      var payload={_subject:subject(),message:body};
      var em=form.querySelector('input[type=email]');
      if(em)payload.email=em.value.trim();
      fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json','Accept':'application/json'},body:JSON.stringify(payload)})
        .then(function(r){
          btn.disabled=false;out.innerHTML='';
          if(r.ok){out.textContent='Thank you. Your message was sent and a member of the ASRA board will reply by email.';form.reset();}
          else{showDraft('<strong>We could not send your message.</strong> Please copy it and email it instead.');}
        })
        .catch(function(){btn.disabled=false;out.innerHTML='';showDraft('<strong>We could not send your message.</strong> Please copy it and email it instead.');});
    });
  }
  prepare('contactForm','contactOut',function(){return val('c_subject')},function(){
    return 'Name: '+val('c_name')+'\nEmail: '+val('c_email')+'\nPhone: '+val('c_phone')+'\nCompany: '+val('c_company')+'\n\n'+val('c_msg');
  },['c_name','c_email','c_subject','c_msg']);
  prepare('sugForm','sugOut',function(){return 'Suggestion box: '+val('s_type')},function(){
    return 'Name: '+val('s_name')+'\nEmail: '+val('s_email')+'\nCompany: '+val('s_company')+'\nSent from: '+(document.referrer||location.href)+'\nAbout: '+val('s_type')+'\n\n'+val('s_msg');
  },['s_name','s_email','s_type','s_msg']);
  prepare('eventForm','eventOut',function(){return 'Event notice list'},function(){
    return 'Name: '+val('e_name')+'\nEmail: '+val('e_email')+'\nCities: '+(checked('e_city')||'Any');
  },['e_name','e_email']);
  prepare('joinForm','joinOut',function(){return 'Membership application'},function(){
    var s='Name: '+val('j_name')+'\nEmail: '+val('j_email')+'\nCompany: '+val('j_company')+'\nTitle: '+val('j_title')+'\nRole: '+val('j_type');
    if(val('j_lines'))s+='\nLines of business: '+val('j_lines');
    s+='\nCities: '+(checked('j_city')||'Any');
    if(val('j_note'))s+='\n\n'+val('j_note');
    return s;
  },['j_name','j_email','j_company'],function(){
    var c=window.ASRA_SUPABASE||{};if(!c.url)return;
    fetch(c.url+'/functions/v1/desk-mail',{method:'POST',headers:{'Content-Type':'application/json',apikey:c.anonKey,Authorization:'Bearer '+c.anonKey},keepalive:true,
      body:JSON.stringify({action:'joinsubmit',hp:'',name:val('j_name'),email:val('j_email'),company:val('j_company'),title:val('j_title'),type:val('j_type'),lines:val('j_lines'),cities:checked('j_city'),note:val('j_note')})}).catch(function(){});
  });
})();


/* Member forum, review version. Sample data lives in this browser only. */
(function(){
  var KEY='asraForumDemo1',app=document.getElementById('forumApp');
  var mem=null;
  function now(){return new Date().toISOString()}
  function seed(){
    return {
      nextId:20,session:null,
      users:[
        {id:1,name:'Sample Board Admin',email:'admin@example.com',password:'demo',company:'ASRA Board',title:'Board member',type:'Board',status:'approved',admin:true,joined:'2026-01-05T12:00:00Z'},
        {id:2,name:'Sample Member',email:'member@example.com',password:'demo',company:'Example Brokerage',title:'Account Executive',type:'Broker',status:'approved',admin:false,joined:'2026-02-10T12:00:00Z'},
        {id:3,name:'Pat Pending',email:'pending@example.com',password:'demo',company:'Example Underwriters',title:'Underwriter',type:'Underwriter',status:'pending',admin:false,joined:'2026-11-28T12:00:00Z'}
      ],
      topics:[
        {id:10,title:'Welcome to the ASRA member forum',body:'This is a sample topic. Introduce yourself, your company and the lines of business you work in.',author:1,date:'2026-02-01T12:00:00Z',pinned:true,replies:[
          {id:11,body:'Glad to be here. I place accident and health programs for associations.',author:2,date:'2026-02-11T12:00:00Z'}]},
        {id:12,title:'Looking for stop loss market contacts',body:'Sample question: who is writing medical stop loss for small groups right now?',author:2,date:'2026-03-02T12:00:00Z',pinned:false,replies:[]}
      ],
      jobs:[]
    };
  }
  function load(){
    try{var s=localStorage.getItem(KEY);if(s)return JSON.parse(s)}catch(e){}
    return mem||(mem=seed());
  }
  var db=load();
  if(!db.jobs)db.jobs=[];
  db.jobs=db.jobs.filter(function(j){return [30,31,32].indexOf(j.id)<0});
  function save(){mem=db;try{localStorage.setItem(KEY,JSON.stringify(db))}catch(e){}}
  var ui={tab:'discussion',auth:'signin',topic:null,adminTab:'pending',msg:'',err:''};

  function el(tag,props){
    var e=document.createElement(tag);
    if(props)Object.keys(props).forEach(function(k){
      if(k==='class')e.className=props[k];
      else if(k==='text')e.textContent=props[k];
      else if(k.indexOf('on')===0)e.addEventListener(k.slice(2),props[k]);
      else e.setAttribute(k,props[k]);
    });
    for(var i=2;i<arguments.length;i++){var c=arguments[i];if(c==null)continue;e.appendChild(typeof c==='string'?document.createTextNode(c):c)}
    return e;
  }
  function user(id){return db.users.filter(function(u){return u.id===id})[0]}
  function me(){return db.session?user(db.session):null}
  function fmt(d){return new Date(d).toLocaleDateString('en-US',{year:'numeric',month:'short',day:'numeric'})}
  function field(id,label,type,extra){
    var i=el('input',{id:id,type:type||'text'});
    if(extra)Object.keys(extra).forEach(function(k){i.setAttribute(k,extra[k])});
    return el('div',{class:'field'},el('label',{for:id,text:label}),i);
  }
  function go(){ui.msg='';ui.err='';render()}
  function notice(){
    var f=document.createDocumentFragment();
    if(ui.msg)f.appendChild(el('div',{class:'okmsg',role:'status',text:ui.msg}));
    if(ui.err)f.appendChild(el('div',{class:'err',role:'alert',text:ui.err}));
    return f;
  }

  function authView(){
    var box=el('div',{class:'box'});
    var tabs=el('div',{class:'tabs',role:'tablist'});
    [['signin','Member sign in'],['register','Register']].forEach(function(t){
      tabs.appendChild(el('button',{type:'button',role:'tab','aria-selected':ui.auth===t[0]?'true':'false',text:t[1],onclick:function(){ui.auth=t[0];ui.msg='';ui.err='';render()}}));
    });
    box.appendChild(tabs);
    box.appendChild(el('div',{style:'height:14px'}));
    box.appendChild(notice());
    if(ui.auth==='signin'){
      var f=el('form',{class:'f',novalidate:'novalidate',style:'border:0;padding:0'});
      f.appendChild(field('fi_email','Email','email',{autocomplete:'email'}));
      f.appendChild(field('fi_pw','Password','password',{autocomplete:'current-password'}));
      f.appendChild(el('button',{class:'btn',type:'submit',text:'Member sign in'}));
      f.appendChild(el('button',{class:'small',type:'button',text:'Forgot password?',onclick:function(){ui.msg='In the live site, a reset link is emailed to the address on the account.';ui.err='';render()}}));
      f.addEventListener('submit',function(ev){
        ev.preventDefault();
        var em=document.getElementById('fi_email').value.trim().toLowerCase(),pw=document.getElementById('fi_pw').value;
        var u=db.users.filter(function(x){return x.email.toLowerCase()===em&&x.password===pw})[0];
        if(!u){ui.err='That email and password do not match. Check them and try again.';render();return}
        db.session=u.id;save();ui.tab='discussion';ui.topic=null;go();
      });
      box.appendChild(f);
      var q=el('div',{class:'quick'},el('strong',{text:'Review shortcuts:'}));
      [['Sign in as board admin',1],['Sign in as approved member',2],['Sign in as pending member',3]].forEach(function(p){
        q.appendChild(el('button',{class:'small',type:'button',text:p[0],onclick:function(){db.session=p[1];save();ui.tab='discussion';ui.topic=null;go()}}));
      });
      box.appendChild(q);
    }else{
      box.appendChild(el('p',{text:'Registration is reviewed by the ASRA board. You can read and post once you are approved.'}));
      var g=el('form',{class:'f',novalidate:'novalidate',style:'border:0;padding:0'});
      g.appendChild(field('fr_name','Your name *','text',{autocomplete:'name'}));
      g.appendChild(field('fr_email','Email *','email',{autocomplete:'email'}));
      var cols=el('div',{class:'cols'},field('fr_company','Company *','text',{autocomplete:'organization'}),field('fr_title','Title','text',{autocomplete:'organization-title'}));
      g.appendChild(cols);
      var dl=el('datalist',{id:'fr_types'});
      ['Administrator','Broker','Consultant','Reinsurer','Service provider','Underwriter'].forEach(function(o){dl.appendChild(el('option',{value:o}))});
      var tf=field('fr_type','What best describes you?','text',{list:'fr_types'});
      tf.appendChild(dl);tf.appendChild(el('span',{class:'hint',text:'Pick one or type your own.'}));
      g.appendChild(tf);
      g.appendChild(field('fr_pw','Password (at least 8 characters) *','password',{autocomplete:'new-password'}));
      g.appendChild(el('button',{class:'btn',type:'submit',text:'Request membership'}));
      g.addEventListener('submit',function(ev){
        ev.preventDefault();
        function v(i){return document.getElementById(i).value.trim()}
        var email=v('fr_email').toLowerCase();
        if(!v('fr_name')||!email||!v('fr_company')||!v('fr_pw')){ui.err='Please fill in every field marked with an asterisk.';render();return}
        if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)){ui.err='That email address does not look right.';render();return}
        if(v('fr_pw').length<8){ui.err='Your password needs at least 8 characters.';render();return}
        if(db.users.some(function(u){return u.email.toLowerCase()===email})){ui.err='An account with that email already exists. Try signing in.';render();return}
        db.users.push({id:db.nextId++,name:v('fr_name'),email:email,password:v('fr_pw'),company:v('fr_company'),title:v('fr_title'),type:v('fr_type'),status:'pending',admin:false,joined:now()});
        save();ui.auth='signin';ui.msg='Thank you. Your request is with the ASRA board. You will receive an email once you are approved. (Review version: no email is sent.)';render();
      });
      box.appendChild(g);
    }
    return box;
  }

  function waitView(u){
    var t={pending:['Your request is awaiting approval','A member of the ASRA board will review it. You will get an email when it is approved.'],rejected:['Your request was not approved','Please contact the ASRA board if you think this is a mistake.'],suspended:['Your account is suspended','Please contact the ASRA board.']}[u.status];
    return el('div',{class:'box'},el('h2',{text:t[0]}),el('p',{text:t[1]}),
      el('button',{class:'small',type:'button',text:'Sign out',onclick:signOut}));
  }
  function signOut(){db.session=null;save();ui.topic=null;ui.auth='signin';go()}

  function whoBar(u){
    return el('div',{class:'who'},
      el('span',{},el('strong',{text:u.name}),' · '+u.company+(u.admin?' · Board admin':'')),
      el('button',{class:'small',type:'button',text:'Sign out',onclick:signOut}));
  }

  function discussion(u){
    var box=el('div',{class:'box'});
    if(ui.topic){
      var t=db.topics.filter(function(x){return x.id===ui.topic})[0];
      if(!t){ui.topic=null;return discussion(u)}
      box.appendChild(el('button',{class:'small',type:'button',text:'Back to all topics',onclick:function(){ui.topic=null;go()}}));
      box.appendChild(el('h2',{style:'margin-top:16px',text:t.title}));
      var acts=el('div',{class:'acts'});
      if(u.admin){
        acts.appendChild(el('button',{class:'small',type:'button',text:t.pinned?'Unpin topic':'Pin topic',onclick:function(){t.pinned=!t.pinned;save();go()}}));
        acts.appendChild(el('button',{class:'small danger',type:'button',text:'Delete topic',onclick:function(){if(confirm('Delete this topic and all its replies?')){db.topics=db.topics.filter(function(x){return x.id!==t.id});save();ui.topic=null;go()}}}));
      }
      box.appendChild(acts);
      function msgEl(m,reply){
        var a=user(m.author);
        var d=el('div',{class:'msg'},el('div',{class:'m',text:(a?a.name+', '+a.company:'Former member')+' · '+fmt(m.date)}),el('p',{text:m.body}));
        if(u.admin&&reply){d.appendChild(el('div',{class:'acts',style:'margin-top:8px'},el('button',{class:'small danger',type:'button',text:'Delete reply',onclick:function(){t.replies=t.replies.filter(function(r){return r.id!==m.id});save();go()}})))}
        return d;
      }
      box.appendChild(msgEl(t,false));
      t.replies.forEach(function(r){box.appendChild(msgEl(r,true))});
      var f=el('form',{class:'f',novalidate:'novalidate',style:'border:0;padding:0;margin-top:16px'});
      var ta=el('textarea',{id:'reply_body'});
      f.appendChild(el('div',{class:'field'},el('label',{for:'reply_body',text:'Your reply'}),ta));
      f.appendChild(el('button',{class:'btn',type:'submit',text:'Post reply'}));
      f.addEventListener('submit',function(ev){
        ev.preventDefault();var b=ta.value.trim();if(!b){ta.focus();return}
        t.replies.push({id:db.nextId++,body:b,author:u.id,date:now()});save();go();
      });
      box.appendChild(f);
      return box;
    }
    box.appendChild(el('h2',{text:'Topics'}));
    var nf=el('form',{class:'f',novalidate:'novalidate',style:'border:0;padding:0;margin-bottom:18px'});
    nf.appendChild(field('nt_title','Start a new topic','text',{placeholder:'Topic title'}));
    nf.appendChild(el('div',{class:'field'},el('label',{for:'nt_body',text:'Message'}),el('textarea',{id:'nt_body'})));
    nf.appendChild(el('button',{class:'btn',type:'submit',text:'Post topic'}));
    nf.addEventListener('submit',function(ev){
      ev.preventDefault();
      var ti=document.getElementById('nt_title').value.trim(),bo=document.getElementById('nt_body').value.trim();
      if(!ti||!bo){ui.err='Add a title and a message to post a topic.';render();return}
      db.topics.push({id:db.nextId++,title:ti,body:bo,author:u.id,date:now(),pinned:false,replies:[]});
      save();ui.msg='Your topic is posted.';render();
    });
    box.appendChild(notice());
    box.appendChild(nf);
    var list=db.topics.slice().sort(function(a,b){return (b.pinned-a.pinned)||(new Date(b.date)-new Date(a.date))});
    if(!list.length)box.appendChild(el('p',{text:'No topics yet. Start the first one.'}));
    list.forEach(function(t){
      var a=user(t.author);
      var row=el('div',{class:'topic'},
        el('div',{},
          el('div',{},t.pinned?el('span',{class:'pin',text:'Pinned'}):null,el('button',{class:'tl',type:'button',text:t.title,onclick:function(){ui.topic=t.id;go()}})),
          el('div',{class:'m',text:(a?a.name:'Former member')+' · '+fmt(t.date)})),
        el('div',{class:'m',text:t.replies.length+(t.replies.length===1?' reply':' replies')}));
      box.appendChild(row);
    });
    return box;
  }

  function adminView(u){
    var box=el('div',{class:'box'});
    var pend=db.users.filter(function(x){return x.status==='pending'});
    var tabs=el('div',{class:'tabs',role:'tablist'});
    [['jobs','Job postings ('+db.jobs.filter(function(j){return j.status==='pending'}).length+' pending)'],['members','Members'],['pending','Pending approval ('+pend.length+')']].forEach(function(t){
      tabs.appendChild(el('button',{type:'button',role:'tab','aria-selected':ui.adminTab===t[0]?'true':'false',text:t[1],onclick:function(){ui.adminTab=t[0];go()}}));
    });
    box.appendChild(tabs);box.appendChild(el('div',{style:'height:14px'}));box.appendChild(notice());
    if(ui.adminTab==='pending'){
      if(!pend.length)box.appendChild(el('p',{text:'No one is waiting for approval.'}));
      pend.forEach(function(p){
        box.appendChild(el('div',{class:'msg'},
          el('div',{class:'m',text:'Requested '+fmt(p.joined)}),
          el('p',{},el('strong',{text:p.name}),' · '+p.email),
          el('p',{text:p.company+(p.title?', '+p.title:'')+(p.type?' · '+p.type:'')}),
          el('div',{class:'acts',style:'margin-top:10px'},
            el('button',{class:'small go',type:'button',text:'Approve',onclick:function(){p.status='approved';save();ui.msg='Approved. In the live site, '+p.email+' receives an approval email.';render()}}),
            el('button',{class:'small danger',type:'button',text:'Reject',onclick:function(){p.status='rejected';save();ui.msg='Request rejected.';render()}}))));
      });
    }else if(ui.adminTab==='jobs'){
      jobsAdmin(box);
    }else{
      var w=el('div',{class:'tblwrap'}),tb=el('table',{class:'tbl'});
      var hd=el('tr');['Name','Company','Status','Actions'].forEach(function(h){hd.appendChild(el('th',{text:h}))});
      tb.appendChild(el('thead',{},hd));
      var body=el('tbody');
      db.users.slice().sort(function(a,b){return a.name.localeCompare(b.name)}).forEach(function(m){
        var acts=el('div',{class:'acts'});
        if(m.id!==u.id){
          if(m.status==='approved')acts.appendChild(el('button',{class:'small',type:'button',text:'Suspend',onclick:function(){m.status='suspended';save();go()}}));
          if(m.status==='suspended'||m.status==='rejected')acts.appendChild(el('button',{class:'small',type:'button',text:'Approve',onclick:function(){m.status='approved';save();go()}}));
          if(m.status==='approved')acts.appendChild(el('button',{class:'small',type:'button',text:m.admin?'Remove admin':'Make admin',onclick:function(){m.admin=!m.admin;save();go()}}));
          acts.appendChild(el('button',{class:'small danger',type:'button',text:'Remove',onclick:function(){if(confirm('Remove '+m.name+'?')){db.users=db.users.filter(function(x){return x.id!==m.id});save();go()}}}));
        }else acts.appendChild(document.createTextNode('This is you'));
        body.appendChild(el('tr',{},el('td',{text:m.name+(m.admin?' (admin)':'')}),el('td',{text:m.company}),el('td',{text:m.status.charAt(0).toUpperCase()+m.status.slice(1)}),el('td',{},acts)));
      });
      tb.appendChild(body);w.appendChild(tb);box.appendChild(w);
    }
    return box;
  }

  function render(){
    if(!app){renderJobs();return}
    app.innerHTML='';
    var wrap=el('div',{class:'fa'});
    var u=me();
    if(!u){wrap.appendChild(authView())}
    else if(u.status!=='approved'){wrap.appendChild(waitView(u))}
    else{
      wrap.appendChild(whoBar(u));
      if(u.admin){
        var pc=db.users.filter(function(x){return x.status==='pending'}).length+db.jobs.filter(function(j){return j.status==='pending'}).length;
        var tabs=el('div',{class:'tabs',role:'tablist'});
        var b1=el('button',{type:'button',role:'tab','aria-selected':ui.tab==='discussion'?'true':'false',text:'Discussion',onclick:function(){ui.tab='discussion';go()}});
        var b2=el('button',{type:'button',role:'tab','aria-selected':ui.tab==='admin'?'true':'false',onclick:function(){ui.tab='admin';go()}},'Admin',pc?el('span',{class:'badge',text:String(pc)}):null);
        tabs.appendChild(b1);tabs.appendChild(b2);wrap.appendChild(tabs);
      }
      wrap.appendChild(u.admin&&ui.tab==='admin'?adminView(u):discussion(u));
    }
    var reset=el('p',{class:'hint',style:'font-size:.85rem;color:var(--muted)'},'Review version only: ',el('button',{class:'small',type:'button',text:'Reset sample data',onclick:function(){db=seed();save();ui.topic=null;ui.tab='discussion';ui.auth='signin';go()}}));
    wrap.appendChild(reset);
    app.appendChild(wrap);
    renderJobs();
  }

  /* ---------- Job board ---------- */
  var jui={q:'',type:'',msg:'',err:'',showForm:false,how:'email'};
  var jobsApp=document.getElementById('jobsApp');
  function today(){return new Date().toISOString().slice(0,10)}
  function liveJobs(){return db.jobs.filter(function(j){return j.status==='approved'&&(!j.closes||j.closes>=today())})}
  function jnotice(){
    var f=document.createDocumentFragment();
    if(jui.msg)f.appendChild(el('div',{class:'okmsg',role:'status',text:jui.msg}));
    if(jui.err)f.appendChild(el('div',{class:'err',role:'alert',text:jui.err}));
    return f;
  }
  function jrender(){jui.msg='';jui.err='';renderJobs()}
  function jobsAdmin(box){
    var list=db.jobs.slice().sort(function(a,b){return (a.status==='pending'?0:1)-(b.status==='pending'?0:1)||new Date(b.date)-new Date(a.date)});
    if(!list.length)box.appendChild(el('p',{text:'No job postings yet.'}));
    list.forEach(function(j){
      var a=user(j.author);
      var acts=el('div',{class:'acts',style:'margin-top:10px'});
      if(j.status==='pending'){
        acts.appendChild(el('button',{class:'small go',type:'button',text:'Approve',onclick:function(){j.status='approved';save();ui.msg='Job approved and now visible on the Jobs page.';render()}}));
        acts.appendChild(el('button',{class:'small danger',type:'button',text:'Reject',onclick:function(){j.status='rejected';save();ui.msg='Job rejected.';render()}}));
      }else{
        if(j.status!=='approved')acts.appendChild(el('button',{class:'small',type:'button',text:'Approve',onclick:function(){j.status='approved';save();go()}}));
        acts.appendChild(el('button',{class:'small danger',type:'button',text:'Remove',onclick:function(){if(confirm('Remove this job posting?')){db.jobs=db.jobs.filter(function(x){return x.id!==j.id});save();go()}}}));
      }
      box.appendChild(el('div',{class:'msg'},
        el('div',{class:'m',text:j.status.charAt(0).toUpperCase()+j.status.slice(1)+' · posted '+fmt(j.date)+(a?' by '+a.name:'')}),
        el('p',{},el('strong',{text:j.title}),' · '+j.company+' · '+j.location+' · '+j.type),
        el('p',{text:j.desc}),acts));
    });
  }
  function jobCard(j,u){
    var d=el('details',{class:'jobd'});
    d.appendChild(el('summary',{},el('strong',{text:j.title}),' · '+j.company));
    d.appendChild(el('div',{class:'m',style:'margin:8px 0',text:j.location+' · '+j.type+(j.lob?' · '+j.lob:'')+(j.salary?' · '+j.salary:'')}));
    d.appendChild(el('p',{style:'white-space:pre-wrap',text:j.desc}));
    var meta='Posted '+fmt(j.date)+(j.closes?' · Apply by '+fmt(j.closes+'T12:00:00Z'):'');
    d.appendChild(el('div',{class:'m',text:meta}));
    var acts=el('div',{class:'acts',style:'margin-top:10px'});
    if(j.applyUrl&&/^https?:\/\//i.test(j.applyUrl))acts.appendChild(el('a',{class:'btn',href:j.applyUrl,target:'_blank',rel:'noopener',text:'Apply online'}));
    if(j.applyEmail)acts.appendChild(el('a',{class:'btn line',href:'mailto:'+j.applyEmail,target:'_blank',rel:'noopener',text:'Apply by email: '+j.applyEmail}));
    if(u&&u.admin)acts.appendChild(el('button',{class:'small danger',type:'button',text:'Remove posting',onclick:function(){if(confirm('Remove this job posting?')){db.jobs=db.jobs.filter(function(x){return x.id!==j.id});save();jrender()}}}));
    d.appendChild(acts);
    return el('div',{class:'box'},d);
  }
  function jobForm(u){
    var f=el('form',{class:'f',novalidate:'novalidate'});
    f.appendChild(el('h3',{style:'margin:0',text:'Post a job'}));
    f.appendChild(el('p',{class:'hint',style:'margin:0',text:'Postings are reviewed by the ASRA board before they appear.'}));
    f.appendChild(field('jb_title','Job title *'));
    f.appendChild(el('div',{class:'cols'},field('jb_company','Company *','text',{value:u.company}),field('jb_loc','Location *','text',{placeholder:'City, state, or Remote'})));
    function dlField(id,label,opts,hint){
      var dl=el('datalist',{id:id+'_dl'});opts.forEach(function(o){dl.appendChild(el('option',{value:o}))});
      var fl=field(id,label,'text',{list:id+'_dl'});fl.appendChild(dl);fl.appendChild(el('span',{class:'hint',text:hint||'Pick one or type your own.'}));return fl;
    }
    f.appendChild(el('div',{class:'cols'},
      dlField('jb_type','Job type',['Contract','Full time','Internship','Part time']),
      dlField('jb_lob','Line of business',['Accident and Health','Administration','Claims','Compliance','Reinsurance','Sales','Special Risk','Underwriting'])));
    f.appendChild(el('div',{class:'field'},el('label',{for:'jb_desc',text:'Description *'}),el('textarea',{id:'jb_desc'})));
    f.appendChild(el('div',{class:'cols'},field('jb_salary','Pay range (optional)'),field('jb_closes','Apply by','date')));
    var sel=el('select',{id:'jb_how'});[['email','By email'],['link','On a web page']].forEach(function(o){var op=el('option',{value:o[0],text:o[1]});if(o[0]===jui.how)op.selected=true;sel.appendChild(op)});
    f.appendChild(el('div',{class:'field'},el('label',{for:'jb_how',text:'How should people apply?'}),sel));
    var em=field('jb_email','Application email *','email',{value:u.email}),ur=field('jb_url','Application web address *','url',{placeholder:'https://'});
    em.hidden=jui.how!=='email';ur.hidden=jui.how!=='link';
    sel.addEventListener('change',function(){jui.how=sel.value;em.hidden=sel.value!=='email';ur.hidden=sel.value!=='link'});
    f.appendChild(em);f.appendChild(ur);
    f.appendChild(el('button',{class:'btn',type:'submit',text:'Submit for approval'}));
    f.addEventListener('submit',function(ev){
      ev.preventDefault();
      function v(i){return document.getElementById(i).value.trim()}
      var how=v('jb_how'),email=v('jb_email'),url=v('jb_url');
      if(!v('jb_title')||!v('jb_company')||!v('jb_loc')||!v('jb_desc')){jui.err='Please fill in every field marked with an asterisk.';renderJobs();return}
      if(how==='email'&&!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)){jui.err='Add a valid email address for applications.';renderJobs();return}
      if(how==='link'&&!/^https?:\/\/\S+\.\S+/i.test(url)){jui.err='Add a web address that starts with https://';renderJobs();return}
      db.jobs.push({id:db.nextId++,title:v('jb_title'),company:v('jb_company'),location:v('jb_loc'),type:v('jb_type')||'Full time',lob:v('jb_lob'),desc:v('jb_desc'),salary:v('jb_salary'),applyEmail:how==='email'?email:'',applyUrl:how==='link'?url:'',closes:v('jb_closes'),author:u.id,date:now(),status:'pending'});
      save();jui.showForm=false;jui.msg='Thank you. Your job is with the ASRA board for approval. (Review version: no email is sent.)';render();
    });
    return f;
  }
  function renderJobs(){
    if(!jobsApp)return;
    jobsApp.innerHTML='';
    var u=me(),wrap=el('div',{class:'fa'});
    var bar=el('div',{class:'box'});
    bar.appendChild(jnotice());
    if(!u){
      bar.appendChild(el('p',{},'Member companies can post jobs after ',el('a',{href:'/forum/',text:'signing in or registering'}),'. Every posting is reviewed by the ASRA board.'));
    }else if(u.status!=='approved'){
      bar.appendChild(el('p',{text:'Your account must be approved before you can post jobs.'}));
    }else{
      bar.appendChild(el('div',{class:'who'},el('span',{},el('strong',{text:u.name}),' · '+u.company+(u.admin?' · Board admin':'')),el('span',{class:'acts'},
        el('button',{class:'small go',type:'button',text:jui.showForm?'Close form':'Post a job',onclick:function(){jui.showForm=!jui.showForm;jui.msg='';jui.err='';renderJobs()}}),
        el('button',{class:'small',type:'button',text:'Sign out',onclick:signOut}))));
      if(u.admin){var pj=db.jobs.filter(function(j){return j.status==='pending'}).length;
        bar.appendChild(el('p',{style:'margin:12px 0 0'},pj+(pj===1?' job is':' jobs are')+' waiting for approval. ',el('button',{class:'small',type:'button',text:'Review in Admin',onclick:function(){ui.tab='admin';ui.adminTab='jobs';render();location.href='/forum/'}})));}
      if(jui.showForm){bar.appendChild(el('div',{style:'height:14px'}));bar.appendChild(jobForm(u));}
    }
    wrap.appendChild(bar);
    /* my postings */
    if(u&&u.status==='approved'){
      var mine=db.jobs.filter(function(j){return j.author===u.id});
      if(mine.length){
        var mb=el('div',{class:'box'},el('h3',{text:'My postings'}));
        mine.forEach(function(j){
          mb.appendChild(el('div',{class:'topic'},el('div',{},el('strong',{text:j.title}),el('div',{class:'m',text:j.status.charAt(0).toUpperCase()+j.status.slice(1)+' · posted '+fmt(j.date)})),
            el('button',{class:'small danger',type:'button',text:'Delete',onclick:function(){if(confirm('Delete this posting?')){db.jobs=db.jobs.filter(function(x){return x.id!==j.id});save();jrender()}}})));
        });
        wrap.appendChild(mb);
      }
    }
    /* filters */
    var live=liveJobs();
    var fb=el('div',{class:'box'});
    var cols=el('div',{class:'cols'});
    var qi=el('input',{id:'jf_q',type:'search',placeholder:'Search title, company or location',value:jui.q});
    qi.addEventListener('input',function(){jui.q=qi.value;drawList()});
    var ts=el('select',{id:'jf_t'});
    var types=['All types'].concat(Array.from(new Set(live.map(function(j){return j.type}))).sort());
    types.forEach(function(t){var o=el('option',{value:t==='All types'?'':t,text:t});if((t==='All types'?'':t)===jui.type)o.selected=true;ts.appendChild(o)});
    ts.addEventListener('change',function(){jui.type=ts.value;drawList()});
    cols.appendChild(el('div',{class:'field'},el('label',{for:'jf_q',text:'Search'}),qi));
    cols.appendChild(el('div',{class:'field'},el('label',{for:'jf_t',text:'Job type'}),ts));
    fb.appendChild(cols);wrap.appendChild(fb);
    var listBox=el('div',{class:'fa'});wrap.appendChild(listBox);
    function drawList(){
      listBox.innerHTML='';
      var qq=jui.q.toLowerCase();
      var shown=live.filter(function(j){return (!jui.type||j.type===jui.type)&&(!qq||(j.title+' '+j.company+' '+j.location).toLowerCase().indexOf(qq)>-1)}).sort(function(a,b){return new Date(b.date)-new Date(a.date)});
      if(!shown.length)listBox.appendChild(el('div',{class:'empty'},el('h3',{text:'No jobs match'}),el('p',{style:'margin-inline:auto',text:live.length?'Try a different search.':'No jobs are posted right now.'})));
      shown.forEach(function(j){listBox.appendChild(jobCard(j,u))});
    }
    drawList();
    jobsApp.appendChild(wrap);
  }
  render();
})();


/* Industry jobs: outside listings, checked on the date shown on the page */
(function(){
  var J=[];
  var list=document.getElementById('ij_list');if(!list)return;
  var q=document.getElementById('ij_q'),c=document.getElementById('ij_c'),rg=document.getElementById('ij_r'),cnt=document.getElementById('ij_count');
  function esc(s){return String(s).replace(/[&<>"]/g,function(m){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[m]})}
  var KIND='',KINDS=[['','View all jobs'],['Underwriting','View all underwriting jobs'],['Sales','View all sales jobs'],['Leadership','View all leadership positions'],['Customer service','View all customer service jobs'],['Claims','View all claims jobs'],['Other','View all other jobs']];
  function kind(j){if(j.k)return j.k;var t=j.t.toLowerCase();
    if(/\b(director|vice president|vp|svp|avp|head of|team lead|team leader|product leader)\b/.test(t))return 'Leadership';
    if(/claim|adjuster|appeals/.test(t))return 'Claims';
    if(/underwrit|actuar|pricing|rate development|product (wording|technician|&)/.test(t))return 'Underwriting';
    if(/sales|business development|producer|account executive|distribution manager|territory/.test(t))return 'Sales';
    if(/customer|service representative|assistance (coordinator|specialist|team)|account manager|benefit specialist|benefits specialist|retention|member services|concierge|coordinating nurse|medical assistance|medevac/.test(t))return 'Customer service';
    return 'Other'}
  var kb=document.getElementById('ij_kinds');
  function drawKinds(){if(!kb)return;kb.innerHTML=KINDS.map(function(k){var n=J.filter(function(j){return !k[0]||kind(j)===k[0]}).length;if(k[0]&&!n)return '';return '<button type="button" class="ijk" data-k="'+esc(k[0])+'" aria-pressed="'+(KIND===k[0])+'">'+k[1]+' <span class="ijn">'+n+'</span></button>'}).join('')}
  if(kb)kb.addEventListener('click',function(e){var b=e.target.closest('button[data-k]');if(!b)return;KIND=b.dataset.k;drawKinds();draw()});
  function draw(){
    var qq=q.value.toLowerCase().trim(),cc=c.value,rr=rg?rg.value:'';
    var rows=J.filter(function(j){return (!KIND||kind(j)===KIND)&&(!cc||j.c===cc)&&(!rr||(rr==='non')===/outside US/i.test(j.c))&&(!qq||(j.e+' '+j.t+' '+j.l).toLowerCase().indexOf(qq)>-1)});
    var groups={};rows.forEach(function(j){(groups[j.e]=groups[j.e]||[]).push(j)});
    var names=Object.keys(groups).sort(function(a,b){return a.localeCompare(b)});
    cnt.textContent=rows.length+' of '+J.length+' jobs at '+names.length+(names.length===1?' employer':' employers');
    list.innerHTML=names.map(function(n){
      var items=groups[n].slice().sort(function(a,b){return a.t.localeCompare(b.t)||a.l.localeCompare(b.l)});
      return '<details class="ijg" '+(qq||cc||rr||KIND?'open':'')+'><summary><strong>'+esc(n)+'</strong> <span class="ijn">'+items.length+(items.length===1?' job':' jobs')+'</span></summary><ul>'+
        items.map(function(j){return '<li><a href="'+esc(j.u)+'" target="_blank" rel="noopener">'+esc(j.t)+'</a><span class="ijm">'+esc(j.l)+' · '+esc(j.c)+'</span></li>'}).join('')+'</ul></details>';
    }).join('')||'<div class="empty"><h3>No jobs match</h3><p style="margin-inline:auto">Try a different search.</p></div>';
  }
  q.addEventListener('input',draw);c.addEventListener('change',draw);if(rg)rg.addEventListener('change',draw);drawKinds();draw();
  fetch('/assets/jobs.json?v='+Date.now(),{cache:'no-store'}).then(function(r){return r.json()}).then(function(d){J=d.jobs||[];drawKinds();draw();var ck=document.getElementById('ij_checked'),up=document.getElementById('ij_upd');if(up&&d.checked){up.textContent=new Date(d.checked+'T12:00:00').toLocaleDateString('en-US',{year:'numeric',month:'long',day:'numeric'})}if(ck&&d.checked){var t=new Date(d.checked+'T12:00:00');ck.textContent=t.toLocaleDateString('en-US',{month:'long',day:'numeric',year:'numeric'})}}).catch(function(){cnt.textContent='The job list could not load. Please try again later.'});
})();
/* Left side page list: filter, hide and show, phone drawer */
(function(){
  var nav=document.getElementById('sideNav');if(!nav)return;
  var fab=document.getElementById('sideFab'),cls=document.getElementById('sideClose'),find=document.getElementById('sideFind'),none=document.getElementById('sideNone');
  var root=document.documentElement,phone=window.matchMedia('(max-width:900px)');
  function store(v){try{localStorage.setItem('asraSide',v)}catch(e){}}
  function read(){try{return localStorage.getItem('asraSide')}catch(e){return null}}
  if(read()==='hidden'&&!phone.matches)root.classList.add('side-collapsed');
  function hh(){var h=document.querySelector('header.top');if(h)root.style.setProperty('--hh',h.offsetHeight+'px')}
  hh();window.addEventListener('resize',hh);window.addEventListener('load',hh);
  var bb=document.getElementById('browseBtn');
  function openDrawer(o){nav.classList.toggle('open',o);root.classList.toggle('drawer-open',!!o&&phone.matches);fab.setAttribute('aria-expanded',o?'true':'false');if(bb)bb.setAttribute('aria-expanded',o?'true':'false')}
  function toggleSide(){
    if(phone.matches){openDrawer(!nav.classList.contains('open'))}
    else{root.classList.remove('side-collapsed');store('shown')}
  }
  fab.addEventListener('click',toggleSide);if(bb)bb.addEventListener('click',toggleSide);
  cls.addEventListener('click',function(){
    if(phone.matches){openDrawer(false)}
    else{root.classList.add('side-collapsed');store('hidden')}
  });
  nav.addEventListener('click',function(e){
    var a=e.target.closest('a');if(!a)return;
    if(a.getAttribute('aria-current')==='page'){e.preventDefault();window.scrollTo({top:0,behavior:'smooth'});return}
    if(phone.matches&&a.target!=='_blank')openDrawer(false)});
  document.addEventListener('keydown',function(e){if(e.key==='Escape'&&nav.classList.contains('open'))openDrawer(false)});
  find.addEventListener('input',function(){
    var q=find.value.toLowerCase().trim(),any=false;
    [].forEach.call(nav.querySelectorAll('.sidegrp'),function(g){
      var shown=0;
      [].forEach.call(g.querySelectorAll('a'),function(a){var m=!q||a.textContent.toLowerCase().indexOf(q)>-1;a.style.display=m?'':'none';if(m)shown++});
      [].forEach.call(g.querySelectorAll('.sidesubg'),function(sg){var v=[].some.call(sg.querySelectorAll('a'),function(a){return a.style.display!=='none'});sg.style.display=v?'':'none'});
      g.style.display=shown?'':'none';if(shown)any=true;
    });
    var hmatch=false;[].forEach.call(nav.querySelectorAll('.sidehome'),function(h){var m=!q||h.textContent.toLowerCase().indexOf(q)>-1;h.style.display=m?'':'none';if(m)hmatch=true});
    none.hidden=any||hmatch;
  });

  /* Collapsible page list groups: click a group heading (or the arrow beside a linked heading) to fold or unfold it.
     About ASRA and For Members start open; every other group starts folded unless it holds the current page. Groups with no pages under them get no arrow. */
  var OPEN={};try{OPEN=JSON.parse(localStorage.getItem('asraSideOpen')||'{}')||{}}catch(e){OPEN={}}
  function keep(){try{localStorage.setItem('asraSideOpen',JSON.stringify(OPEN))}catch(e){}}
  function wire(g){
    var h=g.querySelector(':scope > h2');if(!h)return;if(!g.querySelector(':scope > a,:scope > details'))return;
    var linked=h.classList.contains('sidelink'),ctl=h;
    if(linked){
      ctl=document.createElement('button');ctl.type='button';ctl.className='sidecaret';
      ctl.setAttribute('aria-label','Show or hide pages in '+h.textContent.replace(/\s+/g,' ').trim());h.appendChild(ctl);
    }else{ctl.setAttribute('role','button');ctl.setAttribute('tabindex','0');ctl.classList.add('sidetog')}
    var name=h.textContent.replace(/\s+/g,' ').trim().toLowerCase();
    function set(shut,user){g.classList.toggle('shut',shut);ctl.setAttribute('aria-expanded',shut?'false':'true');if(user){OPEN[name]=shut?0:1;keep()}}
    var dflt=(name==='about asra'||name==='for members'),pref=OPEN[name];set(pref===undefined?!(dflt||g.querySelector('[aria-current="page"]')):!(pref||g.querySelector('[aria-current="page"]')));
    ctl.addEventListener('click',function(e){e.preventDefault();e.stopPropagation();set(!g.classList.contains('shut'),true)});
    if(!linked)ctl.addEventListener('keydown',function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();set(!g.classList.contains('shut'),true)}});
  }
  /* For Members subgroups (Association, Contacts, Data and Tools, Regulatory and Compliance): click a subheading to fold or unfold it.
     Every subgroup starts open unless the visitor folded it before; the one holding the current page always starts open. */
  [].forEach.call(nav.querySelectorAll('.sidesubg'),function(sg){
    var h=sg.querySelector(':scope > .sidesubh');if(!h)return;
    h.setAttribute('role','button');h.setAttribute('tabindex','0');
    var name='sub:'+h.textContent.replace(/\s+/g,' ').trim().toLowerCase(),cur=!!sg.querySelector('[aria-current="page"]');
    function set(shut,user){sg.classList.toggle('shut',shut);h.setAttribute('aria-expanded',shut?'false':'true');if(user){OPEN[name]=shut?0:1;keep()}}
    var pref=OPEN[name];set(cur?false:pref===0);
    h.addEventListener('click',function(e){e.preventDefault();set(!sg.classList.contains('shut'),true)});
    h.addEventListener('keydown',function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();set(!sg.classList.contains('shut'),true)}});
  });
  /* Keep the page list where the visitor left it when they open another page, so it does not jump back to the top. */
  function saveY(){try{localStorage.setItem('asraSideY',String(nav.scrollTop))}catch(e){}}
  function restoreY(){var y=0;try{y=parseInt(localStorage.getItem('asraSideY')||'0',10)||0}catch(e){}if(y>0)nav.scrollTop=y}
  nav.addEventListener('click',function(e){if(e.target.closest('a'))saveY()},true);
  window.addEventListener('pagehide',saveY);
  var NEWSG=null;
  [].forEach.call(nav.querySelectorAll('.sidegrp'),function(g){if(g.querySelector('h2.sidelink a[href="/news/"]')){NEWSG=g;return}wire(g)});
  /* Current Insurance News: a folding group of folding categories, each holding its stories with their dates. Built from the same weekly list as the news page. */
  if(NEWSG){
    var ORD=['Mergers and acquisitions','Legislative and regulatory','New products','Claims settlements and lawsuits','Everything else'],MO=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
    function mk(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e}
    fetch('/assets/news.json').then(function(r){return r.json()}).then(function(d){
      var items=d.items||[];
      ORD.forEach(function(sec){
        var rows=items.filter(function(i){return i.s===sec}).sort(function(x,y){return x.d<y.d?1:x.d>y.d?-1:0});if(!rows.length)return;
        var det=mk('details','sidesub'),sm=mk('summary'),la=mk('a','',sec+' ('+rows.length+')');la.href='/news/#nw-'+sec.toLowerCase().replace(/[^a-z]+/g,'-');la.target='_blank';la.rel='noopener';
        sm.appendChild(la);var cr=mk('span','caret');cr.setAttribute('aria-hidden','true');sm.appendChild(cr);det.appendChild(sm);
        var sl=mk('div','subl');
        rows.forEach(function(i){var p=i.d.split('-'),x=mk('a','',i.h);x.href=i.u;x.target='_blank';x.rel='noopener';x.appendChild(mk('span','sd',MO[+p[1]-1]+' '+(+p[2])+', '+p[0]));sl.appendChild(x)});
        det.appendChild(sl);NEWSG.appendChild(det)});
      wire(NEWSG);restoreY();
    }).catch(function(){});
  }
  find.addEventListener('input',function(){nav.classList.toggle('filtering',!!find.value.trim())});
  restoreY();window.addEventListener('load',restoreY);
  if(!window.ASRA_PREVIEW){
    var cur=nav.querySelector('a[href="'+location.pathname+'"]');
    if(cur){[].forEach.call(nav.querySelectorAll('[aria-current]'),function(a){a.removeAttribute('aria-current')});cur.setAttribute('aria-current','page')}
  }
})();
