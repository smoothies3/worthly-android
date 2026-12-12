const test = require('node:test');
const assert = require('node:assert/strict');
const m = require('../web/model.js');
const rate=m.fresh();
const today=new Date(2026,11,12,10).getTime();

test('25 000 рублей при 200 000 за 160 часов',()=>{
  assert.equal(m.hours(25000,rate),20);
  assert.equal(m.time(20),'20 часов');
});
test('Ноль, минус, дробь, пустая строка и лишние часы отклоняются',()=>{
  for(const n of [0,-1,'',1.1,'1e4','текст',1000000000])assert.equal(m.amount(n),null);
  assert.equal(m.amount(745,744),null);
  assert.equal(m.amount('25 000'),25000);
});
test('Минуты округляются, окончания согласуются',()=>{
  assert.equal(m.time(m.hours(350,rate)),'17 минут');
  assert.equal(m.time(1.5),'1 ч 30 мин');
  assert.equal(m.time(0.0001),'Меньше минуты');
  assert.equal(m.time(21),'21 час');
  assert.equal(m.time(12),'12 часов');
});
test('Прежняя запись не меняется вместе с доходом',()=>{
  const data=m.fresh();
  data.items.push(m.record(25000,data,0,today));
  data.income=80000;
  assert.equal(m.restore(JSON.stringify(data)).items[0].hours,20);
  assert.equal(m.hours(25000,data),50);
});
test('Отказ не попадает в траты',()=>{
  const list=[m.record(1250,rate,0,today),m.record(25000,rate,-1,today+1)];
  assert.deepEqual(m.stats(list),{bought:1,skipped:1,price:1250,hours:1});
});
test('Новый уровень каждые четыре решения, отмена учитывается',()=>{
  const list=Array.from({length:8},(_,n)=>m.record(100,rate,n%2?-1:0,today+n));
  assert.deepEqual(m.progress(list),{level:3,step:0});
  assert.deepEqual(m.progress(list.slice(0,4)),{level:2,step:0});
  assert.deepEqual(m.progress(list.slice(0,3)),{level:1,step:3});
});
test('График охватывает сегодня и шесть предыдущих дней',()=>{
  const start=new Date(2026,11,6).getTime();
  const day=m.week([start-1,start,today].map(t=>m.record(1250,rate,0,t)),today);
  assert.deepEqual(day.map(i=>i.hours),[1,0,0,0,0,0,1]);
});
test('Из старого сравнения учитывается только купленный вариант',()=>{
  const data=m.fresh();
  data.items=[{options:[{price:25000,hours:20},{price:15000,hours:12}],choice:1,done:today}];
  const saved=m.restore(JSON.stringify(data));
  assert.equal(m.stats(saved.items).price,15000);
});
