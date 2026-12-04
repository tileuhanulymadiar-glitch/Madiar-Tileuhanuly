const $=id=>document.getElementById(id);
const SETS={lo:26,up:26,di:10,sy:32},YEAR=31557600,RULES=10000,ALP=['lo','up','di','sy'];
const BASE=["123456","password","qwerty","admin","letmein","welcome","iloveyou","monkey","dragon","football","master","sunshine","princess","login","abc123","starwars","shadow","superman","michael","batman","trustno1","freedom","whatever","hello","azerty","qazwsx","1q2w3e","пароль","йцукен","привет","qwertyuiop","asdfgh","zxcvbn","111111","000000","computer","internet","baseball","soccer","jordan","hunter","ranger","cheese","summer","winter","secret","almaty","kazakhstan","root","test","guest","user"];
const LEET={'@':'a','0':'o','1':'i','3':'e','$':'s','5':'s','4':'a','7':'t','!':'i'};
const PRESETS=[[1,'Форма входа, 10/с'],[3,'Сервис без лимита, 1 000/с'],[10,'GPU, быстрый хеш, 10 млрд/с'],[13,'Кластер, 10 трлн/с']];
const pl=(n,f)=>{n=Math.abs(Math.round(n));const a=n%10,b=n%100;return b>10&&b<20?f[2]:a===1?f[0]:a>1&&a<5?f[1]:f[2]};
const nf=(x,d=1)=>x.toLocaleString('ru-RU',{maximumFractionDigits:d});
const sci=x=>{if(x<1e6)return nf(x,x<10?2:0);const e=Math.floor(Math.log10(x));return nf(x/10**e,2)+'·10<sup>'+e+'</sup>'};
function dur(s){
 if(s===Infinity)return '∞';
 if(s<1){const u=s*1e6;return 'доли секунды <small>(≈ '+(u<1?'< 1 мкс':u<1000?nf(u,u<10?1:0)+' мкс':nf(s*1e3,0)+' мс')+')</small>'}
 if(s<60)return nf(s,s<10?1:0)+' с';
 if(s<3600)return nf(s/60,s<600?1:0)+' мин';
 if(s<86400)return nf(s/3600,1)+' ч';
 if(s<YEAR)return nf(s/86400,s<864000?1:0)+' сут';
 const y=s/YEAR;
 if(y<1e3)return nf(y,y<10?1:0)+' '+((y<10&&Math.round(y*10)%10)?'года':pl(y,['год','года','лет']));
 if(y<1e6)return nf(y/1e3,1)+' тыс. лет';
 if(y<1e9)return nf(y/1e6,1)+' млн лет';
 if(y<1e12)return nf(y/1e9,1)+' млрд лет';
 return sci(y)+' лет';
}
const nfi=x=>x<1e15?nf(x,0):sci(x);
function dictGuesses(pw){
 if(!pw)return null;
 const low=pw.toLowerCase(),stem=low.replace(/^[^a-zа-яё0-9]+|[^a-zа-яё]+$/g,'').replace(/^[0-9]+/,''),
  unleet=stem.replace(/[@0134$57!]/g,c=>LEET[c]);
 let i=BASE.indexOf(low);if(i>=0)return{g:i+1,base:low};
 for(const c of [stem,unleet]){i=BASE.indexOf(c);if(i>=0)return{g:(i+1)*RULES,base:c}}
 return null;
}
function state(){
 const alpha=ALP.reduce((a,k)=>a+($(k).checked?SETS[k]:0),0);
 return{alpha,len:+$('len').value,speed:Math.pow(10,+$('spd').value),lim:Math.max(1,+$('lim').value||1),win:$('win').value==='inf'?Infinity:+$('win').value,ips:Math.max(2,+$('ips').value||2),dict:$('dict').checked,dist:$('dist').checked,leak:$('leak').checked,tfa:$('tfa').checked,pw:$('pw').value};
}
function calc(S){
 const N=Math.pow(S.alpha,S.len),d=S.dict?dictGuesses(S.pw):null,G=d?Math.min(d.g,N):N,perIp=S.lim/60;
 const winTxt=S.win===900?'15 мин':S.win===86400?'24 ч':'навсегда';
 const out=[];
 const mk=(name,a,h,av,hv,hb)=>out.push({name,a,h,av,hv,hb});
 // 1. без защиты
 mk('Без защиты',N/S.speed,G/S.speed,'Все '+nfi(N)+' вариантов при '+nfi(S.speed)+' попыток/с.',
   S.leak?'Утечка хешей: перебор офлайн на железе атакующего.':d?'Словарная атака: «'+d.base+'» + типичные добавки, около '+nfi(G)+' попыток.':'Словарь не помогает, остаётся полный перебор.');
 // 2. лимит частоты
 const rr=Math.min(S.speed,perIp*(S.dist?S.ips:1)),rh=S.leak?S.speed:rr;
 mk('Ограничение частоты',N/perIp,G/rh,perIp>=1?nf(S.lim,0)+' попыток в минуту: '+nfi(perIp)+' попыток/с.':nf(S.lim,0)+' попыток в минуту с одного IP.',
   S.leak?'Утечка хешей: лимит на сервере больше ничего не ограничивает.':S.dist?'Распределённая атака: '+nf(S.ips,0)+' IP × '+nf(S.lim,0)+'/мин = '+nfi(rr)+' попыток/с.':'Один IP, лимит работает как задумано.');
 // 3. блокировка
 const fin=S.win!==Infinity;
 const arith=fin?N/5*S.win:Infinity;
 let hon;
 if(S.leak)hon=G/S.speed;
 else if(fin)hon=Math.max(G/S.speed,(Math.ceil(G/5)-1)*S.win);
 else hon=G<=5?G/S.speed:Infinity;
 mk('Блокировка после 5 попыток',arith,hon,fin?'5 попыток, затем пауза '+winTxt+': '+nfi(5/S.win)+' попыток/с.':'После пяти ошибок вход закрыт. Шанс угадать за 5 попыток: '+sci(Math.min(1,5/N))+'.',
   S.leak?'Утечка хешей: блокировка на сервере не участвует.':'Блокировка идёт по аккаунту, ботнет не ускоряет её. '+(d?'Но «'+d.base+'» входит в первые '+nfi(d.g)+' пробуемых паролей; при распылении по тысячам аккаунтов хватит и пяти попыток на каждый.':'Остаётся распыление частых паролей по многим аккаунтам.'));
 if(S.tfa)out.forEach(o=>{o.h2=o.h;o.h=Infinity});
 return{N,out};
}
function pct(s){return s===Infinity?100:Math.max(1.5,Math.min(100,(Math.log10(Math.max(s,1e-6))+6)/26*100))}
const TICKS=[[0,'1 с'],[3.556,'1 ч'],[7.5,'1 год'],[10.5,'1000 лет'],[17.64,'возраст Вселенной']].map(([l,t])=>[(l+6)/26*100,t]);
function render(){
 const S=state();
 $('lenv').textContent=S.len+' '+pl(S.len,['символ','символа','символов']);
 const e=Math.round(Math.log10(S.speed));
 $('spdv').innerHTML='10<sup>'+e+'</sup> /с';
 $('presets').querySelectorAll('button').forEach(b=>b.classList.toggle('on',+b.dataset.e===e));
 if(!S.alpha){$('sum').innerHTML='Выберите хотя бы один набор символов.';$('sc').innerHTML='';return}
 const R=calc(S),bits=S.len*Math.log2(S.alpha);
 $('sum').innerHTML='<span>Вариантов<br><b>'+S.alpha+'<sup>'+S.len+'</sup> = '+sci(R.N)+'</b></span><span>Энтропия<br><b>'+nf(bits,1)+' бит</b></span>';
 const a4=Math.pow(S.alpha,4);
 $('lenx').innerHTML='Четыре лишних символа умножают число вариантов в '+sci(a4)+' раз. При офлайн-переборе на скорости '+sci(S.speed)+'/с полный перебор для '+S.len+' '+pl(S.len,['символа','символов','символов'])+' занимает '+dur(R.N/S.speed)+', для '+(S.len+4)+' символов: '+dur(R.N*a4/S.speed)+'.';
 $('lockx').innerHTML=S.win===Infinity?'После пяти ошибок вход закрыт навсегда. Шанс угадать за пять попыток: '+sci(Math.min(1,5/R.N))+'. Но при утечке хешей блокировка не действует.':'Скорость падает с '+sci(S.speed)+' попыток/с до одной попытки в '+dur(S.win/5)+': полный перебор вместо '+dur(R.N/S.speed)+' занимает '+dur(R.N/5*S.win)+'. Но при утечке хешей блокировка не действует.';
 const tk=TICKS.map(t=>'<i class="tick" style="left:'+t[0]+'%"></i>').join('');
 $('axis').innerHTML=TICKS.map(t=>'<span style="left:'+Math.min(92,Math.max(4,t[0]))+'%">'+t[1]+'</span>').join('');
 $('sc').innerHTML=R.out.map(o=>{
  const ratio=o.a/o.h,hm=S.tfa?'∞ <small>вход закрыт вторым фактором. Пароль подобрали бы за '+dur(o.h2)+'.</small>':dur(o.h);
  let gap='';
  if(S.tfa)gap='<p class="gap n">Пароль найден или нет, без второго фактора вход закрыт (кроме фишинга и перехвата кода).</p>';
  else if(isFinite(ratio)&&ratio>1.5)gap='<p class="gap">Разрыв: реальная атака быстрее оценки сверху в '+sci(ratio)+' раз.</p>';
  else if(o.a===Infinity&&o.h!==Infinity)gap='<p class="gap">Разрыв: «навсегда» на бумаге, но слабый пароль падает за '+dur(o.h)+'.</p>';
  else if(o.h===Infinity)gap='<p class="gap n">Разрыва нет: подбор остановлен блокировкой.</p>';
  return '<article class="sc"><h3>'+o.name+'</h3><div class="cols"><div class="a"><span class="lab">Арифметика</span><b class="big">'+dur(o.a)+'</b><p class="sub">'+o.av+'</p></div><div class="h"><span class="lab">Честная оценка</span><b class="big">'+hm+'</b><p class="sub">'+o.hv+'</p></div></div><div class="bars">'+tk+'<i class="bar a" style="width:'+pct(o.a)+'%"></i><i class="bar h" style="width:'+pct(S.tfa?Infinity:o.h)+'%"></i></div>'+gap+'</article>';
 }).join('');
}
/* журнал инцидентов: вымышленные события в виртуальном времени */
let kind='none',timer=null;
const KINDS=[['none','Без защиты'],['rate','Лимит частоты'],['lock','Блокировка']];
function lt(s){if(s<1e-3)return nf(s*1e6,1)+' мкс';if(s<1)return nf(s*1e3,1)+' мс';return dur(s).replace(/<[^>]+>/g,'')}
function genLog(S){
 const N=Math.pow(S.alpha,S.len),d=S.dict?dictGuesses(S.pw):null,T=Math.max(1,Math.ceil(d?Math.min(d.g,N):N/2)),E=[];
 const add=(t,k,g,x)=>E.push({t,k,g,x}),skip=(t,x)=>add(t,'info','…',x),T_=nfi(T);
 if(kind==='none'){
  const r=S.speed,m=Math.min(T-1,4);
  for(let i=1;i<=m;i++)add((i-1)/r,'deny','ОТКАЗ','попытка №'+i+': неверный пароль');
  if(T-1>m)skip(m/r,'ещё '+nfi(T-1-m)+' попыток, ни одного отказа по частоте');
  add((T-1)/r,'ok','ВХОД','попытка №'+T_+': пароль подошёл');
 }else if(kind==='rate'){
  const L=S.lim,w=Math.ceil(T/L),ks=w<=3?[...Array(w).keys()]:[0,1,w-1];
  ks.forEach((k,j)=>{
   if(j===2&&w>3)skip(120,'ещё '+nfi(w-3)+' окон по минуте: '+nf(L,0)+' попыток, затем 429');
   const b=k*60,f=k*L+1,l=Math.min(k*L+L,T);
   if(k<w-1){
    add(b,'deny','ОТКАЗ',(f===l?'попытка №'+nfi(f):'попытки №'+nfi(f)+'–№'+nfi(l))+': неверный пароль');
    add(b+.001,'limit','429','попытка №'+nfi(l+1)+': Too Many Requests, повторить через 60 с');
    add(b+60,'info','СБРОС','окно 60 с закончилось, счётчик обнулён');
   }else{
    if(l-1>=f)add(b,'deny','ОТКАЗ','попытки №'+nfi(f)+'–№'+nfi(l-1)+': неверный пароль');
    add(b+(T-f)/Math.max(S.speed,1),'ok','ВХОД','попытка №'+T_+': пароль подошёл');
   }
  });
  if(S.dist)add(0,'info','ИНФО','Лимит считается на IP: с '+nf(S.ips,0)+' адресов атака шла бы в '+nf(S.ips,0)+' раз быстрее.');
 }else{
  const W=S.win,c=Math.ceil(T/5),wt=W===900?'15 мин':W===86400?'24 ч':'навсегда';
  if(W===Infinity&&T>5){
   add(0,'deny','ОТКАЗ','попытки №1–№5: неверный пароль');
   add(.001,'lock','БЛОК','5 неудач подряд: аккаунт заблокирован навсегда');
   add(.002,'limit','403','дальнейшие попытки отклоняются без проверки пароля');
   add(.003,'info','СТОП','подбор остановлен. Шанс угадать за 5 попыток: '+sci(Math.min(1,5/N)));
  }else{
   const ks=c<=3?[...Array(c).keys()]:[0,1,c-1];
   ks.forEach((k,j)=>{
    if(j===2&&c>3)skip(2*W,'ещё '+nfi(c-3)+' циклов: 5 попыток, блокировка '+wt);
    const b=k*(W===Infinity?0:W),f=k*5+1;
    if(k<c-1){
     add(b,'deny','ОТКАЗ','попытки №'+nfi(f)+'–№'+nfi(f+4)+': неверный пароль');
     add(b+.001,'lock','БЛОК','5 неудач подряд: аккаунт заблокирован на '+wt);
     add(b+.002,'limit','403','пароль не проверяется до конца блокировки');
     add(b+W,'info','СНЯТО','блокировка снята');
    }else{
     if(T-1>=f)add(b,'deny','ОТКАЗ','попытки №'+nfi(f)+'–№'+nfi(T-1)+': неверный пароль');
     add(b+.001,'ok','ВХОД','попытка №'+T_+': пароль подошёл');
    }
   });
  }
 }
 return E;
}
function play(){
 clearInterval(timer);
 const E=genLog(state()),box=$('log');box.innerHTML='';
 const line=e=>{const d=document.createElement('div');d.className='ln k-'+e.k;
  const a=document.createElement('span');a.className='t';a.textContent=lt(e.t);
  const b=document.createElement('span');b.className='g';b.textContent=e.g;
  const c=document.createElement('span');c.innerHTML=e.x;d.append(a,b,c);box.append(d);box.scrollTop=box.scrollHeight};
 if(matchMedia('(prefers-reduced-motion: reduce)').matches){E.forEach(line);return}
 let i=0;timer=setInterval(()=>{if(i>=E.length){clearInterval(timer);return}line(E[i++])},260);
}
/* init */
$('presets').innerHTML=PRESETS.map(p=>'<button type="button" data-e="'+p[0]+'">'+p[1]+'</button>').join('');
$('presets').addEventListener('click',ev=>{const b=ev.target.closest('button');if(b){$('spd').value=b.dataset.e;render()}});
$('tabs').innerHTML=KINDS.map(k=>'<button type="button" data-k="'+k[0]+'">'+k[1]+'</button>').join('');
const syncTabs=()=>$('tabs').querySelectorAll('button').forEach(b=>b.classList.toggle('on',b.dataset.k===kind));
$('tabs').addEventListener('click',ev=>{const b=ev.target.closest('button');if(b){kind=b.dataset.k;syncTabs();play()}});
$('run').addEventListener('click',play);
document.querySelectorAll('input,select').forEach(el=>el.addEventListener('input',render));
syncTabs();render();
