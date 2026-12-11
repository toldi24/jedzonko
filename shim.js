/* Jedzonko: logowanie kodem z e-maila (Supabase) + warstwa zgodności z kodem aplikacji.
   Aplikacja korzysta z window.claude.use('db'|'user'|'downloads'|'sample'); ten plik dostarcza je na Supabase. */
(function(){
'use strict';
var CFG=window.JEDZONKO_CONFIG||{};
var OWNER=String(CFG.OWNER_EMAIL||'').trim().toLowerCase();
var sb=null,session=null,started=false;

function $(id){return document.getElementById(id)}
function ok(v){return v&&!/WKLEJ_TUTAJ/.test(v)}

/* ---------- ekran logowania ---------- */
var CSS='#lg{position:fixed;inset:0;z-index:99999;background:var(--bg,#f2f8f4);color:var(--fg,#12251c);display:flex;align-items:center;justify-content:center;padding:max(16px,env(safe-area-inset-top)) max(16px,env(safe-area-inset-right)) max(16px,env(safe-area-inset-bottom)) max(16px,env(safe-area-inset-left));font:16px/1.45 Inter,-apple-system,"Segoe UI",Roboto,sans-serif}'+
'#lg .lgbox{display:block;height:auto;min-height:0;width:100%;max-width:380px;background:var(--surface,#fff);border:1px solid var(--line,#d9e6dd);border-radius:18px;padding:28px 24px;box-sizing:border-box}'+
'#lg h1{font:600 30px Newsreader,Georgia,serif;margin:0 0 4px}#lg p{margin:0 0 16px;color:var(--muted,#5d7167);font-size:14px}'+
'#lg label{display:block;font-size:13px;font-weight:600;margin:0 0 6px}'+
'#lg input{width:100%;box-sizing:border-box;font:inherit;font-size:17px;padding:12px 14px;border-radius:12px;border:1px solid var(--line,#d9e6dd);background:var(--bg,#f2f8f4);color:inherit;margin-bottom:12px}'+
'#lg input.code{letter-spacing:.35em;text-align:center;font-size:24px}'+
'#lg button{width:100%;font:600 16px Inter,sans-serif;padding:13px;border-radius:12px;border:0;background:var(--accent,#2f7a55);color:#fff;cursor:pointer}'+
'#lg button:disabled{opacity:.55;cursor:default}#lg button.ghost{background:none;color:var(--muted,#5d7167);font-weight:500;font-size:14px;margin-top:6px;padding:8px}'+
'#lg .err{color:#b3261e;font-size:14px;min-height:20px;margin:0 0 8px}#lg .ok{color:var(--accent,#2f7a55);font-size:14px;margin:0 0 8px}';
function lgBox(html){
  var el=$('lg');
  if(!el){var st=document.createElement('style');st.textContent=CSS;document.head.appendChild(st);el=document.createElement('div');el.id='lg';document.body.appendChild(el)}
  el.innerHTML='<div class="lgbox">'+html+'</div>';return el;
}
function hideLogin(){var el=$('lg');if(el)el.remove()}
function showMsg(html){lgBox('<h1>Jedzonko</h1><p>'+html+'</p>')}

function showEmail(prefill,msg){
  lgBox('<h1>Jedzonko</h1><p>Zaloguj się adresem e-mail. Wyślemy Ci jednorazowy kod, hasło nie jest potrzebne.</p>'+
   '<label for="lgm">Adres e-mail</label><input id="lgm" type="email" inputmode="email" autocomplete="email" autocapitalize="off" placeholder="np. anna@gmail.com" value="'+esc(prefill||'')+'">'+
   '<div class="err" id="lge">'+(msg||'')+'</div><button id="lgb">Wyślij kod logowania</button>'+
   '<p style="margin:14px 0 0;font-size:13px">Dostęp mają tylko osoby zaproszone przez właściciela aplikacji. Jeśli nie możesz wejść, skontaktuj się z nim.</p>');
  var b=$('lgb'),i=$('lgm');
  function go(){
    var mail=i.value.trim().toLowerCase();
    if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(mail)){$('lge').textContent='Wpisz poprawny adres e-mail.';return}
    b.disabled=true;b.textContent='Wysyłam…';$('lge').textContent='';
    sb.auth.signInWithOtp({email:mail,options:{shouldCreateUser:true}}).then(function(r){
      if(r.error){b.disabled=false;b.textContent='Wyślij kod logowania';$('lge').textContent=errTxt(r.error);return}
      showCode(mail);
    },function(){b.disabled=false;b.textContent='Wyślij kod logowania';$('lge').textContent='Brak połączenia z internetem.'});
  }
  b.onclick=go;i.onkeydown=function(e){if(e.key==='Enter')go()};setTimeout(function(){try{i.focus()}catch(e){}},50);
}
function errTxt(e){
  var m=String(e&&e.message||'').toLowerCase();
  if(/database error|not allowed|signup|sign up|disabled/.test(m))return 'Ten adres nie ma dostępu. Poproś właściciela aplikacji o dodanie Twojego e-maila.';
  if(/rate|seconds|too many|limit/.test(m))return 'Za dużo prób. Odczekaj chwilę (około minuty) i spróbuj ponownie.';
  if(/expired|invalid|token/.test(m))return 'Kod jest błędny lub wygasł. Sprawdź go albo poproś o nowy.';
  return 'Nie udało się: '+(e&&e.message||'błąd')+'.';
}
function showCode(mail,msg){
  lgBox('<h1>Wpisz kod</h1><p>Wysłaliśmy kod na adres <b>'+esc(mail)+'</b>. Sprawdź też folder Spam. Wiadomość może przyjść po minucie.</p>'+
   '<label for="lgc">Kod z e-maila</label><input id="lgc" class="code" inputmode="numeric" autocomplete="one-time-code" maxlength="10" placeholder="••••••">'+
   '<div class="err" id="lge">'+(msg||'')+'</div><button id="lgb">Zaloguj</button>'+
   '<button class="ghost" id="lgr" disabled>Wyślij kod ponownie</button><button class="ghost" id="lgx">Zmień adres e-mail</button>');
  var b=$('lgb'),i=$('lgc'),r=$('lgr'),left=60,tm;
  function tick(){r.textContent=left>0?'Wyślij kod ponownie (za '+left+' s)':'Wyślij kod ponownie';r.disabled=left>0;if(left>0){left--;tm=setTimeout(tick,1000)}}tick();
  function go(){
    var tok=i.value.replace(/\D/g,'');
    if(tok.length<6){$('lge').textContent='Kod ma co najmniej 6 cyfr.';return}
    b.disabled=true;b.textContent='Sprawdzam…';$('lge').textContent='';
    sb.auth.verifyOtp({email:mail,token:tok,type:'email'}).then(function(x){
      if(x.error||!x.data||!x.data.session){b.disabled=false;b.textContent='Zaloguj';$('lge').textContent=errTxt(x.error||{message:'invalid'});return}
      clearTimeout(tm);session=x.data.session;boot();
    },function(){b.disabled=false;b.textContent='Zaloguj';$('lge').textContent='Brak połączenia z internetem.'});
  }
  b.onclick=go;i.onkeydown=function(e){if(e.key==='Enter')go()};
  i.oninput=function(){var d=i.value.replace(/\D/g,'');if(d.length>=6&&d.length===i.value.length&&d.length===6)go()};
  r.onclick=function(){r.disabled=true;sb.auth.signInWithOtp({email:mail,options:{shouldCreateUser:true}}).then(function(z){left=60;if(z.error)$('lge').textContent=errTxt(z.error);else{$('lge').textContent='';$('lge').className='ok';$('lge').textContent='Wysłano nowy kod.'}tick()})};
  $('lgx').onclick=function(){clearTimeout(tm);showEmail(mail)};
  setTimeout(function(){try{i.focus()}catch(e){}},50);
}
function esc(s){return String(s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}

/* ---------- baza: ścieżki jak w Claude (db), tabela public.docs ---------- */
function snap(path,row,fromCache){
  var d=row?row.data:undefined;
  return {id:path.split('/').pop(),exists:!!row,metadata:{fromCache:!!fromCache,hasPendingWrites:false},data:function(){return d}};
}
function dbDoc(path){
  var api={
    get:function(){return sb.from('docs').select('path,data').eq('path',path).maybeSingle().then(function(r){if(r.error)throw r.error;return snap(path,r.data)})},
    set:function(data){return sb.from('docs').upsert({path:path,data:data,updated_at:new Date().toISOString()}).then(function(r){if(r.error)throw r.error})},
    update:function(data){return api.get().then(function(s){var o=Object.assign({},s.exists?s.data():{},data);return api.set(o)})},
    delete:function(){return sb.from('docs').delete().eq('path',path).then(function(r){if(r.error)throw r.error})},
    onSnapshot:function(cb,errcb){
      var last=null,dead=false,ch=null,tm=null;
      function pull(first){
        sb.from('docs').select('path,data,updated_at').eq('path',path).maybeSingle().then(function(r){
          if(dead)return;
          if(r.error){if(errcb)errcb(r.error);return}
          var sig=r.data?r.data.updated_at:'none';
          if(first||sig!==last){last=sig;cb(snap(path,r.data))}
        },function(e){if(!dead&&errcb)errcb(e)});
      }
      pull(true);
      try{ch=sb.channel('d:'+path+':'+Math.random().toString(36).slice(2)).on('postgres_changes',{event:'*',schema:'public',table:'docs',filter:'path=eq.'+path},function(){pull(false)}).subscribe()}catch(e){}
      tm=setInterval(function(){if(!document.hidden)pull(false)},25000);
      document.addEventListener('visibilitychange',vis);function vis(){if(!document.hidden)pull(false)}
      return function(){dead=true;clearInterval(tm);document.removeEventListener('visibilitychange',vis);try{if(ch)sb.removeChannel(ch)}catch(e){}};
    }
  };
  return api;
}
function dbCol(path){
  return {
    doc:function(k){return dbDoc(path+'/'+k)},
    get:function(){
      return sb.from('docs').select('path,data').like('path',path+'/%').then(function(r){
        if(r.error)throw r.error;
        var docs=(r.data||[]).filter(function(x){return x.path.slice(path.length+1).indexOf('/')<0}).map(function(x){return snap(x.path,x)});
        return {docs:docs,size:docs.length,empty:!docs.length,forEach:function(f){docs.forEach(f)}};
      });
    }
  };
}
var DB={doc:dbDoc,collection:dbCol};
var USER={
  id:function(){return Promise.resolve(session&&session.user&&session.user.id||null)},
  isOwner:function(){return Promise.resolve(!!OWNER&&!!session&&String(session.user.email||'').toLowerCase()===OWNER)},
  profiles:function(){return Promise.resolve({})}
};
var DL={save:function(o){return new Promise(function(res){
  var ext=(o.filename.split('.').pop()||'').toLowerCase(),type=ext==='pdf'?'application/pdf':ext==='json'?'application/json':'application/octet-stream';
  var url=URL.createObjectURL(new Blob([o.data],{type:type})),a=document.createElement('a');
  a.href=url;a.download=o.filename;document.body.appendChild(a);a.click();
  setTimeout(function(){a.remove();URL.revokeObjectURL(url);res()},800);
})}};
window.claude={use:function(n){return Promise.resolve(n==='db'?DB:n==='user'?USER:n==='downloads'?DL:null)}};
window.__logout=function(){
  if(!sb)return;
  sb.auth.signOut().then(function(){try{localStorage.removeItem('planer-posilkow-v1');localStorage.removeItem('jedzonko-reg');localStorage.removeItem('jedzonko-uid')}catch(e){}location.reload()});
};

/* ---------- start aplikacji po zalogowaniu ---------- */
function boot(){
  if(started)return;started=true;hideLogin();
  try{
    var prev=localStorage.getItem('jedzonko-uid'),cur=session.user.id;
    if(prev&&prev!==cur){localStorage.removeItem('planer-posilkow-v1');localStorage.removeItem('jedzonko-reg');localStorage.removeItem('jedzonko-first')}
    localStorage.setItem('jedzonko-uid',cur);
  }catch(e){}
  var s=document.createElement('script');s.textContent=$('app-src').textContent;document.body.appendChild(s);
  if('serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js').catch(function(){});
}
function init(){
  if(!window.supabase||!ok(CFG.SUPABASE_URL)||!ok(CFG.SUPABASE_ANON_KEY)){
    showMsg('Aplikacja nie jest jeszcze skonfigurowana. Uzupełnij plik <b>config.js</b> (adres Supabase i klucz anon), zgodnie z instrukcją w README.');return}
  sb=window.supabase.createClient(CFG.SUPABASE_URL,CFG.SUPABASE_ANON_KEY,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:false}});
  sb.auth.getSession().then(function(r){
    if(r&&r.data&&r.data.session){session=r.data.session;boot()}else showEmail('');
  },function(){showEmail('')});
  sb.auth.onAuthStateChange(function(ev,s){if(ev==='SIGNED_OUT'&&started)location.reload();if(s)session=s});
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
