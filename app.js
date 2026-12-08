'use strict';
const names=['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
const today=()=> (new Date().getDay()+6)%7;
let selected=today();
const days=document.getElementById('days');
function selectDay(i){selected=i;document.getElementById('day-name').textContent=names[i];Array.from(days.children).forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));}
names.forEach((name,i)=>{const b=document.createElement('button');b.type='button';b.textContent=name.slice(0,3);b.setAttribute('aria-label',name);b.addEventListener('click',()=>selectDay(i));days.append(b);});
selectDay(selected);
let authorized=false;
const tabs=document.querySelectorAll('nav button');
tabs.forEach(b=>b.addEventListener('click',()=>{if(!authorized)return;tabs.forEach(t=>{const active=t===b;document.getElementById(t.dataset.page).hidden=!active;if(active)t.setAttribute('aria-current','page');else t.removeAttribute('aria-current');});window.scrollTo(0,0);}));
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

// Phase 4B: authentication gate. Persistence is verified in Phase 4C.
const login=document.getElementById('login');
const form=document.getElementById('login-form');
const password=document.getElementById('password');
const toggle=document.getElementById('toggle-password');
const signIn=document.getElementById('sign-in');
const loginStatus=document.getElementById('login-status');
const retry=document.getElementById('retry-auth');
const forgot=document.getElementById('forgot-password');
const email=document.getElementById('email');
let auth, authSDK, initializing=false;
const ownerUID='aNLX5fFYKTQCj6aG0Qmc1BqDmCF3';
function lockApp(){authorized=false;resetTestPanel();document.getElementById("account-email").textContent="";tabs.forEach(t=>document.getElementById(t.dataset.page).hidden=true);document.querySelector('nav').hidden=true;login.hidden=false;}
function unlockApp(){authorized=true;document.getElementById("account-email").textContent=auth.currentUser?.email||"";login.hidden=true;document.querySelector('nav').hidden=false;document.querySelector('[data-page="workout"]').click();selectDay(today());}
toggle.addEventListener('click',()=>{const show=password.type==='password';password.type=show?'text':'password';toggle.textContent=show?'Hide':'Show';toggle.setAttribute('aria-pressed',String(show));});
async function initAuth(){
 if(initializing)return;initializing=true;retry.hidden=true;signIn.disabled=true;forgot.disabled=true;loginStatus.textContent='Connecting to Firebase…';
 try{
  const {initializeApp,getApps}=await import('https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js');
  authSDK=await import('https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js');
  const config={apiKey:'AIzaSyC4-S_6Zal_VR-xMhEZ-32L7GYZnF3Odds',authDomain:'simply-lift.firebaseapp.com',projectId:'simply-lift',storageBucket:'simply-lift.firebasestorage.app',messagingSenderId:'799114244179',appId:'1:799114244179:web:4090e7ae7d193a65d916a6'};
  const app=getApps().find(a=>a.name==='simply-lift')||initializeApp(config,'simply-lift');
  auth=authSDK.getAuth(app);
  await auth.authStateReady();
  authSDK.onAuthStateChanged(auth,async user=>{
   if(user&&user.uid===ownerUID){password.value='';unlockApp();}
   else {lockApp();if(user){loginStatus.textContent='This account is not authorized.';try{await authSDK.signOut(auth);}catch{loginStatus.textContent='Account not authorized. Reconnect and retry.';}}}
  });
  if(auth.currentUser?.uid===ownerUID)unlockApp();
  loginStatus.textContent='';signIn.disabled=false;forgot.disabled=false;
 }catch{lockApp();loginStatus.textContent='Unable to initialize sign-in. Connect to the internet and retry.';retry.hidden=false;}
 finally{initializing=false;}
}
retry.addEventListener('click',initAuth);
form.addEventListener('submit',async e=>{
 e.preventDefault();if(!auth||signIn.disabled)return;if(!navigator.onLine){loginStatus.textContent='Internet connection required. Please reconnect and retry.';return;}signIn.disabled=true;forgot.disabled=true;loginStatus.textContent='Signing in…';
 try{const result=await authSDK.signInWithEmailAndPassword(auth,document.getElementById('email').value.trim(),password.value);password.value='';if(result.user.uid!==ownerUID){lockApp();await authSDK.signOut(auth);loginStatus.textContent='This account is not authorized.';}else{loginStatus.textContent='';unlockApp();}}
 catch(error){lockApp();loginStatus.textContent=error.code==='auth/network-request-failed'?'Internet connection required. Please reconnect and retry.':error.code==='auth/too-many-requests'?'Too many attempts. Please try again later.':'Unable to sign in. Check your email and password and try again.';}
 finally{signIn.disabled=false;forgot.disabled=false;}
});
const signOutButton=document.getElementById('sign-out');
const accountStatus=document.getElementById('account-status');
signOutButton.addEventListener('click',async()=>{
 if(!authorized||!auth||signOutButton.disabled)return;
 if(!window.confirm('Sign out of Simply Lift? You will need to enter your email and password again. Your saved workout data will not be deleted.'))return;
 signOutButton.disabled=true;accountStatus.textContent='Signing out…';
 try{
  await authSDK.signOut(auth);
  lockApp();form.reset();password.type='password';toggle.textContent='Show';toggle.setAttribute('aria-pressed','false');
  loginStatus.textContent='You have signed out.';accountStatus.textContent='';window.scrollTo(0,0);
 }catch{accountStatus.textContent='Unable to sign out. Please try again.';}
 finally{signOutButton.disabled=false;}
});
// Phase 4E: Firebase-hosted password recovery; never disclose account existence.
forgot.addEventListener('click',async()=>{
 if(!auth||forgot.disabled||signIn.disabled)return;
 if(!email.value.trim()||!email.checkValidity()){loginStatus.textContent='Enter a valid email address to reset your password.';email.focus();return;}
 if(!navigator.onLine){loginStatus.textContent='Internet connection required. Please reconnect and retry.';return;}
 const address=email.value.trim();
 if(!window.confirm('Send a password reset email to '+address+'?'))return;
 forgot.disabled=true;signIn.disabled=true;loginStatus.textContent='Requesting password reset…';
 const generic='If an account exists for that email address, a password reset email will be sent. Check your inbox and spam folder.';
 try{await authSDK.sendPasswordResetEmail(auth,address);loginStatus.textContent=generic;}
 catch(error){loginStatus.textContent=error.code==='auth/user-not-found'?generic:error.code==='auth/network-request-failed'?'Internet connection required. Please reconnect and retry.':error.code==='auth/too-many-requests'?'Too many requests. Please try again later.':'Unable to request a password reset. Please try again later.';}
 finally{forgot.disabled=false;signIn.disabled=false;}
});
// Wait for the current worker to control this page before loading SDK modules.
async function startAuthentication(){
 if('serviceWorker' in navigator){
  try{
   await navigator.serviceWorker.register('./sw.js');
   await navigator.serviceWorker.ready;
   if(!navigator.serviceWorker.controller)await new Promise(resolve=>{const done=()=>{navigator.serviceWorker.removeEventListener('controllerchange',done);resolve();};navigator.serviceWorker.addEventListener('controllerchange',done);if(navigator.serviceWorker.controller)done();});
  }catch{/* Online authentication can still work without a worker. */}
 }
 await initAuth();
}

// Phase 4G: isolated, server-confirmed CRUD test; no production records.
const testFields=['test-name','test-weight','test-increment'].map(id=>document.getElementById(id));
const dbButtons=Array.from(document.querySelectorAll('[data-test]'));
const dbStatus=document.getElementById('firestore-status');
function resetTestPanel(){testFields.forEach((f,i)=>f.value=['Test Bench Press','100','5'][i]);dbStatus.textContent='Ready for testing';}
let dbBusy=false;
async function runDatabaseTest(operation){
 if(dbBusy||!authorized||auth?.currentUser?.uid!==ownerUID)return;
 const uid=auth.currentUser.uid;
 let values;
 if(operation==='create'||operation==='update'){
  values={name:testFields[0].value.trim(),weight:testFields[1].valueAsNumber,increment:testFields[2].valueAsNumber};
  if(!values.name||!Number.isFinite(values.weight)||!Number.isFinite(values.increment)||values.weight<0||values.increment<0){dbStatus.textContent='Enter a name and valid nonnegative numbers.';return;}
 }
 if(operation==='delete'&&!window.confirm('Delete the temporary Firestore test record?'))return;
 if(!navigator.onLine){dbStatus.textContent='Internet connection required for this server test.';return;}
 dbBusy=true;dbButtons.forEach(b=>b.disabled=true);signOutButton.disabled=true;dbStatus.textContent='Contacting Firestore…';
 try{
  const sdk=await import('https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js');
  if(!authorized||auth.currentUser?.uid!==uid)throw new Error('Session changed.');
  const db=sdk.getFirestore(auth.app);
  const ref=sdk.doc(db,'users',uid,'diagnostics','phase4g');
  if(operation==='create'||operation==='update'||operation==='delete'){
   await sdk.runTransaction(db,async tx=>{
    const snap=await tx.get(ref);
    if(operation==='create'){if(snap.exists())throw new Error('Record already exists. Use Update or Read.');tx.set(ref,{...values,updatedAt:sdk.serverTimestamp()});}
    else {if(!snap.exists())throw new Error('No test record found.');if(operation==='update')tx.update(ref,{...values,updatedAt:sdk.serverTimestamp()});else tx.delete(ref);}
   });
  }
  const snap=await sdk.getDocFromServer(ref);
  if(!authorized||auth.currentUser?.uid!==uid)return;
  if(!snap.exists()){dbStatus.textContent=operation==='delete'?'Delete verified — record no longer exists.':'No test record found on server.';return;}
  const data=snap.data();testFields[0].value=data.name;testFields[1].value=data.weight;testFields[2].value=data.increment;
  dbStatus.textContent=({create:'Create',read:'Read',update:'Update',delete:'Delete'}[operation])+' '+(operation==='delete'?'not verified — record exists.':'verified — server record: '+data.name+' | '+data.weight+' lbs. | increment '+data.increment+' lbs.');
 }catch(error){if(authorized)dbStatus.textContent='Operation not verified: '+(error.message||'Reconnect and read the record before retrying.');}
 finally{dbBusy=false;dbButtons.forEach(b=>b.disabled=false);signOutButton.disabled=false;}
}
dbButtons.forEach(b=>b.addEventListener('click',()=>runDatabaseTest(b.dataset.test)));

// Phase 4H: show connection state without treating it as proof of authentication.
const connectionStatus=document.getElementById('connection-status');
function showConnection(){connectionStatus.textContent=navigator.onLine?'Network available':'Offline — server operations require internet';}
window.addEventListener('online',showConnection);window.addEventListener('offline',showConnection);showConnection();
startAuthentication();
