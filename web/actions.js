function historyPage(){
  const list=state.items.filter(i=>i.done).sort((a,b)=>b.done-a.done);
  main.innerHTML='<h2>История</h2>'+(list.length?list.map(i=>{
    const buy=i.choice===0;
    const date=new Date(i.done).toLocaleString('ru-RU',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});
    return `<button class="entry" data-do="detail" data-id="${i.id}">
      <span class="sign ${buy?'buy':''}">${icon(buy?'bag':'leaf')}</span>
      <span class="spread wrap"><b>${safe(i.name||(buy?'Покупка':'Передумал'))}</b><small>${date}</small></span>
      <span class="right wrap"><b>${buy?'− ':''}${rub(i.price)}</b><small>${buy?time(i.hours):'Без трат'}</small></span>${icon('arrow')}</button>`;
  }).join(''):`<div class="blank">${pic('think')}<h3>Здесь появятся твои решения</h3><p class="small">В расходах учитываются только покупки.</p>${btn('home','К расчёту')}</div>`);
}
function details(id){
  selected=state.items.find(i=>i.id===id);
  if(!selected)return;
  const buy=selected.choice===0;
  show(buy?'Покупка':'Отказ от покупки',`<p>${new Date(selected.done).toLocaleString('ru-RU')}</p>
    <div class="note"><h3>${rub(selected.price)} · ${time(selected.hours)}</h3>
      ${buy?'Записано в расходы':'В расходы не входит'}</div>
    ${buy?`<label class="field">Название по желанию<input id="name" maxlength="40" placeholder="Например, наушники" value="${safe(selected.name||'')}"></label>${btn('name','Сохранить')}`:''}
    <div class="center"><button class="link" data-do="confirm">Удалить запись</button></div>`);
}
function remove(id,undo=false){
  const item=state.items.find(i=>i.id===id);
  if(!item||!save({...state,items:state.items.filter(i=>i.id!==id)}))return;
  if(undo)price=String(item.price);
  closeSheet();draw();message(undo?'Запись отменена':'Запись удалена');
}
function statsPage(){
  const total=M.stats(state.items);
  const {level,step}=M.progress(state.items);
  const days=M.week(state.items,Date.now());
  const top=Math.max(...days.map(d=>d.hours),0.001);
  main.innerHTML=`<h2>Прогресс</h2>
   <div class="card rank">
    <div class="row"><strong class="centerline">${icon('star')} Уровень ${level}</strong><b>${step} из 4</b></div>
    ${meter(step)}
    <small>Новый уровень за каждые 4 решения. Покупка и отказ считаются одинаково.</small>
   </div>
   <div class="card"><span class="small">Всего потрачено</span><div class="metric wrap">${rub(total.price)}</div>
   <div class="centerline" style="justify-content:start">${icon('clock')}<strong>${time(total.hours)} работы</strong></div></div>
   <div class="card"><h3>Покупки за 7 дней</h3>
   <p class="small">Цена покупок в часах работы</p>
   <div class="bars">${days.map(d=>`<div class="bar ${d.hours?'':'empty'}" aria-label="${d.label} · ${time(d.hours)}">
     <b>${d.hours&&d.hours<0.1?'&lt;0,1':d.hours>999?'999+':Number(d.hours.toFixed(1)).toLocaleString('ru-RU')}</b>
     <i style="height:${84*d.hours/top}px"></i>${d.label}</div>`).join('')}</div></div>
   <div class="row"><small>Покупок · ${total.bought}</small><small>Отказов · ${total.skipped}</small></div>`;
}
const actions={
  go:id=>go(Number(id)),home:()=>go(0),close:closeSheet,settings:()=>settings(),saveRate,
  want:()=>{bought=false;home()},bought:()=>{bought=true;home()},
  saveBuy:()=>decide(0),skip:()=>decide(-1),ready:()=>decide('ready'),
  detail:id=>details(Number(id)),
  name:()=>{
    const name=$('#name').value.trim();
    if(save({...state,items:state.items.map(i=>i.id===selected.id?{...i,name}:i)})){closeSheet();draw()}
  },
  confirm:()=>show('Удалить запись?',`<p>Статистика обновится. Отменить удаление нельзя.</p><div class="actions">${btn('close','Отмена','secondary')}${btn('delete','Удалить','warn')}</div>`),
  delete:()=>remove(selected.id),undo:id=>remove(Number(id),true),
  pet:()=>{$('#pet').innerHTML=pic('love');setTimeout(()=>$('#pet').innerHTML=pic('fox'),1500)}
};
document.addEventListener('click',e=>{
  if(e.target===overlay){closeSheet();return}
  const b=e.target.closest('button[data-do]');
  if(b&&!b.disabled)actions[b.dataset.do]?.(b.dataset.id);
});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape')window.goBack();
  if(e.key==='Enter'&&e.target.tagName==='INPUT')e.target.blur();
});
setInterval(()=>{
  if(!document.hidden&&overlay.hidden&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
    const fox=$('#pet img');
    if(fox&&fox.src.endsWith(art('fox'))){fox.src=art('blink');setTimeout(()=>fox.src=art('fox'),190);}
  }
},4700);
draw();
document.fonts.ready.then(()=>{if(!page)calculate()});
window.addEventListener('resize',()=>{if(!page)calculate()});
if(storageError)message('Хранилище недоступно. Записи защищены от перезаписи.');
