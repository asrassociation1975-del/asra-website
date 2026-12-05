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
  function prepare(formId,outId,subject,build,required){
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
  prepare('eventForm','eventOut',function(){return 'Event notice list'},function(){
    return 'Name: '+val('e_name')+'\nEmail: '+val('e_email')+'\nCities: '+(checked('e_city')||'Any');
  },['e_name','e_email']);
  prepare('joinForm','joinOut',function(){return 'Membership application'},function(){
    var s='Name: '+val('j_name')+'\nEmail: '+val('j_email')+'\nCompany: '+val('j_company')+'\nTitle: '+val('j_title')+'\nRole: '+val('j_type');
    if(val('j_lines'))s+='\nLines of business: '+val('j_lines');
    s+='\nCities: '+(checked('j_city')||'Any');
    if(val('j_note'))s+='\n\n'+val('j_note');
    return s;
  },['j_name','j_email','j_company']);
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
      jobs:[
        {id:30,title:'Accident and Health Underwriter',company:'Example Underwriters',location:'New York, NY',type:'Full time',lob:'Accident and Health',desc:'Sample posting. Underwrite group accident and supplemental health business for brokers in the Northeast.',salary:'',applyEmail:'careers@example.com',applyUrl:'',closes:'2027-02-28',author:2,date:'2026-11-15T12:00:00Z',status:'approved'},
        {id:31,title:'Special Risk Broker',company:'Example Brokerage',location:'Remote',type:'Full time',lob:'Special Risk',desc:'Sample posting. Place specialty and special risk programs for association clients.',salary:'',applyEmail:'',applyUrl:'https://example.com/careers',closes:'2027-03-15',author:2,date:'2026-11-20T12:00:00Z',status:'approved'},
        {id:32,title:'Claims Analyst',company:'Example Brokerage',location:'Philadelphia, PA',type:'Contract',lob:'Accident and Health',desc:'Sample posting waiting for board approval.',salary:'',applyEmail:'hr@example.com',applyUrl:'',closes:'2027-01-31',author:2,date:'2026-11-28T12:00:00Z',status:'pending'}
      ]
    };
  }
  function load(){
    try{var s=localStorage.getItem(KEY);if(s)return JSON.parse(s)}catch(e){}
    return mem||(mem=seed());
  }
  var db=load();
  if(!db.jobs)db.jobs=seed().jobs;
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
      var q=el('div',{class:'quick'},el('strong',{text:'Review shortcuts:'}));
      [['Sign in as board admin',1],['Sign in as approved member',2]].forEach(function(p){q.appendChild(el('button',{class:'small',type:'button',text:p[0],onclick:function(){db.session=p[1];save();ui.tab='discussion';ui.topic=null;ui.msg='';ui.err='';render()}}))});
      bar.appendChild(q);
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
  var J=[{"e": "AIG", "t": "Account Executive, Mid-Atlantic, US Accident & Health", "l": "Philadelphia, PA", "c": "A&H", "u": "https://aig.wd1.myworkdayjobs.com/aig/job/PA-Philadelphia/Regional-Sales-Director-Mid-Atlantic_JR2602010"}, {"e": "AIG", "t": "Associate Actuary, A&H Pricing, North America", "l": "New York, NY and other locations", "c": "A&H", "u": "https://aig.wd1.myworkdayjobs.com/aig/job/NY-New-York/Associate-Actuary---A-H-Pricing--North-America_JR2603982"}, {"e": "Allianz Partners", "t": "Inside Sales Associate (travel insurance)", "l": "Richmond, VA", "c": "Travel", "u": "https://internal-careers.allianz.com/job/Richmond-Inside-Sales-Associate-VA-23233/1457042733/"}, {"e": "Allianz Partners", "t": "Regional Head of Sales, Travel Partnerships, North America", "l": "Richmond, VA", "c": "Travel", "u": "https://internal-careers.allianz.com/job/Richmond-Regional-Head-of-Sales%2C-Travel-Partnerships%2C-North-America-VA-23233/1458612533/"}, {"e": "Allianz Partners", "t": "Regional Head of Travel Operations, North America", "l": "Richmond, VA", "c": "Travel", "u": "https://internal-careers.allianz.com/job/Richmond-Regional-Head-of-Travel-Operations-North-America-VA-23233/1460540433/"}, {"e": "AXIS Capital", "t": "Legal Counsel, A&H (Specialty A&H, Group Benefits)", "l": "Alpharetta, GA or New York, NY", "c": "A&H", "u": "https://axiscapital.wd1.myworkdayjobs.com/axiscareers/job/Alpharetta-GA/Legal-Counsel---A-H_REQ06483"}, {"e": "battleface", "t": "Claims Adjuster (travel)", "l": "Remote", "c": "Travel", "u": "https://battleface.bamboohr.com/jobs/view.php?id=225"}, {"e": "battleface", "t": "Travel Assistance & Concierge Coordinator", "l": "Remote", "c": "Travel", "u": "https://battleface.bamboohr.com/jobs/view.php?id=237"}, {"e": "Chubb", "t": "ESIS ProClaim Representative, A&H (3 openings: travel, hospital indemnity, AD&D claims)", "l": "Overland Park, KS", "c": "A&H", "u": "https://fa-ewgu-saasfaprod1.fa.ocs.oraclecloud.com/hcmUI/CandidateExperience/en/sites/CX_2001/job/38573"}, {"e": "Chubb", "t": "ESIS ProClaim Senior Representative, A&H", "l": "Overland Park, KS", "c": "A&H", "u": "https://fa-ewgu-saasfaprod1.fa.ocs.oraclecloud.com/hcmUI/CandidateExperience/en/sites/CX_2001/job/38213"}, {"e": "Chubb", "t": "ESIS ProClaim Team Leader, A&H", "l": "Overland Park, KS", "c": "A&H", "u": "https://fa-ewgu-saasfaprod1.fa.ocs.oraclecloud.com/hcmUI/CandidateExperience/en/sites/CX_2001/job/38572"}, {"e": "Chubb", "t": "VP, North America Accident & Health Claims", "l": "Philadelphia, PA", "c": "A&H", "u": "https://fa-ewgu-saasfaprod1.fa.ocs.oraclecloud.com/hcmUI/CandidateExperience/en/sites/CX_2001/job/36071"}, {"e": "Crum & Forster", "t": "AVP, Ancillary Programs (ancillary and supplemental)", "l": "Eatontown, NJ or remote", "c": "A&H", "u": "https://careers-cfins.icims.com/jobs/4980/job"}, {"e": "Crum & Forster", "t": "Claims Analyst, Travel Insured International", "l": "Glastonbury, CT", "c": "Travel", "u": "https://careers-cfins.icims.com/jobs/5453/job"}, {"e": "Crum & Forster", "t": "Senior Underwriter, A&H Occupational Risk", "l": "Glastonbury, CT (remote possible)", "c": "Occupational accident", "u": "https://careers-cfins.icims.com/jobs/5129/job"}, {"e": "Crum & Forster", "t": "VP, Underwriting Manager, Special Risk", "l": "Eatontown, NJ", "c": "A&H", "u": "https://careers-cfins.icims.com/jobs/5089/job"}, {"e": "IMG (International Medical Group)", "t": "Assistance Team Lead, Nights", "l": "Remote", "c": "Travel", "u": "https://img.applytojob.com/apply/yN1x9TNm5T/Assistance-Team-Lead-Nights"}, {"e": "IMG (International Medical Group)", "t": "Inside Sales Specialist", "l": "Indianapolis, IN", "c": "Travel", "u": "https://img.applytojob.com/apply/8GxQOVbOSH/Inside-Sales-Specialist"}, {"e": "IMG (International Medical Group)", "t": "International Customer Service Representative", "l": "Princeton, NJ", "c": "Travel", "u": "https://img.applytojob.com/apply/IaeBrIaUPu/International-Customer-Service-Representative"}, {"e": "IMG (International Medical Group)", "t": "Medevac Specialist", "l": "Remote", "c": "Travel", "u": "https://img.applytojob.com/apply/ayPaCr7Yyb/Medevac-Specialist"}, {"e": "IMG (International Medical Group)", "t": "Medical Assistance Coordinator", "l": "Princeton, NJ", "c": "Travel", "u": "https://img.applytojob.com/apply/84cTbRPzQU/Medical-Assistance-Coordinator"}, {"e": "IMG (International Medical Group)", "t": "Product Wording Specialist", "l": "Indianapolis, IN", "c": "Travel", "u": "https://img.applytojob.com/apply/YUTtgRaTCY/Product-Wording-Specialist"}, {"e": "Redion (Generali travel careers)", "t": "Actuarial Analyst I", "l": "San Diego, CA", "c": "Travel", "u": "https://www.redion.com/us/us-job-openings/"}, {"e": "Redion (Generali travel careers)", "t": "Bilingual Spanish/English Customer Service Representative", "l": "Pembroke Pines, FL", "c": "Travel", "u": "https://www.redion.com/us/us-job-openings/"}, {"e": "Redion (Generali travel careers)", "t": "Director, Business Development", "l": "San Diego, CA", "c": "Travel", "u": "https://www.redion.com/us/us-job-openings/"}, {"e": "Redion (Generali travel careers)", "t": "Rate Development Manager", "l": "San Diego, CA", "c": "Travel", "u": "https://www.redion.com/us/us-job-openings/"}, {"e": "Seven Corners", "t": "Inside Sales Rep, Travel Insurance", "l": "Carmel, IN", "c": "Travel", "u": "https://recruiting.paylocity.com/Recruiting/Jobs/Details/4506087"}, {"e": "Seven Corners", "t": "Inside Sales Rep, Travel Insurance (Mountain/Pacific time)", "l": "Remote", "c": "Travel", "u": "https://recruiting.paylocity.com/Recruiting/Jobs/Details/4463837"}, {"e": "Tokio Marine HCC (WorldTrips)", "t": "Actuarial Analyst", "l": "Carmel, IN", "c": "Travel", "u": "https://tmhcc.wd108.myworkdayjobs.com/External/job/Indiana---Carmel/Actuarial-Analyst_2026-1062"}, {"e": "Tokio Marine HCC (WorldTrips)", "t": "Customer Relations Representative", "l": "Carmel, IN", "c": "Travel", "u": "https://tmhcc.wd108.myworkdayjobs.com/External/job/Indiana---Carmel/Customer-Relations-Representative_2026-1129"}, {"e": "Zurich North America", "t": "Accident & Health Claims Specialist", "l": "Parsippany, NJ and other locations", "c": "A&H", "u": "https://www.careers.zurich.com/job/Parsippany-Accident-&-Health-Claims-Specialist-NJ/1377901257/"}, {"e": "Zurich North America", "t": "Regional Distribution Manager, Central Region (A&H)", "l": "Remote", "c": "A&H", "u": "https://www.careers.zurich.com/job/Virtual-Regional-Distribution-Manager%2C-Central-Region-%28Accident-&-Health%29-IL/1377647957/"}, {"e": "Zurich North America", "t": "Senior A&H Pricing Actuary", "l": "Overland Park, KS and other locations", "c": "A&H", "u": "https://www.careers.zurich.com/job/Overland-Park-Senior-A&H-Pricing-Actuary-KS-66062/1373995657/"}, {"e": "Zurich Travel (Cover-More, Travel Guard)", "t": "Account Manager", "l": "Remote (TX)", "c": "Travel", "u": "https://www.careers.zurich.com/job/Virtual-Account-Manager-TX/1377525057/"}, {"e": "Zurich Travel (Cover-More, Travel Guard)", "t": "Claims Representative, Entry Level", "l": "Madison, WI", "c": "Travel", "u": "https://www.careers.zurich.com/job/Madison-Claims-Representative-Entry-Level-WI-53701/1376936857/"}, {"e": "Zurich Travel (Cover-More, Travel Guard)", "t": "Claims Representative, Entry Level", "l": "Milwaukee, WI", "c": "Travel", "u": "https://www.careers.zurich.com/job/Milwaukee-Entry-Level-Claims-Representative-WI-53201/1376934857/"}, {"e": "Zurich Travel (Cover-More, Travel Guard)", "t": "Claims Representative, Entry Level", "l": "Stevens Point, WI", "c": "Travel", "u": "https://www.careers.zurich.com/job/Stevens-Point-Claims-Representative-Entry-Level-WI-54481/1376944657/"}, {"e": "Zurich Travel (Cover-More, Travel Guard)", "t": "Customer Assistance Coordinator, Medical", "l": "Stevens Point, WI", "c": "Travel", "u": "https://www.careers.zurich.com/job/Stevens-Point-Customer-Assistance-Coordinator%2C-Medical-WI-54481/1373760857/"}, {"e": "Zurich Travel (Cover-More, Travel Guard)", "t": "Customer Assistance Coordinator, Travel", "l": "Stevens Point, WI", "c": "Travel", "u": "https://www.careers.zurich.com/job/Stevens-Point-Customer-Assistance-Coordinator%2C-Travel-WI-54481/1372128357/"}, {"e": "Zurich Travel (Cover-More, Travel Guard)", "t": "Customer Assistance Specialist", "l": "Houston, TX", "c": "Travel", "u": "https://www.careers.zurich.com/job/Houston-Customer-Assistance-Specialist-TX-77001/1375527457/"}, {"e": "Zurich Travel (Cover-More, Travel Guard)", "t": "Customer Assistance Specialist", "l": "Stevens Point, WI", "c": "Travel", "u": "https://www.careers.zurich.com/job/Stevens-Point-Customer-Assistance-Specialist-WI-54481/1374879057/"}, {"e": "Zurich Travel (Cover-More, Travel Guard)", "t": "Customer Service Coordinator", "l": "Houston, TX", "c": "Travel", "u": "https://www.careers.zurich.com/job/Houston-Customer-Service-Coordinator-TX-77001/1373509857/"}, {"e": "Zurich Travel (Cover-More, Travel Guard)", "t": "Customer Service Coordinator, Travel", "l": "Stevens Point, WI", "c": "Travel", "u": "https://www.careers.zurich.com/job/Stevens-Point-Customer-Service-Coordinator%2C-Travel-WI-54481/1377195357/"}, {"e": "Zurich Travel (Cover-More, Travel Guard)", "t": "Inbound Customer Service Representative", "l": "Houston, TX", "c": "Travel", "u": "https://www.careers.zurich.com/job/Houston-Inbound-Customer-Service-Representative-TX-77001/1376952857/"}, {"e": "Zurich Travel (Cover-More, Travel Guard)", "t": "Product Technician", "l": "Stevens Point, WI", "c": "Travel", "u": "https://www.careers.zurich.com/job/Stevens-Point-Product-Technician-WI-54481/1378414457/"}, {"e": "AIG", "t": "Complex Claims Examiner, A&H", "l": "Singapore", "c": "A&H, outside US", "u": "https://aig.wd1.myworkdayjobs.com/aig/job/Singapore/Complex-Claims-Examiner--A-H_JR2604496"}, {"e": "AIG", "t": "Head of Group Business, Accident and Health", "l": "Singapore", "c": "A&H, outside US", "u": "https://aig.wd1.myworkdayjobs.com/aig/job/Singapore/Head-of-Group-Business--Accident-and-Health_JR2603395"}, {"e": "AIG", "t": "LAC A&H Business Planning & Analysis Manager", "l": "Mexico City", "c": "A&H, outside US", "u": "https://aig.wd1.myworkdayjobs.com/aig/job/Mexico-City/LAC-A-H-Business-Planning---Analysis-Manager_JR2600614"}, {"e": "AIG", "t": "Senior Underwriter, Accident & Health", "l": "Singapore", "c": "A&H, outside US", "u": "https://aig.wd1.myworkdayjobs.com/aig/job/Singapore/Senior-Underwriter--Accident---Health_JR2602990"}, {"e": "IMG (International Medical Group)", "t": "Travel Claims Handler", "l": "Remote, United Kingdom", "c": "Travel, outside US", "u": "https://img.applytojob.com/apply/of6EdKoLVs/Travel-Claims-Handler"}, {"e": "AXIS Capital", "t": "Senior Claims Specialist, A&H (Provider Excess/ESL)", "l": "Princeton, NJ and other locations", "c": "Stop loss", "u": "https://axiscapital.wd1.myworkdayjobs.com/axiscareers/job/Princeton-NJ/Senior-Claims-Specialist_REQ06601"}, {"e": "Berkley Accident and Health", "t": "Claims Correspondence Analyst", "l": "Marlborough, MA", "c": "Stop loss", "u": "https://careers-berkley.icims.com/jobs/14502/job"}, {"e": "Berkley Accident and Health", "t": "Health Risk Strategist", "l": "Hamilton Square, NJ", "c": "Stop loss", "u": "https://careers-berkley.icims.com/jobs/14371/job"}, {"e": "Berkley Accident and Health", "t": "Regional Sales Manager", "l": "Remote (Carolinas)", "c": "Stop loss", "u": "https://careers-berkley.icims.com/jobs/13816/job"}, {"e": "Berkley Accident and Health", "t": "Regional Sales Manager", "l": "West Hartford, CT", "c": "Stop loss", "u": "https://careers-berkley.icims.com/jobs/13946/job"}, {"e": "Berkley Accident and Health", "t": "Senior Stop Loss Underwriter", "l": "Hamilton Square, NJ", "c": "Stop loss", "u": "https://careers-berkley.icims.com/jobs/13805/job"}, {"e": "Berkley Accident and Health", "t": "Stop Loss Claims Auditor", "l": "Hamilton Square, NJ", "c": "Stop loss", "u": "https://careers-berkley.icims.com/jobs/14128/job"}, {"e": "Berkley Accident and Health", "t": "Stop Loss Underwriter", "l": "Remote", "c": "Stop loss", "u": "https://careers-berkley.icims.com/jobs/14029/job"}, {"e": "Crum & Forster", "t": "AVP, Captive & Specialty ESL Underwriting", "l": "Eatontown, NJ", "c": "Stop loss", "u": "https://careers-cfins.icims.com/jobs/5196/job"}, {"e": "Crum & Forster", "t": "Claims Examiner, C&F Stop Loss", "l": "Remote (Phoenix, AZ listing)", "c": "Stop loss", "u": "https://careers-cfins.icims.com/jobs/4765/job"}, {"e": "Crum & Forster", "t": "Claims Program Manager, A&H Specialty", "l": "Remote", "c": "A&H", "u": "https://careers-cfins.icims.com/jobs/5195/job"}, {"e": "Crum & Forster", "t": "Director, Claims Program Management, Occupational Risk", "l": "Remote", "c": "Occupational accident", "u": "https://careers-cfins.icims.com/jobs/5166/job"}, {"e": "Crum & Forster", "t": "VP & Actuary, A&H", "l": "Eatontown, NJ or remote", "c": "A&H", "u": "https://careers-cfins.icims.com/jobs/4986/job"}, {"e": "Intact Insurance Specialty Solutions", "t": "Claim Representative, Accident and Health (occupational accident)", "l": "Hybrid, multiple offices", "c": "Occupational accident", "u": "https://recruiting.ultipro.com/ONE1004ONEB/JobBoard/72fdae0d-0544-4d81-ae26-562ccfcb8266/OpportunityDetail?opportunityId=512857e6-948b-44fa-bb52-26b223fe0367"}, {"e": "Intact Insurance Specialty Solutions", "t": "Senior Claim Representative, Accident and Health (occupational accident)", "l": "Hybrid, multiple offices", "c": "Occupational accident", "u": "https://recruiting.ultipro.com/ONE1004ONEB/JobBoard/72fdae0d-0544-4d81-ae26-562ccfcb8266/OpportunityDetail?opportunityId=39f48893-48f9-4535-a8d6-b3fd8d266e6d"}, {"e": "Intact Insurance Specialty Solutions", "t": "Senior Claim Representative, Accident and Health (occupational accident), second opening", "l": "Hybrid, multiple offices", "c": "Occupational accident", "u": "https://recruiting.ultipro.com/ONE1004ONEB/JobBoard/72fdae0d-0544-4d81-ae26-562ccfcb8266/OpportunityDetail?opportunityId=44216005-06ee-4172-a978-804c3c5bf8b5"}, {"e": "Sun Life", "t": "Senior Clinical Risk Consultant (stop loss)", "l": "Wellesley Hills, MA and other locations", "c": "Stop loss", "u": "https://sunlife.wd3.myworkdayjobs.com/Experienced-Jobs/job/Wellesley-Hills-Massachusetts/Senior-Clinical-Risk-Consultant_JR00129698-2"}, {"e": "Symetra", "t": "AVP & Actuary, Stop Loss Captives", "l": "Remote", "c": "Stop loss", "u": "https://symetra.eightfold.ai/careers/job/446721441180"}, {"e": "Symetra", "t": "Medical Risk Process Improvement & Training Consultant", "l": "Remote", "c": "Stop loss", "u": "https://symetra.eightfold.ai/careers/job/446721865283"}, {"e": "Symetra", "t": "Regional Sales Associate, Stop Loss, East Region", "l": "Remote", "c": "Stop loss", "u": "https://symetra.eightfold.ai/careers/job/446721346835"}, {"e": "Symetra", "t": "Regional Sales Associate, Stop Loss, West Region", "l": "Remote", "c": "Stop loss", "u": "https://symetra.eightfold.ai/careers/job/446721346757"}, {"e": "Symetra", "t": "Stop Loss Claims Internship (2027)", "l": "Remote", "c": "Stop loss", "u": "https://symetra.eightfold.ai/careers/job/446721440638"}, {"e": "Symetra", "t": "Stop Loss Sales Intern (Spring 2027)", "l": "Remote", "c": "Stop loss", "u": "https://symetra.eightfold.ai/careers/job/446721347187"}, {"e": "Chubb", "t": "SVP, Product Leader, Pet Insurance", "l": "Whitehouse Station, NJ", "c": "Pet", "u": "https://fa-ewgu-saasfaprod1.fa.ocs.oraclecloud.com/hcmUI/CandidateExperience/en/sites/CX_2001/job/38840"}, {"e": "Fetch Pet Insurance", "t": "Account Manager, Employee Benefits", "l": "Remote", "c": "Pet", "u": "https://job-boards.greenhouse.io/fetch/jobs/4450651009"}, {"e": "Fetch Pet Insurance", "t": "Director, Business Development & Employee Benefits", "l": "Remote", "c": "Pet", "u": "https://job-boards.greenhouse.io/fetch/jobs/4450680009"}, {"e": "Fetch Pet Insurance", "t": "District Pet Insurance Sales Associate", "l": "Tampa, FL", "c": "Pet", "u": "https://job-boards.greenhouse.io/fetch/jobs/4507153009"}, {"e": "Fetch Pet Insurance", "t": "Licensed Retention Advocate", "l": "Remote", "c": "Pet", "u": "https://job-boards.greenhouse.io/fetch/jobs/4069742009"}, {"e": "Fetch Pet Insurance", "t": "On Demand Travel Pet Insurance Sales Associate", "l": "United States", "c": "Pet", "u": "https://job-boards.greenhouse.io/fetch/jobs/4062164009"}, {"e": "Fetch Pet Insurance", "t": "Pet Insurance Sales Associate (about 40 local openings)", "l": "Multiple cities", "c": "Pet", "u": "https://job-boards.greenhouse.io/fetch"}, {"e": "Fetch Pet Insurance", "t": "Regional Shelter Sales Manager, Central Region", "l": "Remote", "c": "Pet", "u": "https://job-boards.greenhouse.io/fetch/jobs/4398476009"}, {"e": "Fetch Pet Insurance", "t": "Regional Shelter Sales Manager, East Coast Region", "l": "Remote", "c": "Pet", "u": "https://job-boards.greenhouse.io/fetch/jobs/4398454009"}, {"e": "Fetch Pet Insurance", "t": "Vice President, Employee Benefits & Strategic Partnerships", "l": "Remote", "c": "Pet", "u": "https://job-boards.greenhouse.io/fetch/jobs/4450697009"}, {"e": "Global Rescue", "t": "Associate Account Manager, Enterprise Solutions", "l": "Manchester, NH", "c": "Assistance and cost containment", "u": "https://secure7.saashr.com/ta/6210167.careers?CareersSearch=&lang=en-US"}, {"e": "Global Rescue", "t": "Director, Intelligence and Information Operations", "l": "Manchester, NH or Dorado, PR", "c": "Assistance and cost containment", "u": "https://secure7.saashr.com/ta/6210167.careers?CareersSearch=&lang=en-US"}, {"e": "Global Rescue", "t": "Director, Member Services", "l": "Dorado, PR", "c": "Assistance and cost containment", "u": "https://secure7.saashr.com/ta/6210167.careers?CareersSearch=&lang=en-US"}, {"e": "Global Rescue", "t": "Security Operations Advisor", "l": "Manchester, NH or Dorado, PR", "c": "Assistance and cost containment", "u": "https://secure7.saashr.com/ta/6210167.careers?CareersSearch=&lang=en-US"}, {"e": "Global Rescue", "t": "Senior Specialist, Medical Operations", "l": "Manchester, NH or Dorado, PR", "c": "Assistance and cost containment", "u": "https://secure7.saashr.com/ta/6210167.careers?CareersSearch=&lang=en-US"}, {"e": "International SOS", "t": "Carrier Claims Liaison", "l": "Trevose, PA", "c": "Assistance and cost containment", "u": "https://careers.internationalsos.com/job/Trevose-Carrier-Claims-Liaison-PA-19053/1425593000/"}, {"e": "International SOS", "t": "Coordinating Nurse (medical assistance)", "l": "Phoenix, AZ", "c": "Assistance and cost containment", "u": "https://careers.internationalsos.com/job/Phoenix-Coordinating-Nurse-AZ-85016/1409334800/"}, {"e": "International SOS", "t": "International Operations Specialist (assistance center)", "l": "Blue Bell, PA", "c": "Assistance and cost containment", "u": "https://careers.internationalsos.com/job/Blue-Bell-International-Operations-Specialist-PA/1443192400/"}, {"e": "International SOS", "t": "Security Manager, Aviation & Maritime", "l": "Phoenix, AZ", "c": "Assistance and cost containment", "u": "https://careers.internationalsos.com/job/Phoenix-Security-Manager%2C-Aviation-&-Maritime-AZ-85016/1444733300/"}, {"e": "Tokio Marine HCC", "t": "Specialty Underwriter, Crisis Management (kidnap and ransom)", "l": "Chappaqua, NY", "c": "Kidnap and ransom, crisis", "u": "https://tmhcc.wd108.myworkdayjobs.com/External/job/New-York---Chappaqua/Specialty-Underwriter-Crisis-Management_2026-648"}, {"e": "Trupanion", "t": "Inbound Sales Specialist (Pacific time hours)", "l": "Remote", "c": "Pet", "u": "https://jobs.smartrecruiters.com/Trupanion1/744000158130399"}, {"e": "Trupanion", "t": "Regional Sales Director, Vet Channel (Great Lakes)", "l": "Chicago, Detroit or Minneapolis", "c": "Pet", "u": "https://jobs.smartrecruiters.com/Trupanion1/744000159963279"}, {"e": "Trupanion", "t": "Territory Sales Partner (23 markets, independent business owner)", "l": "Multiple cities", "c": "Pet", "u": "https://careers.smartrecruiters.com/Trupanion1"}, {"e": "Trupanion", "t": "Veterinary Sales Associate", "l": "Anchorage, AK", "c": "Pet", "u": "https://careers.smartrecruiters.com/Trupanion1"}, {"e": "Trupanion", "t": "Veterinary Sales Associate", "l": "Salem, OR", "c": "Pet", "u": "https://jobs.smartrecruiters.com/Trupanion1/744000157577959"}, {"e": "Trupanion", "t": "Veterinary Sales Associate", "l": "Seattle, WA", "c": "Pet", "u": "https://careers.smartrecruiters.com/Trupanion1"}, {"e": "Trupanion", "t": "Veterinary Sales Associate (part time)", "l": "Sanford, FL", "c": "Pet", "u": "https://careers.smartrecruiters.com/Trupanion1"}, {"e": "Wellfleet (Berkshire Hathaway)", "t": "Appeals Analyst", "l": "Springfield, MA", "c": "Student and international health", "u": "https://medprou.csod.com/ux/ats/careersite/10/home/requisition/2129"}, {"e": "Wellfleet (Berkshire Hathaway)", "t": "Product & Regulatory Filing Analyst (student health and A&H)", "l": "United States", "c": "Student and international health", "u": "https://medprou.csod.com/ux/ats/careersite/10/home/requisition/2180"}, {"e": "Wellfleet (Berkshire Hathaway)", "t": "Sales Producer", "l": "United States", "c": "Student and international health", "u": "https://medprou.csod.com/ux/ats/careersite/10/home/requisition/2124"}, {"e": "Aon (Affinity Travel Practice)", "t": "Claims Manager I, travel insurance", "l": "Plainview, NY", "c": "Travel", "u": "https://jobs.aon.com/jobs/105848?lang=en-us"}, {"e": "Aon (Affinity Travel Practice)", "t": "Claims Specialist I, travel insurance", "l": "Plainview, NY", "c": "Travel", "u": "https://jobs.aon.com/jobs/108218?lang=en-us"}, {"e": "Aon (K&K Insurance)", "t": "Business Development Professional (sports, leisure and entertainment)", "l": "Remote (Indiana)", "c": "A&H", "u": "https://jobs.aon.com/jobs/111761?lang=en-us"}, {"e": "Aon (K&K Insurance)", "t": "Claims Professional I", "l": "Remote (Indiana)", "c": "A&H", "u": "https://jobs.aon.com/jobs/103432?lang=en-us"}, {"e": "Aon (K&K Insurance)", "t": "Operations Specialist I", "l": "Fort Wayne, IN", "c": "A&H", "u": "https://jobs.aon.com/jobs/108220?lang=en-us"}, {"e": "Aon (K&K Insurance)", "t": "Underwriter, Motorsports Division", "l": "Fort Wayne, IN", "c": "A&H", "u": "https://jobs.aon.com/jobs/108353?lang=en-us"}, {"e": "Aon (K&K Insurance)", "t": "Underwriting Professional, Leisure", "l": "Fort Wayne, IN", "c": "A&H", "u": "https://jobs.aon.com/jobs/106340?lang=en-us"}, {"e": "Aon (K&K Insurance)", "t": "Underwriting Specialist II", "l": "Fort Wayne, IN", "c": "A&H", "u": "https://jobs.aon.com/jobs/105075?lang=en-us"}, {"e": "Aon (NFP)", "t": "Senior Underwriter, Medical Stop Loss", "l": "Woodbury, NJ", "c": "Stop loss", "u": "https://jobs.aon.com/jobs/113140?lang=en-us"}, {"e": "Aon (NFP)", "t": "Underwriter (Accident & Health experience preferred)", "l": "Chicago, IL", "c": "A&H", "u": "https://jobs.aon.com/jobs/111178?lang=en-us"}, {"e": "Aon (NFP)", "t": "Underwriting Assistant, Stop Loss", "l": "Woodbury, NJ", "c": "Stop loss", "u": "https://jobs.aon.com/jobs/113138?lang=en-us"}, {"e": "Convex Insurance", "t": "VP Underwriter, Accident & Health US (transportation and gig workers)", "l": "United States", "c": "Occupational accident", "u": "https://convexin.pinpointhq.com/en/postings/b6c7dfe1-cfeb-4061-a64e-f200d9a0e47d"}, {"e": "Marsh McLennan Agency (Mercer's parent group)", "t": "Benefit Specialist, Voluntary Benefits", "l": "Conshohocken, PA", "c": "A&H", "u": "https://mmc.wd1.myworkdayjobs.com/MMC/job/Conshohocken---Washington/Benefit-Specialist---Voluntary-Benefits_R_361794"}, {"e": "Marsh McLennan Agency (Mercer's parent group)", "t": "Stop Loss Consultant", "l": "Conshohocken, PA", "c": "Stop loss", "u": "https://mmc.wd1.myworkdayjobs.com/MMC/job/Conshohocken---Washington/Stop-Loss-Consultant_R_359721-1"}, {"e": "Aflac", "t": "Claims Specialist Trainee (accident, cancer and wellness claims; must live in Nebraska)", "l": "Omaha, NE", "c": "Supplemental health", "u": "https://careers.aflac.com/job/Omaha-Claims-Specialist-Trainee-%28Must-reside-in-Nebraska%29-NE-68046/1447781200/"}, {"e": "Chubb", "t": "Business Development Manager, Chubb Workplace Benefits (supplemental products)", "l": "Atlanta, GA", "c": "Supplemental health", "u": "https://fa-ewgu-saasfaprod1.fa.ocs.oraclecloud.com/hcmUI/CandidateExperience/en/sites/CX_2001/job/38541"}, {"e": "Chubb", "t": "Business Development Manager, Chubb Workplace Benefits (supplemental products)", "l": "Austin, TX", "c": "Supplemental health", "u": "https://fa-ewgu-saasfaprod1.fa.ocs.oraclecloud.com/hcmUI/CandidateExperience/en/sites/CX_2001/job/27857"}, {"e": "Chubb", "t": "Business Development Manager, Chubb Workplace Benefits (supplemental products)", "l": "Tennessee", "c": "Supplemental health", "u": "https://fa-ewgu-saasfaprod1.fa.ocs.oraclecloud.com/hcmUI/CandidateExperience/en/sites/CX_2001/job/38540"}, {"e": "Pivot Health", "t": "Account Manager (short term medical and fixed indemnity)", "l": "Remote", "c": "Short term medical", "u": "https://jobs.lever.co/healthcare/2c0f04d4-dd16-405b-9179-dbe515cd1f96"}, {"e": "Symetra", "t": "Benefits Specialist, Workforce Benefits Account Management, South/Central Region (includes supplemental health)", "l": "Remote", "c": "Supplemental health", "u": "https://symetra.eightfold.ai/careers/job/446722003230"}, {"e": "Symetra", "t": "Benefits Specialist, Workforce Benefits Account Management, West Region (includes supplemental health)", "l": "Remote", "c": "Supplemental health", "u": "https://symetra.eightfold.ai/careers/job/446721645956"}, {"e": "Seven Corners", "t": "Provider Contracting Account Manager", "l": "Carmel, IN (remote)", "c": "Travel", "u": "https://recruiting.paylocity.com/Recruiting/Jobs/Details/4397721"}, {"e": "Jencap", "t": "Senior Underwriter, Medical Stop Loss", "l": "Phoenix, AZ (remote)", "c": "Stop loss", "u": "https://job-boards.greenhouse.io/jencapinc/jobs/5186894007"}];
  var list=document.getElementById('ij_list');if(!list)return;
  var q=document.getElementById('ij_q'),c=document.getElementById('ij_c'),cnt=document.getElementById('ij_count');
  function esc(s){return String(s).replace(/[&<>"]/g,function(m){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[m]})}
  function draw(){
    var qq=q.value.toLowerCase().trim(),cc=c.value;
    var rows=J.filter(function(j){return (!cc||j.c===cc)&&(!qq||(j.e+' '+j.t+' '+j.l).toLowerCase().indexOf(qq)>-1)});
    var groups={};rows.forEach(function(j){(groups[j.e]=groups[j.e]||[]).push(j)});
    var names=Object.keys(groups).sort(function(a,b){return a.localeCompare(b)});
    cnt.textContent=rows.length+' of '+J.length+' jobs at '+names.length+(names.length===1?' employer':' employers');
    list.innerHTML=names.map(function(n){
      var items=groups[n].slice().sort(function(a,b){return a.t.localeCompare(b.t)||a.l.localeCompare(b.l)});
      return '<details class="ijg" '+(qq||cc?'open':'')+'><summary><strong>'+esc(n)+'</strong> <span class="ijn">'+items.length+(items.length===1?' job':' jobs')+'</span></summary><ul>'+
        items.map(function(j){return '<li><a href="'+esc(j.u)+'" target="_blank" rel="noopener">'+esc(j.t)+'</a><span class="ijm">'+esc(j.l)+' · '+esc(j.c)+'</span></li>'}).join('')+'</ul></details>';
    }).join('')||'<div class="empty"><h3>No jobs match</h3><p style="margin-inline:auto">Try a different search.</p></div>';
  }
  q.addEventListener('input',draw);c.addEventListener('change',draw);draw();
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
  nav.addEventListener('click',function(e){if(phone.matches&&e.target.closest('a'))openDrawer(false)});
  document.addEventListener('keydown',function(e){if(e.key==='Escape'&&nav.classList.contains('open'))openDrawer(false)});
  find.addEventListener('input',function(){
    var q=find.value.toLowerCase().trim(),any=false;
    [].forEach.call(nav.querySelectorAll('.sidegrp'),function(g){
      var shown=0;
      [].forEach.call(g.querySelectorAll('a'),function(a){var m=!q||a.textContent.toLowerCase().indexOf(q)>-1;a.style.display=m?'':'none';if(m)shown++});
      g.style.display=shown?'':'none';if(shown)any=true;
    });
    var hmatch=false;[].forEach.call(nav.querySelectorAll('.sidehome'),function(h){var m=!q||h.textContent.toLowerCase().indexOf(q)>-1;h.style.display=m?'':'none';if(m)hmatch=true});
    none.hidden=any||hmatch;
  });

  /* Collapsible page list groups: click a group heading to fold or unfold it */
  [].forEach.call(nav.querySelectorAll('.sidegrp'),function(g){
    var h=g.querySelector(':scope > h2');if(!h||h.classList.contains('sidelink'))return;
    h.setAttribute('role','button');h.setAttribute('tabindex','0');h.setAttribute('aria-expanded','true');h.classList.add('sidetog');
    function tog(){var shut=g.classList.toggle('shut');h.setAttribute('aria-expanded',shut?'false':'true')}
    h.addEventListener('click',tog);
    h.addEventListener('keydown',function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();tog()}});
  });
  find.addEventListener('input',function(){nav.classList.toggle('filtering',!!find.value.trim())});
  if(!window.ASRA_PREVIEW){
    var cur=nav.querySelector('a[href="'+location.pathname+'"]');
    if(cur){[].forEach.call(nav.querySelectorAll('[aria-current]'),function(a){a.removeAttribute('aria-current')});cur.setAttribute('aria-current','page')}
  }
})();
