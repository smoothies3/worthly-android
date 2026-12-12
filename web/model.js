// Pure calculations. Store a snapshot of the time at purchase, not the current wage.
const Worthly=(()=>{
  const fresh=()=>({income:200000,hours:160,configured:false,items:[]});

  function amount(raw,max=999999999) {
    const s=String(raw).replace(/\s/g,'');
    if(!/^[0-9]{1,9}$/.test(s))return null;
    const value=Number(s);
    return value>=1 && value<=max ? value : null;
  }

  const hours=(price,rate)=>price*rate.hours/rate.income;
  const rub=n=>(n>0&&n<0.01?'< 0,01':n.toLocaleString('ru-RU',{maximumFractionDigits:2}))+' ₽';

  function plural(n,one,few,many){
    if(n%100>=11 && n%100<=14)return many;
    return n%10===1?one:n%10>=2&&n%10<=4?few:many;
  }
  function time(value) {
    const mins=Math.round(value*60);
    if(!mins)return value>0?'Меньше минуты':'0 минут';
    const h=Math.floor(mins/60),m=mins%60;
    if(!h)return m+' '+plural(m,'минута','минуты','минут');
    const t=h.toLocaleString('ru-RU');
    return m?t+' ч '+m+' мин':t+' '+plural(h,'час','часа','часов');
  }

  function record(price,rate,choice,now){
    return {id:now,price,hours:hours(price,rate),choice,done:now};
  }
  function progress(list){
    const count=list.filter(i=>i.done).length;
    return {level:1+Math.floor(count/4),step:count%4};
  }
  function stats(list){
    const buys=list.filter(i=>i.done && i.choice===0);
    return {bought:buys.length,skipped:list.filter(i=>i.done&&i.choice===-1).length,
      price:buys.reduce((sum,i)=>sum+i.price,0),hours:buys.reduce((sum,i)=>sum+i.hours,0)};
  }
  function week(items,now){
    const d=new Date(now);
    return Array.from({length:7},(_,i)=>{
      const start=new Date(d.getFullYear(),d.getMonth(),d.getDate()-6+i);
      const end=new Date(d.getFullYear(),d.getMonth(),d.getDate()-5+i);
      return {...stats(items.filter(it=>it.done>=start.getTime()&&it.done<end.getTime())),
        label:['Вс','Пн','Вт','Ср','Чт','Пт','Сб'][start.getDay()]};
    });
  }
  // Accept entries from the first test APK, keeping the selected amount.
  function restore(json) {
    const data=JSON.parse(json);
    if(!amount(data.income)||!amount(data.hours,744)||!Array.isArray(data.items))throw Error('journal');
    data.items=data.items.map(i=>{
      if(!i.options)return i;
      const o=i.options[i.choice]||i.options[0];
      return {...i,options:undefined,price:o.price,hours:o.hours,name:o.name,
        choice:i.done?(i.choice>=0?0:-1):undefined};
    });
    return data;
  }
  return {fresh,amount,hours,rub,time,record,stats,week,restore,progress};
})();
if(typeof module!=='undefined')module.exports=Worthly;
