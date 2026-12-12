'use strict';
const $=s=>document.querySelector(s);
const M=Worthly,{rub,time}=M;
const native=window.WorthlyAndroid;
const key='worthly.v1';
const main=$('main'),overlay=$('#overlay'),sheet=$('#sheet');
const art=n=>window.artwork?.[n]||'art/'+n+'.png';
const icon=n=>`<i aria-hidden="true" class="icon" style="--icon:url('${window.artwork?.[n]||'art/'+n+'.svg'}')"></i>`;
const pic=n=>`<img class="sprite" src="${art(n)}" alt="">`;
const btn=(doIt,label,cls='')=>`<button data-do="${doIt}" class="btn ${cls}">${label}</button>`;
const safe=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const group=value=>String(value).replace(/\B(?=(\d{3})+(?!\d))/g,' ');
let state=M.fresh(),storageError=false;
try{
  const raw=native?native.read():localStorage.getItem(key);
  if(raw)state=M.restore(raw);
}catch{storageError=true;}
let page=0,bought=false,price=state.configured?'':'25000',selected,afterSetup=null;
let timer,returnFocus;

function message(text){
  const node=$('#message');node.textContent=text;node.hidden=false;
  clearTimeout(timer);timer=setTimeout(()=>node.hidden=true,2800);
}
function save(next){
  try{
    if(storageError)throw Error();
    const json=JSON.stringify(next);
    if(native){if(!native.write(json))throw Error();}
    else localStorage.setItem(key,json);
    state=next;
    return true;
  }catch{
    message('Не удалось сохранить. Проверь доступ к памяти устройства.');
    return false;
  }
}
function meter(step){
  return '<span class="meter" aria-hidden="true"><span style="width:'+step*25+'%"></span></span>';
}
function levelPanel(){
  const {level,step}=M.progress(state.items);
  $('#level').innerHTML=icon('star')+'<span>Уровень '+level+'</span>'+meter(step);
}
function draw(){
  $('#app').classList.toggle('progress-page',page===2);
  levelPanel();
  $('#scene').style.backgroundImage='url("'+art('forest')+'")';
  $('#settings').innerHTML=icon('settings');
  $('#pet').innerHTML=pic('fox');
  $('nav').innerHTML=[['home','Главная'],['history','История'],['chart','Прогресс']].map(([ic,t],i)=>
    `<button data-do="go" data-id="${i}" class="${page===i?'on':''}" ${page===i?'aria-current="page"':''}>${icon(ic)}${t}</button>`).join('');
  if(page===0)home();
  if(page===1)historyPage();
  if(page===2)statsPage();
}
function go(next){
  closeSheet();page=next;draw();window.scrollTo(0,0);$('#message').hidden=true;
}
function show(heading,content){
  if(overlay.hidden)returnFocus=document.activeElement;
  sheet.innerHTML=`<div class="heading"><h2 id="dialogTitle">${heading}</h2><button class="round" data-do="close" aria-label="Закрыть">${icon('close')}</button></div>${content}`;
  overlay.hidden=false;$('#app').inert=true;document.body.style.overflow='hidden';
  sheet.scrollTop=0;$('.round').focus({preventScroll:true});
}
function closeSheet(){
  if(overlay.hidden)return;
  afterSetup=null;overlay.hidden=true;sheet.innerHTML='';
  $('#app').inert=false;document.body.style.overflow='';
  if(returnFocus?.isConnected)returnFocus.focus({preventScroll:true});
}
window.goBack=()=>{
  if(!overlay.hidden){closeSheet();return true;}
  if(page){go(0);return true;}
  return false;
};
function home(){
  main.innerHTML=`<div class="home">
    <div class="tabs">
      <button data-do="want" aria-pressed="${!bought}" class="${bought?'':'on'}">Хочу купить</button>
      <button data-do="bought" aria-pressed="${bought}" class="${bought?'on':''}">Уже купил</button>
    </div>
    <label class="amount" for="price"><span>${bought?'Сколько потратил?':'Сколько стоит покупка?'}</span>
      <div class="price"><span id="width" aria-hidden="true"></span><input id="price" type="text" inputmode="numeric" autocomplete="off" placeholder="0" maxlength="13" value="${safe(group(price))}"><i>₽</i>${icon('edit')}</div>
    </label>
    <button class="rate" data-do="settings">${state.configured?'Мой час · '+rub(state.income/state.hours):'Пример · 1 250 ₽/ч · Изменить'} ${icon('edit')}</button>
    <div class="answer" aria-live="polite"></div>
    ${bought?btn('saveBuy','Записать расход'):`<div class="actions">${btn('skip','Передумал','secondary')}${btn('ready','Да, готов')}</div>`}
  </div>`;
  const input=$('#price');
  input.onfocus=()=>input.select();
  input.oninput=()=>{
    const raw=input.value.replace(/\s/g,'');
    price=raw;
    $('#message').hidden=true;
    if(/^\d*$/.test(raw)){
      const before=input.value.slice(0,input.selectionStart).replace(/\s/g,'').length;
      input.value=group(raw);
      let cursor=0,digits=0;
      while(cursor<input.value.length&&digits<before)if(input.value[cursor++]!==' ')digits++;
      input.setSelectionRange(cursor,cursor);
    }
    calculate();
  };
  calculate();
}
function calculate(){
  const input=$('#price'),mirror=$('#width'),answer=$('.answer');
  mirror.textContent=input.value||'0';
  $('.price').classList.toggle('long',input.value.length>8);
  input.style.width=Math.ceil(mirror.getBoundingClientRect().width+6)+'px';
  const amount=M.amount(price);
  const invalid=!amount&&price!=='';
  answer.classList.toggle('error',invalid);
  if(!amount){
    answer.innerHTML=invalid?'<p>Введи от 1 до 999 999 999 ₽ целыми рублями.</p>':
      `<div class="centerline">${icon('clock')}<strong>Цена в часах</strong></div><p>Введи сумму, чтобы увидеть время работы.</p>`;
  }else{
    answer.innerHTML=`<div class="centerline">${icon('clock')}<div class="time">${time(M.hours(amount,state))}</div></div>
      <p>${bought?'Столько времени ты работал на эту покупку.':'Готов отдать столько времени за эту покупку?'}</p>`;
  }
  main.querySelectorAll('.btn').forEach(b=>b.disabled=!amount);
}
function settings(next=null){
  afterSetup=next;
  show('Стоимость часа',`<p class="small">Укажи доход на руки и часы работы за месяц. Это нужно сделать один раз.</p>
    <label class="field">Доход в месяц, ₽<input id="income" inputmode="numeric" maxlength="13" value="${group(state.income)}"></label>
    <label class="field">Рабочих часов в месяц<input id="hours" inputmode="numeric" maxlength="3" value="${state.hours}"></label>
    <div class="note" id="rateNow" aria-live="polite"></div>
    <p class="small">${state.configured?'Новая ставка действует только для новых записей.':'Сейчас указаны данные для примера. Замени их своими.'} Всё хранится на этом устройстве.</p>
    ${btn('saveRate',next?'Сохранить и пересчитать':'Сохранить')}`);
  for(const s of ['#income','#hours']){
    const el=$(s);el.oninput=ratePreview;el.onfocus=()=>el.select();
  }
  ratePreview();
}
function ratePreview(){
  const income=M.amount($('#income').value),hours=M.amount($('#hours').value,744);
  const el=$('#rateNow');
  el.classList.toggle('error',!income||!hours);
  if(!income||!hours){
    el.textContent=!income?'Укажи доход от 1 до 999 999 999 ₽ целыми рублями.':'Введи от 1 до 744 часов.';
    return null;
  }
  el.textContent='Час работы стоит '+rub(income/hours);
  return {income,hours,configured:true};
}
function saveRate(){
  const values=ratePreview();
  if(values&&save({...state,...values})){
    const pending=afterSetup;
    closeSheet();draw();
    if(pending)message('Теперь расчёт по твоей ставке');
  }
}
function postcard(pose){
  return `<div class="postcard ${pose}" style="background-image:url('${art(pose==='sad'?'night':'forest')}')">${pic(pose)}</div>`;
}
function decide(choice){
  const value=M.amount(price);
  if(!value)return;
  if(!state.configured){settings(true);return;}
  if(choice==='ready'){
    bought=true;home();
    message('Когда купишь, запиши расход.');
    return;
  }
  const i=M.record(value,state,choice,Date.now());
  if(!save({...state,items:[i,...state.items]}))return;
  price='';home();levelPanel();
  const buy=choice===0;
  const {level,step}=M.progress(state.items);
  const earned=step===0?'Открыт уровень '+level:'Уровень '+level+' · '+step+' из 4';
  show(buy?'Расход записан':'Ты решил не покупать',
    postcard(buy?'sad':step===0?'crown':'cheer')+
    '<div class="reward">'+icon('star')+earned+'</div>'+
    `<div class="center"><h3>${rub(i.price)} · ${time(i.hours)}</h3>
      <p>${buy?'Эх, кошелёк стал легче. Надеюсь, вещь порадует тебя!':'Монеты остались у тебя. Хорошо, что дал себе время подумать!'}</p>
      ${btn('close','Готово')}<button class="link" data-do="undo" data-id="${i.id}">Отменить запись</button></div>`);
}
