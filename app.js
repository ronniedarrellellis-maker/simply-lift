'use strict';
const names=['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
const today=()=> (new Date().getDay()+6)%7;
let selected=today(),followToday=true,lastLocalDate=localDateKey();
function localDateKey(){const d=new Date();return `${d.getFullYear()}-${d.getMonth()+1}-${d.getDate()}`;}
const days=document.getElementById('days');
function selectDay(i){selected=i;const current=today();document.getElementById('day-name').textContent=names[i]+(i===current?' · Today':'');Array.from(days.children).forEach((b,j)=>{b.setAttribute('aria-pressed',String(i===j));b.textContent=names[j].slice(0,3);b.setAttribute('aria-label',names[j]+(j===current?', today':''));if(j===current)b.setAttribute('aria-current','date');else b.removeAttribute('aria-current');});}
function syncLocalDay(){const key=localDateKey(),changed=key!==lastLocalDate;lastLocalDate=key;const previous=selected;selectDay(followToday?today():selected);return changed||previous!==selected;}
names.forEach((name,i)=>{const b=document.createElement('button');b.type='button';b.textContent=name.slice(0,3);b.setAttribute('aria-label',name);b.addEventListener('click',()=>{if(authorized){followToday=i===today();selectDay(i);loadWorkout();}});days.append(b);});
selectDay(selected);
let authorized=false;
const tabs=document.querySelectorAll('nav button');
tabs.forEach(b=>b.addEventListener('click',()=>{if(!authorized)return;tabs.forEach(t=>{const active=t===b;document.getElementById(t.dataset.page).hidden=!active;if(active)t.setAttribute('aria-current','page');else t.removeAttribute('aria-current');});window.scrollTo(0,0);if(b.dataset.page==='workout'){syncLocalDay();loadWorkout();}else clearWorkout();if(b.dataset.page==='setup'){loadSchemes();loadExercises();}if(b.dataset.page==='routines'){loadRoutines();loadSchedule();}}));
const status=document.getElementById('cache-status');
if('serviceWorker' in navigator){navigator.serviceWorker.register('./sw.js').then(()=>navigator.serviceWorker.ready).then(()=>{status.textContent='Application cache ready';}).catch(()=>{status.textContent='Application cache unavailable';});}else{status.textContent='Application cache unsupported';}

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
function lockApp(){authorized=false;progressionSession++;document.getElementById("progression-status").textContent="";clearWorkout();resetSchedule();clearScheduleView();resetRoutineForm();clearRoutineList();resetSchemeForm();resetExerciseForm();clearSchemeList();clearExerciseList();document.getElementById("account-email").textContent="";tabs.forEach(t=>document.getElementById(t.dataset.page).hidden=true);document.querySelector('nav').hidden=true;login.hidden=false;}
function unlockApp(){authorized=true;document.getElementById("account-email").textContent=auth.currentUser?.email||"";login.hidden=true;document.querySelector('nav').hidden=false;followToday=true;syncLocalDay();document.querySelector('[data-page="workout"]').click();}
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
 if(!authorized||!auth||scheduleBusy||signOutButton.disabled)return;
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

// Phase 4H: show connection state without treating it as proof of authentication.
const connectionStatus=document.getElementById('connection-status');
function showConnection(){connectionStatus.textContent=navigator.onLine?'Network available':'Offline — server operations require internet';}
window.addEventListener('online',showConnection);window.addEventListener('offline',showConnection);showConnection();
// Phase 5B: online-only scheme creation. A separate name reservation makes
// duplicate prevention atomic across devices, while scheme IDs remain stable.
const schemeForm=document.getElementById('scheme-form');
const schemeName=document.getElementById('scheme-name');
const schemeReps=document.getElementById('scheme-reps');
const schemeStatus=document.getElementById('scheme-status');
const addScheme=document.getElementById('add-scheme');
const saveScheme=document.getElementById('save-scheme');
const cancelScheme=document.getElementById('cancel-scheme');
let schemeBusy=false, schemeEpoch=0, editingScheme=null;
const schemeFormTitle=document.getElementById("scheme-form-title");
function resetSchemeForm(){schemeEpoch++;editingScheme=null;schemeFormTitle.textContent="Add Scheme";saveScheme.textContent="Save Scheme";schemeForm.reset();schemeForm.hidden=true;schemeStatus.textContent='';}
addScheme.addEventListener('click',()=>{if(!authorized||schemeBusy||exerciseBusy||routineBusy||scheduleBusy)return;if(!navigator.onLine){schemeStatus.textContent='Internet connection required to manage schemes.';return;}resetSchemeForm();schemeForm.hidden=false;schemeName.focus();});
cancelScheme.addEventListener('click',()=>{if(!schemeBusy&&!exerciseBusy&&!routineBusy&&!scheduleBusy)resetSchemeForm();});
schemeForm.addEventListener('submit',async e=>{
 e.preventDefault();if(!authorized||auth?.currentUser?.uid!==ownerUID||schemeBusy||exerciseBusy||routineBusy||scheduleBusy)return;
 const name=schemeName.value.trim(), setsReps=schemeReps.value.trim();
 if(!name||!setsReps){schemeStatus.textContent='Both fields are required.';return;}
 if(name.length>50||setsReps.length>100){schemeStatus.textContent='Name must be at most 50 characters and sets and reps at most 100.';return;}
 if(!navigator.onLine){schemeStatus.textContent='Internet connection required to save schemes.';return;}
 const nameNormalized=name.normalize('NFC').toLowerCase();
 const epoch=schemeEpoch, editing=editingScheme;
 schemeBusy=true;saveScheme.disabled=cancelScheme.disabled=addScheme.disabled=signOutButton.disabled=schemeName.disabled=schemeReps.disabled=true;
 schemeStatus.textContent=editing?'Saving changes…':'Saving scheme…';
 try{
  const sdk=await import('https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js');
  if(!authorized||auth.currentUser?.uid!==ownerUID||epoch!==schemeEpoch)return;
  const db=sdk.getFirestore(auth.app);
  const base=['users',ownerUID];
  const record=editing?sdk.doc(db,...base,'schemes',editing.id):sdk.doc(sdk.collection(db,...base,'schemes'));
  const reservation=sdk.doc(db,...base,'schemeNames','n_'+encodeURIComponent(nameNormalized));
  await sdk.runTransaction(db,async tx=>{
   if(!authorized||auth.currentUser?.uid!==ownerUID||epoch!==schemeEpoch)throw new Error('session-changed');
   if(editing){
    const current=await tx.get(record);
    if(!current.exists())throw new Error('scheme-missing');
    const old=current.data();
    if(old.name!==editing.name||old.setsReps!==editing.setsReps||old.nameNormalized!==editing.nameNormalized||!old.updatedAt?.isEqual(editing.updatedAt))throw new Error('scheme-changed');
    const oldReservation=sdk.doc(db,...base,'schemeNames','n_'+encodeURIComponent(old.nameNormalized));
    const oldIndex=await tx.get(oldReservation);
    if(!oldIndex.exists()||oldIndex.data().schemeId!==record.id)throw new Error('index-invalid');
    if(old.nameNormalized!==nameNormalized){
     if((await tx.get(reservation)).exists())throw new Error('duplicate-scheme');
     tx.delete(oldReservation);tx.set(reservation,{schemeId:record.id});
    }
    tx.update(record,{name,nameNormalized,setsReps,updatedAt:sdk.serverTimestamp()});
   }else{
    if((await tx.get(reservation)).exists())throw new Error('duplicate-scheme');
    tx.set(record,{name,nameNormalized,setsReps,createdAt:sdk.serverTimestamp(),updatedAt:sdk.serverTimestamp()});
    tx.set(reservation,{schemeId:record.id});
   }
  });
  if(epoch===schemeEpoch){resetSchemeForm();schemeStatus.textContent=(editing?'Scheme updated successfully: ':'Scheme saved successfully: ')+name;await loadSchemes();}
 }catch(error){if(epoch===schemeEpoch)schemeStatus.textContent=error.message==='duplicate-scheme'?'A scheme with this name already exists.':['scheme-changed','scheme-missing'].includes(error.message)?'This scheme changed on another device. Cancel, refresh and edit again.':error.message==='routine-in-use'?'Cannot delete: this item is used in a routine.':error.message==='index-invalid'?'Name reservation is inconsistent. No changes saved.':error.code==='permission-denied'?'Permission denied. Check your account.':'Unable to confirm save. Reconnect and retry; duplicate names are protected.';}
 finally{schemeBusy=false;saveScheme.disabled=cancelScheme.disabled=addScheme.disabled=signOutButton.disabled=schemeName.disabled=schemeReps.disabled=false;}
});
// Phase 5C: server-only reads; never show stale data as current.
const schemeList=document.getElementById('scheme-list');
const schemeCount=document.getElementById('scheme-count');
const refreshSchemes=document.getElementById('refresh-schemes');
let listRequest=0;
function clearSchemeList(message='Open Setup to load schemes.'){
 listRequest++;schemeList.replaceChildren();schemeCount.textContent=message;refreshSchemes.disabled=false;
}
// Phase 7G: display dependency names from server snapshots, never from cached labels.
function dependencyLabel(record,routines){
 const ids=record.routineIds===undefined?[]:record.routineIds;
 if(!Array.isArray(ids)||ids.some(id=>typeof id!=='string')||new Set(ids).size!==ids.length)return 'Dependency information inconsistent. Refresh before managing this item.';
 const names=ids.map(id=>routines.get(id)||'Unknown routine ('+id+')').sort((a,b)=>a.localeCompare(b));
 return names.length?'Used in '+names.length+' routine'+(names.length===1?'':'s')+': '+names.join(', '):'Not used in any routine';
}
async function routineNameMap(sdk,db){
 const snapshot=await sdk.getDocsFromServer(sdk.collection(db,'users',ownerUID,'routines'));
 return new Map(snapshot.docs.map(d=>[d.id,d.data().name]));
}
function dependencyNotice(record,routines){const el=document.createElement('p');el.className='dependency-notice';el.textContent=dependencyLabel(record,routines);return el;}
async function blockedDependencyMessage(error,record){
 try{const sdk=await import('https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js');const names=await routineNameMap(sdk,sdk.getFirestore(auth.app));return 'Cannot delete '+record.name+'. '+dependencyLabel({routineIds:error.routineIds},names)+'. Remove its routine assignments first.';}
 catch{return 'Cannot delete '+record.name+': routine dependency protection is active. Refresh to view dependencies.';}
}
async function loadSchemes(){
 if(!authorized||auth?.currentUser?.uid!==ownerUID)return;
 clearSchemeList(navigator.onLine?'Loading schemes…':'Internet connection required to view saved schemes.');
 if(!navigator.onLine)return;
 const request=listRequest;
 refreshSchemes.disabled=true;
 const valid=()=>request===listRequest&&authorized&&auth?.currentUser?.uid===ownerUID;
 try{
  const sdk=await import('https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js');
  if(!valid())return;
  const snapshot=await sdk.getDocsFromServer(sdk.collection(sdk.getFirestore(auth.app),'users',ownerUID,'schemes'));
  const routineNames=await routineNameMap(sdk,sdk.getFirestore(auth.app));
  if(!valid())return;
  const records=snapshot.docs.map(d=>({id:d.id,...d.data()}));
  records.sort((a,b)=>a.name.localeCompare(b.name,undefined,{sensitivity:'base'})||a.id.localeCompare(b.id));
  const fragment=document.createDocumentFragment();
  for(const record of records){
   const item=document.createElement('li'), name=document.createElement('strong'), reps=document.createElement('span');
   name.textContent=record.name;reps.textContent=record.setsReps;
   const edit=document.createElement('button');edit.type='button';edit.className='edit-scheme';edit.textContent='Edit';edit.setAttribute('aria-label','Edit '+record.name);
   edit.addEventListener('click',()=>{if(!authorized||schemeBusy||exerciseBusy||routineBusy||scheduleBusy)return;if(!navigator.onLine){schemeStatus.textContent='Internet connection required to manage schemes.';return;}resetSchemeForm();editingScheme=record;schemeFormTitle.textContent='Edit Scheme';saveScheme.textContent='Save Changes';schemeName.value=record.name;schemeReps.value=record.setsReps;schemeForm.hidden=false;schemeForm.scrollIntoView({block:'nearest'});schemeName.focus();});
   const remove=document.createElement('button');remove.type='button';remove.className='delete-scheme';remove.textContent='Delete';remove.setAttribute('aria-label','Delete '+record.name);
   remove.addEventListener('click',()=>deleteScheme(record));
   const actions=document.createElement('div');actions.className='scheme-actions';actions.append(edit,remove);
   item.append(name,reps,dependencyNotice(record,routineNames),actions);fragment.append(item);
  }
  schemeList.replaceChildren(fragment);
  schemeCount.textContent=records.length?`${records.length} saved scheme${records.length===1?'':'s'}`:'No schemes yet. Select Add Scheme to create your first scheme.';
 }catch(error){if(valid())schemeCount.textContent=error.code==='permission-denied'?'Permission denied. Check your account.':'Unable to load schemes. Reconnect and select Refresh.';}
 finally{if(valid())refreshSchemes.disabled=false;}
}
// Phase 5E: delete the record and its reservation atomically.
async function deleteScheme(record){
 if(!authorized||auth?.currentUser?.uid!==ownerUID||schemeBusy||exerciseBusy||routineBusy||scheduleBusy)return;
 if(!navigator.onLine){schemeStatus.textContent='Internet connection required to delete schemes.';return;}
 if(!window.confirm('Delete '+record.name+'? This action cannot be undone.'))return;
 resetSchemeForm();const epoch=schemeEpoch;
 schemeBusy=true;addScheme.disabled=signOutButton.disabled=true;
 schemeStatus.textContent='Deleting scheme…';
 try{
  const sdk=await import('https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js');
  const valid=()=>authorized&&auth?.currentUser?.uid===ownerUID&&epoch===schemeEpoch;
  if(!valid())return;
  const db=sdk.getFirestore(auth.app), base=['users',ownerUID];
  const ref=sdk.doc(db,...base,'schemes',record.id);
  await sdk.runTransaction(db,async tx=>{
   if(!valid())throw new Error('session-changed');
   const current=await tx.get(ref);
   if(!current.exists())throw new Error('scheme-missing');
   const old=current.data();
   if(old.name!==record.name||old.nameNormalized!==record.nameNormalized||old.setsReps!==record.setsReps||!old.updatedAt?.isEqual(record.updatedAt))throw new Error('scheme-changed');
   const reservation=sdk.doc(db,...base,'schemeNames','n_'+encodeURIComponent(old.nameNormalized));
   const index=await tx.get(reservation);
   if(!index.exists()||index.data().schemeId!==ref.id)throw new Error('index-invalid');
   if(!valid())throw new Error('session-changed');
   if(old.routineIds!==undefined&&(!Array.isArray(old.routineIds)||old.routineIds.length)){const error=new Error("routine-in-use");error.routineIds=old.routineIds;throw error;}
   tx.delete(ref);tx.delete(reservation);
  });
  if(valid()){schemeStatus.textContent='Scheme deleted successfully: '+record.name;await loadSchemes();}
 }catch(error){if(error.message==='routine-in-use'){const message=await blockedDependencyMessage(error,record);if(epoch===schemeEpoch&&authorized&&navigator.onLine){await loadSchemes();if(epoch===schemeEpoch&&authorized&&navigator.onLine)schemeStatus.textContent=message;}}else if(epoch===schemeEpoch){schemeStatus.textContent=['scheme-changed','scheme-missing'].includes(error.message)?'This scheme changed or was deleted on another device. Refresh and try again.':error.message==='routine-in-use'?'Cannot delete: this item is used in a routine.':error.message==='index-invalid'?'Name reservation is inconsistent. No changes saved.':error.code==='permission-denied'?'Permission denied. Check your account.':'Unable to confirm deletion. Reconnect and refresh before retrying.';}}
 finally{schemeBusy=false;addScheme.disabled=signOutButton.disabled=false;}
}
refreshSchemes.addEventListener('click',loadSchemes);
window.addEventListener('offline',()=>clearSchemeList('Internet connection required to view saved schemes.'));
window.addEventListener('online',()=>{if(authorized&&!document.getElementById('setup').hidden)loadSchemes();});
// Phase 6B: create exercises and unique name reservations atomically.
const exerciseForm=document.getElementById('exercise-form');
const exerciseName=document.getElementById('exercise-name');
const exerciseWeight=document.getElementById('exercise-weight');
const exerciseIncrement=document.getElementById('exercise-increment');
const exerciseStatus=document.getElementById('exercise-status');
const addExercise=document.getElementById('add-exercise');
const cancelExercise=document.getElementById('cancel-exercise');
const saveExercise=document.getElementById('save-exercise');
let exerciseBusy=false,exerciseEpoch=0,editingExercise=null;
const exerciseFormTitle=document.getElementById("exercise-form-title");
function resetExerciseForm(){exerciseEpoch++;editingExercise=null;exerciseFormTitle.textContent="Add Exercise";saveExercise.textContent="Save Exercise";exerciseForm.reset();exerciseForm.hidden=true;exerciseStatus.textContent='';}
function parseWeight(raw){
 const value=raw.trim();
 if(!/^(?:[0-9]+(?:\.[0-9]{1,2})?|\.[0-9]{1,2})$/.test(value))return null;
 const [whole,fraction='']=value.split('.');
 const cents=BigInt(whole||'0')*100n+BigInt(fraction.padEnd(2,'0'));
 if(cents>BigInt(Number.MAX_SAFE_INTEGER))return null;
 const number=Number(cents)/100;
 if(!Number.isFinite(number)||BigInt(Math.round(number*100))!==cents)return null;
 return number;
}
addExercise.addEventListener('click',()=>{
 if(!authorized||exerciseBusy||schemeBusy||routineBusy||scheduleBusy)return;
 if(!navigator.onLine){exerciseStatus.textContent='Internet connection required to manage exercises.';return;}
 resetExerciseForm();exerciseForm.hidden=false;exerciseName.focus();
});
cancelExercise.addEventListener('click',()=>{if(!exerciseBusy&&!schemeBusy&&!routineBusy&&!scheduleBusy)resetExerciseForm();});
exerciseForm.addEventListener('submit',async e=>{
 e.preventDefault();if(!authorized||auth?.currentUser?.uid!==ownerUID||exerciseBusy||schemeBusy||routineBusy||scheduleBusy)return;
 const name=exerciseName.value.trim(),currentWeight=parseWeight(exerciseWeight.value),weeklyIncrement=parseWeight(exerciseIncrement.value);
 if(!name||name.length>50){exerciseStatus.textContent='Exercise name is required and must be at most 50 characters.';return;}
 if(currentWeight===null||weeklyIncrement===null){exerciseStatus.textContent='Enter both weights as nonnegative numbers with up to two decimal places.';return;}
 if(!navigator.onLine){exerciseStatus.textContent='Internet connection required to save exercises.';return;}
 const nameNormalized=name.normalize('NFC').toLowerCase(),epoch=exerciseEpoch,editing=editingExercise;
 const valid=()=>authorized&&auth?.currentUser?.uid===ownerUID&&epoch===exerciseEpoch;
 exerciseBusy=true;
 const controls=[addExercise,cancelExercise,saveExercise,exerciseName,exerciseWeight,exerciseIncrement,signOutButton,addScheme,saveScheme,cancelScheme];
 controls.forEach(c=>c.disabled=true);exerciseStatus.textContent=editing?'Saving changes…':'Saving exercise…';
 try{
  const sdk=await import('https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js');
  if(!valid())return;
  const db=sdk.getFirestore(auth.app),base=['users',ownerUID];
  const record=editing?sdk.doc(db,...base,'exercises',editing.id):sdk.doc(sdk.collection(db,...base,'exercises'));
  const reservation=sdk.doc(db,...base,'exerciseNames','n_'+encodeURIComponent(nameNormalized));
  await sdk.runTransaction(db,async tx=>{
   if(!valid())throw new Error('session-changed');
   if(editing){
    const current=await tx.get(record);
    if(!current.exists())throw new Error('exercise-changed');
    const old=current.data();
    if(old.name!==editing.name||old.nameNormalized!==editing.nameNormalized||old.currentWeight!==editing.currentWeight||old.weeklyIncrement!==editing.weeklyIncrement||!old.updatedAt?.isEqual(editing.updatedAt))throw new Error('exercise-changed');
    const oldReservation=sdk.doc(db,...base,'exerciseNames','n_'+encodeURIComponent(old.nameNormalized));
    const oldIndex=await tx.get(oldReservation);
    if(!oldIndex.exists()||oldIndex.data().exerciseId!==record.id)throw new Error('index-invalid');
    const renamed=old.nameNormalized!==nameNormalized;
    if(renamed&&(await tx.get(reservation)).exists())throw new Error('duplicate-exercise');
    if(!valid())throw new Error('session-changed');
    if(renamed){tx.delete(oldReservation);tx.set(reservation,{exerciseId:record.id});}
    tx.update(record,{name,nameNormalized,currentWeight,weeklyIncrement,updatedAt:sdk.serverTimestamp(),...(old.currentWeight!==currentWeight||old.weeklyIncrement!==weeklyIncrement?{metReps:false,progressionDueDate:null}:{})});
   }else{
    if((await tx.get(reservation)).exists())throw new Error('duplicate-exercise');
    if(!valid())throw new Error('session-changed');
    tx.set(record,{name,nameNormalized,currentWeight,weeklyIncrement,createdAt:sdk.serverTimestamp(),updatedAt:sdk.serverTimestamp()});
    tx.set(reservation,{exerciseId:record.id});
   }
  });
  if(valid()){resetExerciseForm();exerciseStatus.textContent=(editing?'Exercise updated successfully: ':'Exercise saved successfully: ')+name;await loadExercises();}
 }catch(error){if(valid())exerciseStatus.textContent=error.message==='duplicate-exercise'?'An exercise with this name already exists.':error.message==='exercise-changed'?'This exercise changed on another device. Cancel, refresh and edit again.':error.message==='routine-in-use'?'Cannot delete: this item is used in a routine.':error.message==='index-invalid'?'Name reservation is inconsistent. No changes saved.':error.code==='permission-denied'?'Permission denied. Check your account.':'Unable to confirm save. Reconnect and retry; duplicate names are protected.';}
 finally{exerciseBusy=false;controls.forEach(c=>c.disabled=false);}
});
// Phase 6C: server-only exercise retrieval, guarded against stale responses.
const exerciseList=document.getElementById('exercise-list');
const exerciseCount=document.getElementById('exercise-count');
const refreshExercises=document.getElementById('refresh-exercises');
let exerciseListRequest=0;
function clearExerciseList(message='Open Setup to load exercises.'){
 exerciseListRequest++;exerciseList.replaceChildren();exerciseCount.textContent=message;refreshExercises.disabled=false;
}
const weightFormat=new Intl.NumberFormat('en-US',{maximumFractionDigits:2});
async function loadExercises(){
 if(!authorized||auth?.currentUser?.uid!==ownerUID)return;
 clearExerciseList(navigator.onLine?'Loading exercises…':'Internet connection required to view saved exercises.');
 if(!navigator.onLine)return;
 const request=exerciseListRequest;
 refreshExercises.disabled=true;
 const valid=()=>request===exerciseListRequest&&authorized&&auth?.currentUser?.uid===ownerUID&&navigator.onLine;
 try{
  const sdk=await import('https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js');
  if(!valid())return;
  await ensureProgression(sdk,sdk.getFirestore(auth.app));if(!valid())return;
  const snapshot=await sdk.getDocsFromServer(sdk.collection(sdk.getFirestore(auth.app),'users',ownerUID,'exercises'));
  const routineNames=await routineNameMap(sdk,sdk.getFirestore(auth.app));
  if(!valid())return;
  const records=snapshot.docs.map(d=>({...d.data(),id:d.id}));
  records.sort((a,b)=>a.name.localeCompare(b.name,undefined,{sensitivity:'base'})||a.id.localeCompare(b.id));
  const fragment=document.createDocumentFragment();
  for(const record of records){
   const item=document.createElement('li'),name=document.createElement('strong'),metrics=document.createElement('div');
   name.textContent=record.name;metrics.className='exercise-metrics';
   for(const [label,value,prefix] of [['Current weight',record.currentWeight,''],['Weekly increment',record.weeklyIncrement,'+']]){
    const cell=document.createElement('div'),caption=document.createElement('span'),amount=document.createElement('strong');
    caption.textContent=label;amount.textContent=typeof value==='number'&&Number.isFinite(value)&&value>=0?prefix+weightFormat.format(value)+' lbs.':'Invalid weight';
    cell.append(caption,amount);metrics.append(cell);
   }
   const edit=document.createElement('button');edit.type='button';edit.className='edit-exercise';edit.textContent='Edit';edit.setAttribute('aria-label','Edit '+record.name);
   edit.addEventListener('click',()=>{
    if(!authorized||auth?.currentUser?.uid!==ownerUID||exerciseBusy||schemeBusy||routineBusy||scheduleBusy)return;
    if(!navigator.onLine){exerciseStatus.textContent='Internet connection required to manage exercises.';return;}
    resetExerciseForm();editingExercise=record;exerciseFormTitle.textContent='Edit Exercise';saveExercise.textContent='Save Changes';
    exerciseName.value=record.name;exerciseWeight.value=String(record.currentWeight);exerciseIncrement.value=String(record.weeklyIncrement);
    exerciseForm.hidden=false;exerciseForm.scrollIntoView({block:'nearest'});exerciseName.focus();
   });
   const remove=document.createElement('button');remove.type='button';remove.className='delete-exercise';remove.textContent='Delete';remove.setAttribute('aria-label','Delete '+record.name);
   remove.addEventListener('click',()=>deleteExercise(record));
   const actions=document.createElement('div');actions.className='exercise-actions';actions.append(edit,remove);
   item.append(name,metrics,dependencyNotice(record,routineNames),actions);fragment.append(item);
  }
  exerciseList.replaceChildren(fragment);
  exerciseCount.textContent=records.length?`${records.length} saved exercise${records.length===1?'':'s'}`:'No exercises yet. Select Add Exercise to create your first exercise.';
 }catch(error){if(valid())exerciseCount.textContent=error.code==='permission-denied'?'Permission denied. Check your account.':'Unable to load exercises. Reconnect and select Refresh.';}
 finally{if(request===exerciseListRequest)refreshExercises.disabled=false;}
}
async function deleteExercise(record){
 if(!authorized||auth?.currentUser?.uid!==ownerUID||exerciseBusy||schemeBusy||routineBusy||scheduleBusy)return;
 if(!navigator.onLine){exerciseStatus.textContent='Internet connection required to delete exercises.';return;}
 if(!window.confirm('Delete '+record.name+'? This action cannot be undone.'))return;
 resetExerciseForm();const epoch=exerciseEpoch;
 exerciseBusy=true;const controls=[addExercise,saveExercise,cancelExercise,signOutButton,addScheme,saveScheme,cancelScheme];controls.forEach(c=>c.disabled=true);
 exerciseStatus.textContent='Deleting exercise…';
 try{
  const sdk=await import('https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js');
  const valid=()=>authorized&&auth?.currentUser?.uid===ownerUID&&epoch===exerciseEpoch;
  if(!valid())return;
  const db=sdk.getFirestore(auth.app), base=['users',ownerUID];
  const ref=sdk.doc(db,...base,'exercises',record.id);
  await sdk.runTransaction(db,async tx=>{
   if(!valid())throw new Error('session-changed');
   const current=await tx.get(ref);
   if(!current.exists())throw new Error('exercise-missing');
   const old=current.data();
   if(old.name!==record.name||old.nameNormalized!==record.nameNormalized||old.currentWeight!==record.currentWeight||old.weeklyIncrement!==record.weeklyIncrement||!old.updatedAt?.isEqual(record.updatedAt))throw new Error('exercise-changed');
   const reservation=sdk.doc(db,...base,'exerciseNames','n_'+encodeURIComponent(old.nameNormalized));
   const index=await tx.get(reservation);
   if(!index.exists()||index.data().exerciseId!==ref.id)throw new Error('index-invalid');
   if(!valid())throw new Error('session-changed');
   if(old.routineIds!==undefined&&(!Array.isArray(old.routineIds)||old.routineIds.length)){const error=new Error("routine-in-use");error.routineIds=old.routineIds;throw error;}
   tx.delete(ref);tx.delete(reservation);
  });
  if(valid()){exerciseStatus.textContent='Exercise deleted successfully: '+record.name;await loadExercises();}
 }catch(error){if(error.message==='routine-in-use'){const message=await blockedDependencyMessage(error,record);if(epoch===exerciseEpoch&&authorized&&navigator.onLine){await loadExercises();if(epoch===exerciseEpoch&&authorized&&navigator.onLine)exerciseStatus.textContent=message;}}else if(epoch===exerciseEpoch){exerciseStatus.textContent=['exercise-changed','exercise-missing'].includes(error.message)?'This exercise changed or was deleted on another device. Refresh and try again.':error.message==='routine-in-use'?'Cannot delete: this item is used in a routine.':error.message==='index-invalid'?'Name reservation is inconsistent. No changes saved.':error.code==='permission-denied'?'Permission denied. Check your account.':'Unable to confirm deletion. Reconnect and refresh before retrying.';}}
 finally{exerciseBusy=false;controls.forEach(c=>c.disabled=false);}
}
refreshExercises.addEventListener('click',loadExercises);
window.addEventListener('offline',()=>clearExerciseList('Internet connection required to view saved exercises.'));
window.addEventListener('online',()=>{if(authorized&&!document.getElementById('setup').hidden)loadExercises();});
// Phase 7B: routine creation and atomic dependency references.
const routineForm=document.getElementById('routine-form'),routineName=document.getElementById('routine-name'),routineItems=document.getElementById('routine-items'),routineStatus=document.getElementById('routine-status'),addRoutine=document.getElementById('add-routine'),addRoutineItem=document.getElementById('add-routine-item'),cancelRoutine=document.getElementById('cancel-routine'),saveRoutine=document.getElementById('save-routine');
let routineBusy=false,routineEpoch=0,routineExercises=[],routineSchemes=[],routineDraft=[],editingRoutine=null;
const routineFormTitle=document.getElementById("routine-form-title");
function resetRoutineForm(){routineEpoch++;addRoutine.disabled=false;editingRoutine=null;routineFormTitle.textContent="Add Routine";saveRoutine.textContent="Save Routine";routineForm.reset();routineForm.hidden=true;routineItems.replaceChildren();routineDraft=[];routineExercises=[];routineSchemes=[];routineStatus.textContent='';}
function routineButton(label,action,disabled=false){const b=document.createElement('button');b.type='button';b.textContent=label;b.disabled=disabled;b.addEventListener('click',()=>{if(!routineBusy&&!scheduleBusy)action();});return b;}
function renderRoutineItems(){
 routineItems.replaceChildren();
 routineDraft.forEach((item,i)=>{
  const card=document.createElement('div');card.className='routine-item';
  const title=document.createElement('strong');title.textContent='Exercise '+(i+1);card.append(title);
  const actions=document.createElement('div');actions.className='scheme-actions';
  const move=d=>{[routineDraft[i],routineDraft[i+d]]=[routineDraft[i+d],routineDraft[i]];renderRoutineItems();};
  actions.append(routineButton('Up',()=>move(-1),i===0),routineButton('Down',()=>move(1),i===routineDraft.length-1),routineButton('Remove',()=>{routineDraft.splice(i,1);renderRoutineItems();}));card.append(actions);
  for(const [key,label,records] of [['exerciseId','Exercise',routineExercises],['schemeId','Set & rep scheme',routineSchemes]]){
   const l=document.createElement('label'),select=document.createElement('select');select.id='routine-'+key+'-'+i;l.htmlFor=select.id;l.textContent=label;
   const blank=new Option('Choose '+label.toLowerCase(),'');select.append(blank);
   for(const r of records){if(key==='exerciseId'&&r.id!==item[key]&&routineDraft.some(x=>x.exerciseId===r.id))continue;select.append(new Option(r.name,r.id));}
   select.value=item[key];select.addEventListener('change',()=>{item[key]=select.value;renderRoutineItems();});card.append(l,select);
  }
  const preview=document.createElement('p');preview.textContent=routineSchemes.find(x=>x.id===item.schemeId)?.setsReps||'Select a scheme to view sets and reps.';card.append(preview);routineItems.append(card);
 });
 addRoutineItem.disabled=routineDraft.length>=routineExercises.length;
}
addRoutine.addEventListener('click',()=>openRoutineForm());
async function openRoutineForm(record=null,duplicate=false){
 if(!authorized||routineBusy||scheduleBusy||schemeBusy||exerciseBusy)return;
 if(!navigator.onLine){routineStatus.textContent='Internet connection required to manage routines.';return;}
 resetRoutineForm();const epoch=routineEpoch;addRoutine.disabled=true;routineStatus.textContent='Loading exercise and scheme libraries…';
 const valid=()=>authorized&&auth?.currentUser?.uid===ownerUID&&epoch===routineEpoch&&navigator.onLine;
 try{const sdk=await import('https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js');if(!valid())return;const db=sdk.getFirestore(auth.app);const snapshots=await Promise.all(['exercises','schemes'].map(c=>sdk.getDocsFromServer(sdk.collection(db,'users',ownerUID,c))));if(!valid())return;
  [routineExercises,routineSchemes]=snapshots.map(s=>s.docs.map(d=>({...d.data(),id:d.id})).sort((a,b)=>a.name.localeCompare(b.name,undefined,{sensitivity:'base'})||a.id.localeCompare(b.id)));
  if(!routineExercises.length||!routineSchemes.length){routineStatus.textContent='Create at least one exercise and one scheme in Setup first.';return;}
  editingRoutine=duplicate?null:record;routineDraft=record?record.items.map(x=>({exerciseId:x.exerciseId,schemeId:x.schemeId})):[{exerciseId:'',schemeId:''}];
  if(record){
   if(duplicate){const suffix=' - Copy';let base=record.name.slice(0,50-suffix.length);if(/[\uD800-\uDBFF]$/.test(base))base=base.slice(0,-1);routineName.value=base.trimEnd()+suffix;routineFormTitle.textContent='Duplicate Routine';saveRoutine.textContent='Save Routine';}
   else{routineName.value=record.name;routineFormTitle.textContent='Edit Routine';saveRoutine.textContent='Save Changes';}
  }
  renderRoutineItems();routineForm.hidden=false;routineStatus.textContent='';routineForm.scrollIntoView({block:'nearest'});routineName.focus();
 }catch(e){if(valid())routineStatus.textContent='Unable to load libraries. Reconnect and try again.';}finally{if(epoch===routineEpoch)addRoutine.disabled=false;}
}
addRoutineItem.addEventListener('click',()=>{if(!routineBusy&&!scheduleBusy&&routineDraft.length<routineExercises.length){routineDraft.push({exerciseId:'',schemeId:''});renderRoutineItems();}});
cancelRoutine.addEventListener('click',()=>{if(!routineBusy&&!scheduleBusy)resetRoutineForm();});
routineForm.addEventListener('submit',async e=>{
 e.preventDefault();if(!authorized||auth?.currentUser?.uid!==ownerUID||routineBusy||scheduleBusy||schemeBusy||exerciseBusy)return;
 const name=routineName.value.trim(),items=routineDraft.map(x=>({...x}));
 if(!name||name.length>50){routineStatus.textContent='Routine name is required and must be at most 50 characters.';return;}
 if(!items.length||items.some(x=>!x.exerciseId||!x.schemeId)||new Set(items.map(x=>x.exerciseId)).size!==items.length){routineStatus.textContent='Select at least one exercise and a scheme for every exercise. Exercises cannot repeat.';return;}
 if(!navigator.onLine){routineStatus.textContent='Internet connection required to save routines.';return;}
 const editing=editingRoutine,epoch=routineEpoch,nameNormalized=name.normalize('NFC').toLowerCase(),valid=()=>authorized&&auth?.currentUser?.uid===ownerUID&&epoch===routineEpoch;
 routineBusy=true;const controls=[addRoutine,signOutButton,addScheme,addExercise,...routineForm.querySelectorAll('button,input,select')];const states=controls.map(c=>c.disabled);controls.forEach(c=>c.disabled=true);routineStatus.textContent='Saving routine…';
 try{
  const sdk=await import('https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js');if(!valid())return;
  const db=sdk.getFirestore(auth.app),base=['users',ownerUID],record=editing?sdk.doc(db,...base,'routines',editing.id):sdk.doc(sdk.collection(db,...base,'routines')),reservation=sdk.doc(db,...base,'routineNames','n_'+encodeURIComponent(nameNormalized));
  const keys=items=>new Set(items.flatMap(x=>['exercises/'+x.exerciseId,'schemes/'+x.schemeId]));
  const next=keys(items);
  await sdk.runTransaction(db,async tx=>{
   if(!valid())throw new Error('session-changed');
   let previous=new Set(),oldReservation=null;
   if(editing){
    const current=await tx.get(record);if(!current.exists())throw new Error('routine-changed');
    const old=current.data();
    if(old.name!==editing.name||old.nameNormalized!==editing.nameNormalized||!old.updatedAt?.isEqual(editing.updatedAt)||!Array.isArray(old.items)||old.items.length!==editing.items.length||old.items.some((x,i)=>x.exerciseId!==editing.items[i].exerciseId||x.schemeId!==editing.items[i].schemeId))throw new Error('routine-changed');
    previous=keys(old.items);oldReservation=sdk.doc(db,...base,'routineNames','n_'+encodeURIComponent(old.nameNormalized));
    const index=await tx.get(oldReservation);if(!index.exists()||index.data().routineId!==record.id)throw new Error('index-invalid');
   }
   if(!oldReservation||oldReservation.path!==reservation.path){if((await tx.get(reservation)).exists())throw new Error('duplicate-routine');}
   const all=[...new Set([...previous,...next])],refs=all.map(k=>sdk.doc(db,...base,...k.split('/'))),snapshots=await Promise.all(refs.map(ref=>tx.get(ref)));
   for(let i=0;i<all.length;i++){
    const snap=snapshots[i],key=all[i];if(!snap.exists())throw new Error('missing-library');
    const ids=snap.data().routineIds;
    if(ids!==undefined&&!Array.isArray(ids))throw new Error('invalid-dependency');
    if(previous.has(key)!==Boolean(ids?.includes(record.id)))throw new Error('invalid-dependency');
   }
   if(!valid())throw new Error('session-changed');
   if(editing){tx.update(record,{name,nameNormalized,items,updatedAt:sdk.serverTimestamp()});if(oldReservation.path!==reservation.path){tx.delete(oldReservation);tx.set(reservation,{routineId:record.id});}}
   else{tx.set(record,{name,nameNormalized,items,createdAt:sdk.serverTimestamp(),updatedAt:sdk.serverTimestamp()});tx.set(reservation,{routineId:record.id});}
   all.forEach((key,i)=>{if(next.has(key)&&!previous.has(key))tx.update(refs[i],{routineIds:sdk.arrayUnion(record.id)});else if(previous.has(key)&&!next.has(key))tx.update(refs[i],{routineIds:sdk.arrayRemove(record.id)});});
  });
  if(valid()){resetRoutineForm();routineStatus.textContent=(editing?'Routine updated successfully: ':'Routine saved successfully: ')+name;await loadRoutines();await loadSchedule();}
 }catch(error){if(valid())routineStatus.textContent=error.message==='duplicate-routine'?'A routine with this name already exists.':error.message==='routine-changed'?'This routine changed on another device. Cancel, refresh and edit again.':error.message==='index-invalid'?'Name reservation is inconsistent. No changes saved.':error.message==='missing-library'?'An exercise or scheme was deleted. Cancel and reopen the form.':error.message==='invalid-dependency'?'Library dependency information is inconsistent. No routine saved.':error.code==='permission-denied'?'Permission denied. Check your account.':'Unable to confirm save. Reconnect and refresh before retrying.';}
 finally{routineBusy=false;controls.forEach((c,i)=>c.disabled=states[i]);}
});
window.addEventListener('offline',()=>{if(!routineBusy&&!scheduleBusy){resetRoutineForm();routineStatus.textContent='Internet connection required to manage routines.';}});
const routineList=document.getElementById('routine-list'),routineCount=document.getElementById('routine-count'),refreshRoutines=document.getElementById('refresh-routines');
let routineListRequest=0;
const expandedRoutineIds=new Set();
function clearRoutineList(message='Open Routines to load routines.',forget=true){
 routineListRequest++;routineList.replaceChildren();routineCount.textContent=message;refreshRoutines.disabled=false;if(forget)expandedRoutineIds.clear();
}
async function loadRoutines(){
 if(!authorized||auth?.currentUser?.uid!==ownerUID)return;
 clearRoutineList(navigator.onLine?'Loading routines…':'Internet connection required to view saved routines.',!navigator.onLine);
 if(!navigator.onLine)return;
 const request=routineListRequest;refreshRoutines.disabled=true;
 const valid=()=>request===routineListRequest&&authorized&&auth?.currentUser?.uid===ownerUID&&navigator.onLine;
 try{
  const sdk=await import('https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js');if(!valid())return;
  const db=sdk.getFirestore(auth.app);
  await ensureProgression(sdk,db);if(!valid())return;
  const [rs,es,ss,weekly]=await Promise.all([...['routines','exercises','schemes'].map(c=>sdk.getDocsFromServer(sdk.collection(db,'users',ownerUID,c))),sdk.getDocFromServer(sdk.doc(db,'users',ownerUID,'schedules','weekly')).catch(()=>null)]);if(!valid())return;
  const scheduleData=weekly===null?null:weekly.exists()?weekly.data():Object.fromEntries(weekdays.map(day=>[day,null]));
  const exercises=new Map(es.docs.map(d=>[d.id,d.data()])),schemes=new Map(ss.docs.map(d=>[d.id,d.data()]));
  const records=rs.docs.map(d=>({...d.data(),id:d.id})).sort((a,b)=>String(a.name).localeCompare(String(b.name),undefined,{sensitivity:'base'})||a.id.localeCompare(b.id));
  const fragment=document.createDocumentFragment();
  for(const record of records){
   const card=document.createElement('details'),summary=document.createElement('summary'),name=document.createElement('strong'),count=document.createElement('span');card.className='saved-routine';
   const items=Array.isArray(record.items)?record.items:[];
   name.textContent=typeof record.name==='string'?record.name:'Invalid routine name';count.textContent=items.length+' exercise'+(items.length===1?'':'s');summary.append(name,count);card.append(summary);card.open=expandedRoutineIds.has(record.id);
   card.addEventListener('toggle',()=>{if(!card.isConnected)return;if(card.open)expandedRoutineIds.add(record.id);else expandedRoutineIds.delete(record.id);});
   const list=document.createElement('ol');list.className='saved-routine-items';
   for(const item of items){
    const ex=exercises.get(item?.exerciseId),scheme=schemes.get(item?.schemeId),li=document.createElement('li'),heading=document.createElement('strong'),weight=document.createElement('span'),schemeName=document.createElement('span'),reps=document.createElement('strong');
    heading.textContent=ex?.name||'Missing exercise';weight.textContent=typeof ex?.currentWeight==='number'&&Number.isFinite(ex.currentWeight)&&ex.currentWeight>=0?weightFormat.format(ex.currentWeight)+' lbs.':'Weight unavailable';schemeName.textContent=scheme?.name||'Missing scheme';reps.textContent=scheme?.setsReps||'Sets and reps unavailable';reps.className='saved-routine-reps';li.append(heading,weight,schemeName,reps);list.append(li);
   }
   if(!items.length){const warning=document.createElement('p');warning.textContent='No valid exercise assignments found.';card.append(warning);}else card.append(list);
   const invalid=typeof record.name!=='string'||!Array.isArray(record.items)||!record.items.length||record.items.some(x=>!x?.exerciseId||!x?.schemeId);
   const actions=document.createElement('div');actions.className='routine-card-actions';
   const edit=routineButton('Edit',()=>openRoutineForm(record),invalid);edit.className='edit-routine';edit.setAttribute('aria-label','Edit '+record.name);
   const duplicate=routineButton('Duplicate',()=>openRoutineForm(record,true),invalid);duplicate.className='edit-routine';duplicate.setAttribute('aria-label','Duplicate '+record.name);const remove=routineButton('Delete',()=>deleteRoutine(record),invalid);remove.className='delete-routine';remove.setAttribute('aria-label','Delete '+record.name);actions.append(edit,duplicate,remove);const wrapper=document.createElement('div');wrapper.className='routine-card-wrapper';const notice=document.createElement('p');notice.className='routine-schedule-notice';notice.textContent=routineScheduleLabel(record.id,scheduleData);wrapper.append(card,notice,actions);fragment.append(wrapper);
  }
  for(const id of expandedRoutineIds)if(!records.some(r=>r.id===id))expandedRoutineIds.delete(id);
  routineList.replaceChildren(fragment);routineCount.textContent=records.length?records.length+' saved routine'+(records.length===1?'':'s'):'No routines yet. Select Add Routine to create your first routine.';
 }catch(error){if(valid())routineCount.textContent=error.code==='permission-denied'?'Permission denied. Check your account.':'Unable to load routines. Reconnect and select Refresh.';}
 finally{if(request===routineListRequest)refreshRoutines.disabled=false;}
}
async function deleteRoutine(record){
 if(!authorized||auth?.currentUser?.uid!==ownerUID||routineBusy||scheduleBusy||schemeBusy||exerciseBusy)return;
 if(!navigator.onLine){routineStatus.textContent='Internet connection required to delete routines.';return;}
 if(!window.confirm('Delete '+record.name+'? This action cannot be undone.'))return;
 resetRoutineForm();const epoch=routineEpoch,valid=()=>authorized&&auth?.currentUser?.uid===ownerUID&&epoch===routineEpoch;
 routineBusy=true;const controls=[addRoutine,signOutButton,addScheme,addExercise,...routineForm.querySelectorAll('button,input,select')];const states=controls.map(c=>c.disabled);controls.forEach(c=>c.disabled=true);routineStatus.textContent='Deleting routine…';
 try{
  const sdk=await import('https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js');if(!valid())return;
  const db=sdk.getFirestore(auth.app),base=['users',ownerUID],ref=sdk.doc(db,...base,'routines',record.id);
  await sdk.runTransaction(db,async tx=>{
   if(!valid())throw new Error('session-changed');
   const current=await tx.get(ref);if(!current.exists())throw new Error('routine-changed');
   const weekly=await tx.get(sdk.doc(db,...base,'schedules','weekly'));if(weekly.exists()){const data=weekly.data();if(!validSchedule(data))throw new Error('schedule-invalid');const assigned=weekdays.filter(day=>data[day]===ref.id);if(assigned.length)throw new Error('scheduled:'+assigned.map(day=>day[0].toUpperCase()+day.slice(1)).join(', '));}
   const old=current.data();
   if(old.name!==record.name||old.nameNormalized!==record.nameNormalized||!old.updatedAt?.isEqual(record.updatedAt)||!Array.isArray(old.items)||old.items.length!==record.items.length||old.items.some((x,i)=>x?.exerciseId!==record.items[i].exerciseId||x?.schemeId!==record.items[i].schemeId))throw new Error('routine-changed');
   const reservation=sdk.doc(db,...base,'routineNames','n_'+encodeURIComponent(old.nameNormalized));
   const index=await tx.get(reservation);if(!index.exists()||index.data().routineId!==ref.id)throw new Error('index-invalid');
   const keys=[...new Set(old.items.flatMap(x=>['exercises/'+x.exerciseId,'schemes/'+x.schemeId]))];
   const refs=keys.map(k=>sdk.doc(db,...base,...k.split('/'))),snapshots=await Promise.all(refs.map(r=>tx.get(r)));
   for(const snap of snapshots){if(!snap.exists())throw new Error('missing-library');const ids=snap.data().routineIds;if(!Array.isArray(ids)||!ids.includes(ref.id))throw new Error('invalid-dependency');}
   if(!valid())throw new Error('session-changed');
   refs.forEach(r=>tx.update(r,{routineIds:sdk.arrayRemove(ref.id)}));tx.delete(reservation);tx.delete(ref);
  });
  if(valid()){routineStatus.textContent='Routine deleted successfully: '+record.name;await loadRoutines();await loadSchedule();}
 }catch(error){if(valid()&&error.message.startsWith('scheduled:'))await Promise.all([loadRoutines(),loadSchedule()]);if(valid())routineStatus.textContent=error.message.startsWith('scheduled:')?'Cannot delete '+record.name+'. Scheduled on '+error.message.slice(10)+'. Remove its weekly schedule assignments first.':error.message==='schedule-invalid'?'Weekly schedule is inconsistent. No routine deleted.':error.message==='routine-changed'?'This routine changed or was deleted on another device. Refresh and try again.':error.message==='index-invalid'?'Name reservation is inconsistent. No changes saved.':['missing-library','invalid-dependency'].includes(error.message)?'Library dependency information is inconsistent. No routine deleted.':error.code==='permission-denied'?'Permission denied. Check your account.':'Unable to confirm deletion. Reconnect and refresh before retrying.';}
 finally{routineBusy=false;controls.forEach((c,i)=>c.disabled=states[i]);}
}
refreshRoutines.addEventListener('click',()=>{loadRoutines();loadSchedule();});
window.addEventListener('offline',()=>clearRoutineList('Internet connection required to view saved routines.'));
window.addEventListener('online',()=>{if(authorized&&!document.getElementById('routines').hidden)loadRoutines();});
const weekdays=['monday','tuesday','wednesday','thursday','friday','saturday','sunday'];
function routineScheduleLabel(id,data){if(!data||!validSchedule(data))return 'Schedule dependency information unavailable. Refresh to check assignments.';const days=weekdays.filter(day=>data[day]===id).map(day=>day[0].toUpperCase()+day.slice(1));return days.length?'Scheduled on: '+days.join(', '):'Not assigned to weekly schedule';}
const openSchedule=document.getElementById('open-schedule'),scheduleForm=document.getElementById('schedule-form'),scheduleDays=document.getElementById('schedule-days'),scheduleCount=document.getElementById('schedule-count'),scheduleStatus=document.getElementById('schedule-status');
let scheduleBusy=false,scheduleEpoch=0,scheduleOptions=[],scheduleBaseline=null,scheduleMode=null;
function validSchedule(data){return weekdays.every(day=>data[day]===null||(typeof data[day]==='string'&&data[day].length>0));}
function resetSchedule(){scheduleEpoch++;scheduleForm.hidden=true;scheduleDays.replaceChildren();scheduleOptions=[];scheduleBaseline=null;scheduleForm.hidden=true;scheduleCount.textContent='';scheduleStatus.textContent='';openSchedule.disabled=false;}
function countSchedule(){const n=[...scheduleDays.querySelectorAll('select')].filter(x=>x.value).length;scheduleCount.textContent=n+' workout days · '+(7-n)+' rest days';}
openSchedule.addEventListener('click',async()=>{
 if(!authorized||auth?.currentUser?.uid!==ownerUID||scheduleBusy||routineBusy||exerciseBusy||schemeBusy)return;
 const mode=scheduleMode; if(!mode)return;
 resetSchedule();if(!navigator.onLine){scheduleStatus.textContent='Internet connection required to manage schedules.';return;}
 const epoch=scheduleEpoch,valid=()=>authorized&&auth?.currentUser?.uid===ownerUID&&epoch===scheduleEpoch&&navigator.onLine;
 openSchedule.disabled=true;scheduleStatus.textContent='Loading routines…';
 try{const sdk=await import('https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js');if(!valid())return;const db=sdk.getFirestore(auth.app),base=['users',ownerUID];const [weekly,rs]=await Promise.all([sdk.getDocFromServer(sdk.doc(db,...base,'schedules','weekly')),sdk.getDocsFromServer(sdk.collection(db,...base,'routines'))]);if(!valid())return;
 if(weekly.exists()!==(mode==='edit')){await loadSchedule();scheduleStatus.textContent='Weekly schedule changed. Reopen the form.';return;}
 if(weekly.exists()){scheduleBaseline=weekly.data();if(!validSchedule(scheduleBaseline)||!scheduleBaseline.updatedAt||!scheduleBaseline.createdAt)throw new Error('schedule-invalid');}
 document.getElementById('schedule-form-title').textContent=mode==='edit'?'Edit Weekly Schedule':'Create Weekly Schedule';
 scheduleOptions=rs.docs.map(d=>({id:d.id,name:d.data().name})).sort((a,b)=>a.name.localeCompare(b.name,undefined,{sensitivity:'base'})||a.id.localeCompare(b.id));
 for(const day of weekdays){const label=document.createElement('label'),select=document.createElement('select'),row=document.createElement('div');row.className='schedule-row';select.id='schedule-'+day;label.htmlFor=select.id;label.textContent=day[0].toUpperCase()+day.slice(1);select.append(new Option('Rest Day',''));for(const r of scheduleOptions)select.append(new Option(r.name,r.id));if(scheduleBaseline&&scheduleBaseline[day]!==null){const id=scheduleBaseline[day];if(!scheduleOptions.some(r=>r.id===id))select.append(new Option('Missing routine — choose replacement',id));select.value=id;}select.addEventListener('change',countSchedule);row.append(label,select);scheduleDays.append(row);}
 countSchedule();scheduleForm.hidden=false;scheduleStatus.textContent='';scheduleDays.querySelector('select')?.focus();
 }catch(error){if(valid())scheduleStatus.textContent='Unable to load schedule. Reconnect and try again.';}finally{if(epoch===scheduleEpoch)openSchedule.disabled=false;}
});
document.getElementById('cancel-schedule').addEventListener('click',()=>{if(!scheduleBusy)resetSchedule();});
scheduleForm.addEventListener('submit',async e=>{
 e.preventDefault();if(!authorized||auth?.currentUser?.uid!==ownerUID||scheduleBusy||routineBusy||exerciseBusy||schemeBusy||scheduleForm.hidden)return;
 if(!navigator.onLine){scheduleStatus.textContent='Internet connection required to save schedules.';return;}
 const data=Object.fromEntries(weekdays.map(day=>[day,document.getElementById('schedule-'+day).value||null]));if(!validSchedule(data)||weekdays.some(day=>data[day]!==null&&!scheduleOptions.some(r=>r.id===data[day]))){scheduleStatus.textContent='Choose an available routine or Rest Day for every day.';return;}
 const baseline=scheduleBaseline;
 const epoch=scheduleEpoch,valid=()=>authorized&&auth?.currentUser?.uid===ownerUID&&epoch===scheduleEpoch;
 scheduleBusy=true;const controls=[openSchedule,signOutButton,addRoutine,addScheme,addExercise,...scheduleForm.querySelectorAll('button,select')];const states=controls.map(c=>c.disabled);controls.forEach(c=>c.disabled=true);scheduleStatus.textContent='Saving weekly schedule…';
 try{const sdk=await import('https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js');if(!valid())return;const db=sdk.getFirestore(auth.app),base=['users',ownerUID],ref=sdk.doc(db,...base,'schedules','weekly');await sdk.runTransaction(db,async tx=>{if(!valid())throw new Error('session-changed');const current=await tx.get(ref);if(baseline){if(!current.exists())throw new Error('schedule-changed');const old=current.data();if(!validSchedule(old)||!old.updatedAt?.isEqual(baseline.updatedAt)||!old.createdAt?.isEqual(baseline.createdAt)||weekdays.some(day=>old[day]!==baseline[day]))throw new Error('schedule-changed');}else if(current.exists())throw new Error('schedule-exists');const ids=[...new Set(Object.values(data).filter(Boolean))];const snapshots=await Promise.all(ids.map(id=>tx.get(sdk.doc(db,...base,'routines',id))));if(snapshots.some(s=>!s.exists()))throw new Error('missing-routine');if(!valid())throw new Error('session-changed');if(baseline)tx.update(ref,{...data,updatedAt:sdk.serverTimestamp()});else tx.set(ref,{...data,createdAt:sdk.serverTimestamp(),updatedAt:sdk.serverTimestamp()});});if(valid()){resetSchedule();scheduleStatus.textContent=baseline?'Weekly schedule updated successfully.':'Weekly schedule saved successfully.';await Promise.all([loadSchedule(),loadRoutines()]);}}
 catch(error){if(valid())scheduleStatus.textContent=error.message==='schedule-changed'?'This schedule changed on another device. Cancel, refresh and edit again.':error.message==='schedule-exists'?'A weekly schedule already exists. No changes saved.':error.message==='missing-routine'?'An assigned routine was deleted. Cancel and reopen the form.':error.code==='permission-denied'?'Permission denied. Check your account.':'Unable to confirm save. Reconnect and check before retrying.';}
 finally{scheduleBusy=false;controls.forEach((c,i)=>c.disabled=states[i]);if(!navigator.onLine){resetSchedule();scheduleStatus.textContent='Internet connection required to manage schedules.';}}
});
window.addEventListener('offline',()=>{if(!scheduleBusy){resetSchedule();scheduleStatus.textContent='Internet connection required to manage schedules.';}});
const scheduleView=document.getElementById('schedule-view'),scheduleViewStatus=document.getElementById('schedule-view-status'),scheduleViewCount=document.getElementById('schedule-view-count'),refreshSchedule=document.getElementById('refresh-schedule');
let scheduleViewRequest=0;
function clearScheduleView(message='Open Routines to load schedule.'){
 scheduleViewRequest++;scheduleView.replaceChildren();scheduleViewCount.textContent='';scheduleViewStatus.textContent=message;openSchedule.hidden=true;scheduleMode=null;refreshSchedule.disabled=false;
}
async function loadSchedule(){
 if(!authorized||auth?.currentUser?.uid!==ownerUID)return;
 clearScheduleView(navigator.onLine?'Loading weekly schedule…':'Internet connection required to view saved schedule.');
 if(!navigator.onLine)return;
 const request=scheduleViewRequest;refreshSchedule.disabled=true;
 const valid=()=>request===scheduleViewRequest&&authorized&&auth?.currentUser?.uid===ownerUID&&navigator.onLine;
 try{
 const sdk=await import('https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js');if(!valid())return;
 const db=sdk.getFirestore(auth.app),base=['users',ownerUID];
 const weekly=await sdk.getDocFromServer(sdk.doc(db,...base,'schedules','weekly'));if(!valid())return;
 const data=weekly.exists()?weekly.data():Object.fromEntries(weekdays.map(day=>[day,null]));
 if(!validSchedule(data)){scheduleViewStatus.textContent='Weekly schedule is inconsistent. Refresh or check Firebase.';return;}
 const ids=[...new Set(weekdays.map(day=>data[day]).filter(Boolean))];
 const records=await Promise.all(ids.map(id=>sdk.getDocFromServer(sdk.doc(db,...base,'routines',id))));if(!valid())return;
 const names=new Map(records.filter(r=>r.exists()&&typeof r.data().name==='string'&&r.data().name.trim()).map(r=>[r.id,r.data().name]));
 const fragment=document.createDocumentFragment();let missing=0;
 for(const day of weekdays){const row=document.createElement('div'),label=document.createElement('strong'),value=document.createElement('span');row.className='schedule-row saved-schedule-row';label.textContent=day[0].toUpperCase()+day.slice(1);const id=data[day];value.textContent=id===null?'Rest Day':names.get(id)||'Missing routine';if(id===null)value.className='schedule-rest';else if(!names.has(id)){value.className='schedule-missing';missing++;}row.append(label,value);fragment.append(row);}
 scheduleView.replaceChildren(fragment);const n=weekdays.filter(day=>data[day]!==null).length;scheduleViewCount.textContent=n+' workout days · '+(7-n)+' rest days';
 scheduleViewStatus.textContent=missing?'Warning: '+missing+' scheduled day(s) reference missing or invalid routines.':weekly.exists()?'Saved weekly schedule':'No saved schedule yet. All days default to Rest Day.';
 scheduleMode=weekly.exists()?'edit':'create';openSchedule.textContent=weekly.exists()?'Edit Weekly Schedule':'Create Weekly Schedule';openSchedule.hidden=false;
 }catch(error){if(valid())scheduleViewStatus.textContent=error.code==='permission-denied'?'Permission denied. Check your account.':'Unable to load weekly schedule. Reconnect and select Refresh.';}
 finally{if(request===scheduleViewRequest)refreshSchedule.disabled=false;}
}
refreshSchedule.addEventListener('click',()=>{loadSchedule();loadRoutines();});
window.addEventListener('offline',()=>clearScheduleView('Internet connection required to view saved schedule.'));
window.addEventListener('online',()=>{if(authorized&&!document.getElementById('routines').hidden)loadSchedule();});
// Phase 9B: read-only workout retrieval, with server-only reads.
const workoutTitle=document.getElementById('workout-title'),workoutCount=document.getElementById('workout-count'),workoutStatus=document.getElementById('workout-status'),workoutItems=document.getElementById('workout-items'),refreshWorkout=document.getElementById('refresh-workout');
let workoutRequest=0;
const pendingMet=new Set();
function nextMonday(d=new Date()){const n=new Date(d.getFullYear(),d.getMonth(),d.getDate());n.setDate(n.getDate()+7-(n.getDay()+6)%7);return `${n.getFullYear()}-${String(n.getMonth()+1).padStart(2,'0')}-${String(n.getDate()).padStart(2,'0')}`;}
// Phase 10B: pure calculation only. No database access or automatic writes.
function calendarDate(key){
 if(typeof key!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(key))return null;
 const d=new Date(key+'T00:00:00Z');
 return Number.isFinite(d.getTime())&&d.toISOString().slice(0,10)===key&&key.slice(0,4)!=='0000'?d:null;
}
function eligibilityValid(ex){return !!ex&&((ex.metReps===undefined||ex.metReps===false)?ex.progressionDueDate==null:ex.metReps===true&&calendarDate(ex.progressionDueDate)?.getUTCDay()===1);}
function progressionCents(value){
 if(typeof value!=='number'||!Number.isFinite(value)||value<0)return null;
 const cents=Math.round(value*100);
 return Number.isSafeInteger(cents)&&cents/100===value?cents:null;
}
function calculateProgression(ex,asOf){
 const invalid=reason=>({status:'invalid',reason});
 if(!calendarDate(asOf))return invalid('Invalid processing date');
 if(!eligibilityValid(ex))return invalid('Invalid eligibility or Monday due date');
 const weight=progressionCents(ex.currentWeight),increment=progressionCents(ex.weeklyIncrement);
 if(weight===null||increment===null)return invalid('Invalid weight or increment');
 const unchanged=status=>({status,currentWeight:ex.currentWeight,metReps:ex.metReps===true,progressionDueDate:ex.progressionDueDate??null});
 if(ex.metReps!==true)return unchanged('unchecked');
 if(asOf<ex.progressionDueDate)return unchanged('waiting');
 const sum=weight+increment;
 if(!Number.isSafeInteger(sum)||progressionCents(sum/100)!==sum)return invalid('Result exceeds supported precision');
 return {status:'due',currentWeight:sum/100,metReps:false,progressionDueDate:null};
}
// Phase 10C: authoritative, per-exercise atomic progression.
let progressionSession=0,progressionFlight=null;
function progressionToday(d=new Date()){return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;}
async function processExercise(sdk,db,ref,asOf,active){
 return sdk.runTransaction(db,async tx=>{
  if(!active())throw new Error('inactive');
  const snap=await tx.get(ref);if(!active())throw new Error('inactive');
  if(!snap.exists())return {status:'missing'};
  const old=snap.data(),result=calculateProgression(old,asOf);
  if(result.status==='due')tx.update(ref,{currentWeight:result.currentWeight,metReps:false,progressionDueDate:null,updatedAt:sdk.serverTimestamp()});
  return result;
 });
}
async function ensureProgression(sdk,db){
 const session=progressionSession,asOf=progressionToday();
 const active=()=>session===progressionSession&&authorized&&auth?.currentUser?.uid===ownerUID&&navigator.onLine;
 if(!active())throw new Error('inactive');
 if(progressionFlight){await progressionFlight.promise;if(!active())throw new Error('inactive');return ensureProgression(sdk,db);}
 const notice=document.getElementById('progression-status');
 const job={promise:null};
 job.promise=(async()=>{
  let applied=0,zero=0,issues=0;
  try{
   const snap=await sdk.getDocsFromServer(sdk.collection(db,'users',ownerUID,'exercises'));
   for(const doc of snap.docs){
    if(!active())throw new Error('inactive');
    const initial=calculateProgression(doc.data(),asOf);
    if(initial.status==='invalid'){issues++;continue;}
    if(initial.status!=='due')continue;
    try{const result=await processExercise(sdk,db,doc.ref,asOf,active);if(result.status==='due'){if(result.currentWeight===doc.data().currentWeight)zero++;else applied++;}else if(result.status==='invalid')issues++;}
    catch(error){if(!active())throw error;issues++;try{await sdk.getDocFromServer(doc.ref);}catch{ /* retry on next refresh */ }}
   }
   if(active()&&(applied||zero||issues))notice.textContent=`Weekly progression: ${applied} weight increase(s), ${zero} unchanged weight(s) processed.${issues?' '+issues+' record(s) need review or retry. Refresh to verify.':''}`;
   return {applied,zero,issues};
  }catch(error){if(active())notice.textContent='Progression check unavailable. Refresh when connected.';throw error;}
 })();
 progressionFlight=job;
 try{return await job.promise;}finally{if(progressionFlight===job)progressionFlight=null;}
}

// Temporary, synthetic-only diagnostic; removed before production.
const diagnostic=document.getElementById('progression-test-form');
diagnostic.addEventListener('submit',event=>{
 event.preventDefault();if(!authorized)return;
 const read=id=>document.getElementById(id).value;
 const checked=document.getElementById('progression-test-met').checked;
 const ex={currentWeight:parseWeight(read('progression-test-weight')),weeklyIncrement:parseWeight(read('progression-test-increment')),metReps:checked,progressionDueDate:read('progression-test-due')||null};
 const result=calculateProgression(ex,read('progression-test-date'));
 document.getElementById('progression-test-result').textContent=JSON.stringify(result,null,2);
});

async function saveMet(sdk,db,day,routineId,routine,item,ex,sc,checked,request){
 const key=item.exerciseId;if(pendingMet.has(key))return;pendingMet.add(key);
 const active=()=>authorized&&auth?.currentUser?.uid===ownerUID&&navigator.onLine;
 const visible=()=>active()&&request===workoutRequest&&!document.getElementById('workout').hidden;
 const base=['users',ownerUID],ref=(c,id)=>sdk.doc(db,...base,c,id),due=nextMonday();let message='Met Reps saved.';
 try{if(!visible())throw new Error('stale');await sdk.runTransaction(db,async tx=>{
 if(!active())throw new Error('stale');
 const [e,c,r,w]=await Promise.all([tx.get(ref('exercises',key)),tx.get(ref('schemes',item.schemeId)),tx.get(ref('routines',routineId)),tx.get(ref('schedules','weekly'))]);
 if(!e.exists()||!c.exists()||!r.exists()||!w.exists())throw new Error('stale');
 const old=e.data(),scheme=c.data(),rr=r.data();
 if(!['waiting','unchecked'].includes(calculateProgression(old,progressionToday()).status)||!old.updatedAt?.isEqual(ex.updatedAt)||old.currentWeight!==ex.currentWeight||old.weeklyIncrement!==ex.weeklyIncrement||old.metReps!==ex.metReps||old.progressionDueDate!==ex.progressionDueDate||!scheme.updatedAt?.isEqual(sc.updatedAt)||scheme.setsReps!==sc.setsReps||!rr.updatedAt?.isEqual(routine.updatedAt)||!rr.items?.some(x=>x.exerciseId===key&&x.schemeId===item.schemeId)||w.data()[weekdays[day]]!==routineId||!active())throw new Error('stale');
 if(Boolean(old.metReps)!==checked)tx.update(ref('exercises',key),{metReps:checked,progressionDueDate:checked?due:null,updatedAt:sdk.serverTimestamp()});
 });message=checked?'Met Reps saved.':'Met Reps cleared.';
 }catch(error){message=error.message==='stale'?'Workout changed. Review refreshed information before trying again.':'Save could not be confirmed. Review refreshed status before retrying.';}
 finally{pendingMet.delete(key);if(active()&&!document.getElementById('workout').hidden){await loadWorkout();if(active()&&!document.getElementById('workout').hidden)document.getElementById('met-save-status').textContent=message;}}
}

function clearWorkout(message=''){
 workoutRequest++;workoutTitle.hidden=true;workoutTitle.textContent='';workoutCount.textContent='';workoutItems.replaceChildren();workoutStatus.textContent=message;document.getElementById('met-save-status').textContent='';refreshWorkout.disabled=false;
}
const workoutText=(tag,value,className)=>{const el=document.createElement(tag);el.textContent=value;if(className)el.className=className;return el;};
const validWorkoutId=id=>typeof id==='string'&&id.length>0&&!id.includes('/');
async function loadWorkout(){
 if(!authorized||auth?.currentUser?.uid!==ownerUID||document.getElementById('workout').hidden)return;
 syncLocalDay();
 clearWorkout(navigator.onLine?'Loading workout…':'Internet connection required to view workout.');if(!navigator.onLine)return;
 const request=workoutRequest,day=selected;refreshWorkout.disabled=true;
 const valid=()=>request===workoutRequest&&selected===day&&authorized&&auth?.currentUser?.uid===ownerUID&&navigator.onLine&&!document.getElementById('workout').hidden;
 try{
  const sdk=await import('https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js');if(!valid())return;
  const db=sdk.getFirestore(auth.app),base=['users',ownerUID];
  await ensureProgression(sdk,db);if(!valid())return;
  const read=(collection,id)=>sdk.getDocFromServer(sdk.doc(db,...base,collection,id));
  const weekly=await read('schedules','weekly');if(!valid())return;
  if(!weekly.exists()){workoutTitle.textContent='Weekly schedule not set up';workoutTitle.hidden=false;workoutStatus.textContent='Create your weekly schedule in Routines to see your workouts.';const link=workoutText('button','Open Routines','workout-setup-link');link.type='button';link.addEventListener('click',()=>document.querySelector('[data-page="routines"]').click());workoutItems.append(link);return;}
  const schedule=weekly.data();if(!validSchedule(schedule)){workoutStatus.textContent='Weekly schedule is inconsistent. Check your schedule and refresh.';return;}
  const id=schedule[weekdays[day]];
  if(id===null){workoutTitle.textContent='Rest Day';workoutTitle.hidden=false;workoutCount.textContent='0 exercises';workoutStatus.textContent='No workout scheduled for this day.';workoutItems.append(workoutText('div','Rest Day','workout-rest'));workoutItems.lastChild.textContent='Enjoy your rest day.';return;}
  if(!validWorkoutId(id)){workoutStatus.textContent='Invalid routine reference. Check your schedule.';return;}
  const routine=await read('routines',id);if(!valid())return;
  if(!routine.exists()){workoutStatus.textContent='Scheduled routine is missing. Check your weekly schedule.';return;}
  const data=routine.data();if(typeof data.name!=='string'||!data.name.trim()||!Array.isArray(data.items)||!data.items.length||data.items.some(x=>!x||!validWorkoutId(x.exerciseId)||!validWorkoutId(x.schemeId))||new Set(data.items.map(x=>x.exerciseId)).size!==data.items.length){workoutStatus.textContent='Routine data is inconsistent. Check your Routine Library.';return;}
  const exIds=[...new Set(data.items.map(x=>x.exerciseId))],scIds=[...new Set(data.items.map(x=>x.schemeId))];
  const [exDocs,scDocs]=await Promise.all([Promise.all(exIds.map(id=>read('exercises',id))),Promise.all(scIds.map(id=>read('schemes',id)))]);if(!valid())return;
  const exercises=new Map(exDocs.filter(x=>x.exists()).map(x=>[x.id,x.data()])),schemes=new Map(scDocs.filter(x=>x.exists()).map(x=>[x.id,x.data()]));
  const fragment=document.createDocumentFragment();let invalid=0;
  for(const item of data.items){const ex=exercises.get(item.exerciseId),sc=schemes.get(item.schemeId);const name=typeof ex?.name==='string'&&ex.name.trim()?ex.name:null;const unresolved=ex&&!['waiting','unchecked'].includes(calculateProgression(ex,progressionToday()).status);const weight=!unresolved&&typeof ex?.currentWeight==='number'&&Number.isFinite(ex.currentWeight)&&ex.currentWeight>=0?weightFormat.format(ex.currentWeight)+' lbs.':null;const reps=typeof sc?.setsReps==='string'&&sc.setsReps.trim()?sc.setsReps:null;
   const card=document.createElement('article');card.className='panel workout-card';card.append(workoutText('h3',name||'Missing or invalid exercise'));
   const values=document.createElement('div');values.className='workout-values';for(const [label,value] of [['Current weight',weight||'Weight unavailable'],['Sets & reps',reps||'Sets and reps unavailable']]){const cell=document.createElement('div');cell.append(workoutText('p',label,'workout-label'),workoutText('strong',value,'workout-value'));values.append(cell);}card.append(values);if(!name||!weight||!reps){invalid++;card.append(workoutText('p',unresolved?'Progression unresolved. Refresh before lifting.':'Library reference missing or invalid.','workout-warning'));}else if(eligibilityValid(ex)&&typeof ex.weeklyIncrement==='number'&&Number.isFinite(ex.weeklyIncrement)&&ex.weeklyIncrement>=0){const label=document.createElement('label');label.className='met-reps';const check=document.createElement('input');check.type='checkbox';check.checked=ex.metReps===true;check.disabled=pendingMet.has(item.exerciseId);label.append(check,document.createTextNode('Met Reps'));card.append(label);const note=workoutText('p',check.checked?'Eligible · due '+ex.progressionDueDate:'','met-note');card.append(note);check.addEventListener('change',()=>{const desired=check.checked;check.checked=ex.metReps===true;check.disabled=true;note.textContent='Saving…';saveMet(sdk,db,day,id,data,item,ex,sc,desired,request);});}else{card.append(workoutText('p','Eligibility data unavailable.','workout-warning'));}fragment.append(card);
  }
  workoutTitle.textContent=data.name;workoutTitle.hidden=false;workoutCount.textContent=data.items.length+(data.items.length===1?' exercise':' exercises');workoutItems.replaceChildren(fragment);workoutStatus.textContent=invalid?'Warning: '+invalid+' exercise card(s) have missing or invalid library data.':'Workout loaded.';
 }catch(error){if(valid())workoutStatus.textContent=error.code==='permission-denied'?'Permission denied. Check your account.':'Unable to load workout. Reconnect and select Refresh.';}
 finally{if(request===workoutRequest)refreshWorkout.disabled=false;}
}
refreshWorkout.addEventListener('click',loadWorkout);
document.getElementById('workout-today').addEventListener('click',()=>{if(!authorized)return;followToday=true;syncLocalDay();loadWorkout();});
function refreshVisibleProgression(){if(!authorized||!navigator.onLine)return;if(!document.getElementById('workout').hidden)loadWorkout();else if(!document.getElementById('setup').hidden)loadExercises();else if(!document.getElementById('routines').hidden)loadRoutines();}
function checkWorkoutDate(){if(!authorized)return;if(syncLocalDay())refreshVisibleProgression();}
window.addEventListener('focus',()=>{syncLocalDay();refreshVisibleProgression();});
window.addEventListener('pageshow',()=>{syncLocalDay();refreshVisibleProgression();});
document.addEventListener('visibilitychange',()=>{if(!document.hidden){syncLocalDay();refreshVisibleProgression();}});
setInterval(()=>{if(!document.hidden)checkWorkoutDate();},30000);
window.addEventListener('offline',()=>clearWorkout('Internet connection required to view workout.'));
window.addEventListener('online',()=>{if(authorized&&!document.getElementById('workout').hidden)loadWorkout();});
startAuthentication();
