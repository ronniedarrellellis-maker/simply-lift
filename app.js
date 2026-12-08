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

// Phase 4A: verify the SDK and Firebase Authentication endpoint.
const testButton=document.getElementById('firebase-test');
const firebaseStatus=document.getElementById('firebase-status');
testButton.addEventListener('click',async()=>{
  testButton.disabled=true;
  firebaseStatus.textContent='Connecting to Firebase…';
  try {
    const {initializeApp,getApps}=await import('https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js');
    const config={apiKey:'AIzaSyC4-S_6Zal_VR-xMhEZ-32L7GYZnF3Odds',authDomain:'simply-lift.firebaseapp.com',projectId:'simply-lift',storageBucket:'simply-lift.firebasestorage.app',messagingSenderId:'799114244179',appId:'1:799114244179:web:4090e7ae7d193a65d916a6'};
    const app=getApps().find(a=>a.name==='simply-lift')||initializeApp(config,'simply-lift');
    const response=await fetch('https://identitytoolkit.googleapis.com/v1/projects?key='+encodeURIComponent(app.options.apiKey),{cache:'no-store',signal:AbortSignal.timeout(15000)});
    if(!response.ok)throw new Error('Firebase endpoint returned HTTP '+response.status);
    const data=await response.json();
    if(!Array.isArray(data.authorizedDomains)||!data.authorizedDomains.includes(location.hostname))throw new Error('Website domain not confirmed in Firebase');
    firebaseStatus.textContent='Firebase connection verified — simply-lift';
  }catch(error){firebaseStatus.textContent='Connection test unsuccessful: '+(error.message||'Please reconnect and retry.');}
  finally{testButton.disabled=false;}
});
