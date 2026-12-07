'use strict';
const names=['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
const today=()=> (new Date().getDay()+6)%7;
let selected=today();
const days=document.getElementById('days');
function selectDay(i){selected=i;document.getElementById('day-name').textContent=names[i];Array.from(days.children).forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));}
names.forEach((name,i)=>{const b=document.createElement('button');b.type='button';b.textContent=name.slice(0,3);b.setAttribute('aria-label',name);b.addEventListener('click',()=>selectDay(i));days.append(b);});
selectDay(selected);
const tabs=document.querySelectorAll('nav button');
tabs.forEach(b=>b.addEventListener('click',()=>{tabs.forEach(t=>{const active=t===b;document.getElementById(t.dataset.page).hidden=!active;if(active)t.setAttribute('aria-current','page');else t.removeAttribute('aria-current');});window.scrollTo(0,0);}));
const status=document.getElementById('cache-status');
if('serviceWorker' in navigator){navigator.serviceWorker.register('./sw.js').then(()=>navigator.serviceWorker.ready).then(()=>{status.textContent='Application cache ready';}).catch(()=>{status.textContent='Application cache unavailable';});}else{status.textContent='Application cache unsupported';}
