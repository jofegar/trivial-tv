/* Node-based browser-storage simulation with fresh VM contexts for reloads. */
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'..','profiles.js'),'utf8');
const OLD_STATE='trivial-tv-v2', OLD_STATS='trivial-tv-records-v2';
const PREF='trivial-tv-settings-v1', REC='trivial-tv-profiles-v1';
function localStore(initial={}){
 const values=new Map(Object.entries(initial));
 return {values,getItem:k=>values.has(k)?values.get(k):null,setItem:(k,v)=>values.set(k,String(v)),removeItem:k=>values.delete(k)};
}
function browser(storage,deniedGetter=false){
 const win={};if(deniedGetter)Object.defineProperty(win,'localStorage',{get(){throw new Error('Storage disabled');}});
 else win.localStorage=storage;
 const ctx=vm.createContext({window:win});
 vm.runInContext(src,ctx,{filename:'profiles.js'});
 return win.TriviaProfiles;
}
function json(x){return JSON.parse(JSON.stringify(x));}
function state(api,names=['Alex','Ana'],mode='quick'){
 return {mode,solo:'score',startedAt:1700000000000,finishedAt:1700000012345,profileGameId:api.newGameId(),players:names.map((name,i)=>({name,score:8-i,attempts:[2,2,2,2,2,2],correct:[1,2,1,1,1,2],pieces:[0,1]}))};
}
const blank=localStore();
let P=browser(blank);
assert.equal(P.loadSettings().count,2);
assert.equal(P.loadSettings().names[0],'Jugador 1');
assert.equal(P.storageAvailable(),true);
P.saveSettings({names:['Alex','Ana','Marta','Ñu','😀',''],mode:'friends',count:4,seconds:30,solo:'score'});
P=browser(blank);
assert.deepEqual(json(P.loadSettings()),{names:['Alex','Ana','Marta','Ñu','😀','Jugador 6'],mode:'friends',count:4,seconds:30,solo:'score',boardTheme:'classic',tokenThemes:Array(6).fill('classic')});
// Solo play must not erase the preferred multi-player count or the roster.
P.saveSettings({names:P.loadSettings().names,mode:'clear',count:1,seconds:60,solo:'speed'});
assert.equal(browser(blank).loadSettings().count,4);
assert.equal(browser(blank).loadSettings().names[1],'Ana');
assert.equal(browser(blank).loadSettings().mode,'clear');
assert.equal(browser(blank).loadSettings().solo,'speed');
const first=state(P);
assert.equal(P.recordGame(first,[0]),true);
assert.equal(P.recordGame(first,[0]),false,'same match is not counted twice');
P=browser(blank);
assert.equal(P.recordGame(first,[0]),false,'same match remains deduplicated after reload');
let r=P.records();
assert.equal(r.profiles.Alex.games,1);assert.equal(r.profiles.Alex.wins,1);assert.equal(r.profiles.Alex.good,8);assert.equal(r.profiles.Alex.total,12);
assert.equal(r.profiles.Ana.games,1);assert.equal(r.profiles.Ana.wins,0);
assert.deepEqual(json(r.history[0].winners),['Alex']);assert.equal(r.history[0].players[1].score,7);
assert.equal(r.history[0].duration,12345);
const tied=state(P);tied.finishedAt+=100;
assert(P.recordGame(tied,[0,1]));
const solo=state(P,['Alex'],'clear');solo.solo='speed';solo.finishedAt+=200;
assert(P.recordGame(solo,[0]));
P=browser(blank);r=P.records();
assert.equal(r.profiles.Alex.games,3);assert.equal(r.profiles.Alex.wins,3);
assert.equal(r.profiles.Ana.games,2);assert.equal(r.profiles.Ana.wins,1);
assert.deepEqual(json(r.solo),[{name:'Alex',score:8,ms:12545,mode:'speed'}]);
assert.equal(r.history[0].mode,'clear');
assert.equal(r.history[1].mode,'quick');
assert.deepEqual(json(r.history[1].winners),['Alex','Ana']);
// Names with prototype-related spelling are data, not JS object keys with behavior.
const odd=state(P,['__proto__','constructor']);
assert(P.recordGame(odd,[0]));
assert.equal(P.records().profiles.__proto__.wins,1);assert.equal(P.records().profiles.constructor.games,1);
assert.equal({}.wins,undefined);
assert.equal(P.records().profiles.constructor.wins,0);
// Old stats and the suspended game are read but never erased or modified.
const saved=JSON.stringify({version:2,players:[{name:'Clara'},{name:'Roberto'}],seconds:20,mode:'classic',solo:'score',used:{}});
const oldStats=JSON.stringify({profiles:{Clara:{wins:3,good:30,total:50}},solo:[{name:'Clara',score:8200,ms:12000,mode:'score'}]});
const migrated=localStore({[OLD_STATE]:saved,[OLD_STATS]:oldStats});
let M=browser(migrated);assert.deepEqual(json(M.loadSettings().names).slice(0,2),['Clara','Roberto']);
assert.equal(M.loadSettings().seconds,20);assert.equal(M.records().profiles.Clara.wins,3);
const ms=state(M,['Clara','Roberto']);assert(M.recordGame(ms,[0]));
M=browser(migrated);
assert.equal(M.records().profiles.Clara.wins,4);assert.equal(M.records().profiles.Clara.good,38);
assert.equal(M.records().profiles.Clara.total,62);assert.equal(M.records().solo[0].score,8200);
assert.equal(migrated.getItem(OLD_STATE),saved);assert.equal(migrated.getItem(OLD_STATS),oldStats);
M.resetRecords();M=browser(migrated);assert.equal(Object.keys(M.records().profiles).length,0);
M.resetSettings();M=browser(migrated);assert.equal(M.loadSettings().names[0],'Jugador 1');
assert.equal(migrated.getItem(OLD_STATE),saved);
// Old pre-profile-completion saved game gets a stable ID.
const legacy=state(M,['Clara']);delete legacy.profileGameId;
assert(M.recordGame(legacy,[0]));assert.ok(legacy.profileGameId.startsWith('legacy-'));
const reloaded=json(legacy);delete reloaded.profileGameId;
assert.equal(browser(migrated).recordGame(reloaded,[0]),false);
// Corrupt storage falls back safely; invalid names, count and preferences won't crash.
const corrupt=localStore({[PREF]:'{bad',[REC]:'null'});
const C=browser(corrupt);assert.equal(C.loadSettings().count,2);
C.saveSettings({names:['\u0000','  '+('a'.repeat(30))+' ','<John>'],count:999,seconds:42,mode:'invalid'});
assert.equal(C.loadSettings().count,6);assert.equal(C.loadSettings().seconds,0);assert.equal(C.loadSettings().mode,'classic');
assert.equal(C.loadSettings().names[0],'Jugador 1');assert.equal(C.loadSettings().names[1].length,24);assert.equal(C.loadSettings().names[2],'<John>');
// SecurityError/storage denial: usable in-memory fallback, no crash, not falsely marked durable.
const denied=browser(null,true);
assert(denied.loadSettings());assert.equal(denied.storageAvailable(),false);
denied.saveSettings({count:2,names:['Local','Ana'],mode:'friends',seconds:0});assert.equal(denied.loadSettings().names[0],'Local');
assert(denied.recordGame(state(denied,['Local']),[0]));assert.equal(denied.records().profiles.Local.wins,1);
const quota=localStore();quota.setItem=()=>{throw new Error('QuotaExceeded');};
const Q=browser(quota);Q.saveSettings({count:2,names:['Fallback'],mode:'classic',seconds:30});assert.equal(Q.storageAvailable(),false);
assert.equal(Q.loadSettings().names[0],'Fallback');assert(Q.recordGame(state(Q,['Fallback']),[0]));
assert.equal(Q.records().history.length,1);
// Bounded storage; aggregate stats retain total counts beyond the history list.
const capped=browser(localStore());
for(let i=0;i<103;i++){const g=state(capped,['Uno']);g.finishedAt+=i;assert(capped.recordGame(g,[0]));}
assert.equal(capped.records().history.length,100);assert.equal(capped.records().profiles.Uno.games,103);
// Board theme and six independent token-theme slots survive reloads and older writes.
const themed=localStore({[PREF]:JSON.stringify({version:1,count:6,names:['Alex','Ana','Clara','Roberto','Luna','Marta'],mode:'classic',seconds:30,solo:'score'})});
let T=browser(themed);assert.equal(T.loadSettings().boardTheme,'classic');assert.deepEqual(json(T.loadSettings().tokenThemes),Array(6).fill('classic'));
let ts=T.loadSettings();ts.boardTheme='warhammer';ts.tokenThemes=['marvel','cats','sylvanian','classic','festive','marvel'];T.saveSettings(ts);
T=browser(themed);assert.equal(T.loadSettings().boardTheme,'warhammer');assert.deepEqual(json(T.loadSettings().tokenThemes),['marvel','cats','sylvanian','classic','festive','marvel']);
T.saveSettings({names:T.loadSettings().names,count:1,mode:'clear',seconds:20,solo:'speed'});
T=browser(themed);assert.equal(T.loadSettings().count,6);assert.equal(T.loadSettings().boardTheme,'warhammer');
assert.deepEqual(json(T.loadSettings().tokenThemes),['marvel','cats','sylvanian','classic','festive','marvel']);
ts=T.loadSettings();ts.boardTheme='festive';ts.tokenThemes=['cats'];T.saveSettings(ts);
assert.deepEqual(json(browser(themed).loadSettings().tokenThemes),['cats','cats','sylvanian','classic','festive','marvel']);
T=browser(themed);ts=T.loadSettings();ts.boardTheme='../../evil';ts.tokenThemes=['bad',null,{},'MARVEL','classic','sylvanian','marvel'];T.saveSettings(ts);
assert.equal(browser(themed).loadSettings().boardTheme,'classic');assert.deepEqual(json(browser(themed).loadSettings().tokenThemes),['classic','classic','classic','classic','classic','sylvanian']);
const legacyTheme=localStore({[OLD_STATE]:JSON.stringify({players:[{name:'Clara',theme:'cats'},{name:'Roberto',theme:'marvel'},{name:'Ana',theme:'unknown'}],boardTheme:'sylvanian',mode:'friends',seconds:20,solo:'score'}),[OLD_STATS]:oldStats});
const LT=browser(legacyTheme);assert.equal(LT.loadSettings().boardTheme,'sylvanian');assert.deepEqual(json(LT.loadSettings().tokenThemes),['cats','marvel','classic','classic','classic','classic']);assert.equal(LT.records().profiles.Clara.wins,3);
LT.saveSettings(LT.loadSettings());assert.equal(browser(legacyTheme).loadSettings().boardTheme,'sylvanian');assert.equal(LT.records().profiles.Clara.wins,3);
LT.resetSettings();assert.equal(browser(legacyTheme).loadSettings().boardTheme,'classic');assert.deepEqual(json(browser(legacyTheme).loadSettings().tokenThemes),Array(6).fill('classic'));assert.equal(LT.records().profiles.Clara.wins,3);
console.log('OK: roster/preferences, themes and legacy migration, reload, profile stats, ties, solo records, idempotency, history limits, storage denial.');
