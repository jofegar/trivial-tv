/* Local player roster, settings, statistics and match history.
   No server/account: data remains in this browser (including a TV browser). */
(function(root,factory){
 'use strict';
 var api=factory(root);
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.TriviaProfiles=api;
})(typeof window!=='undefined'?window:typeof globalThis!=='undefined'?globalThis:this,function(root){
 'use strict';
 var SETTINGS='trivial-tv-settings-v1',
     RECORDS='trivial-tv-profiles-v1',
     OLD_RECORDS='trivial-tv-records-v2',
     OLD_GAME='trivial-tv-v2',
     MAX_HISTORY=100, MAX_IDS=600, MAX_SOLO=100,
     MODES=['classic','friends','clear','quick'],
     TIMES=[0,20,30,60],
     BOARD_THEMES=['classic','festive','sylvanian','marvel','warhammer'],
     TOKEN_THEMES=['classic','marvel','cats','sylvanian','festive'],
     memory={}, dirty={}, available=true, idCounter=0;
 function own(o,k){return o!=null&&Object.prototype.hasOwnProperty.call(o,k);}
 function validObj(o){return o&&typeof o==='object'&&!Array.isArray(o);}
 function arr(a){return Array.isArray(a)?a:[];}
 function int(v,def,max){
  var n=typeof v==='number'?v:Number(v);
  return isFinite(n)&&n>=0?Math.min(max==null?9007199254740991:max,Math.floor(n)):def;
 }
 function clampCount(v){
  var n=int(v,2,6);return n<1?2:n;
 }
 function defaultName(i){return 'Jugador '+(i+1);}
 function name(v,i){
  return typeof v==='string'?(v.replace(/[\u0000-\u001f\u007f]/g,'').trim().slice(0,24)||defaultName(i)):defaultName(i);
 }
 function clone(x){return JSON.parse(JSON.stringify(x));}
 function storage(){
  try{return root.localStorage||null;}catch(e){available=false;return null;}
 }
 function read(key){
  // If writing was denied, don't lose this session's fallback on later reads.
  if(dirty[key])return own(memory,key)?clone(memory[key]):null;
  var st=storage();
  if(!st){available=false;return own(memory,key)?clone(memory[key]):null;}
  var raw;
  try{raw=st.getItem(key);}catch(e){available=false;return own(memory,key)?clone(memory[key]):null;}
  if(raw===null)return null;
  try{var value=JSON.parse(raw);memory[key]=value;return clone(value);}
  catch(e){return own(memory,key)?clone(memory[key]):null;}
 }
 function write(key,v){
  memory[key]=clone(v);
  var st=storage();
  if(!st){available=false;dirty[key]=true;return false;}
  try{st.setItem(key,JSON.stringify(v));delete dirty[key];available=true;return true;}
  catch(e){available=false;dirty[key]=true;return false;}
 }
 function emptyRecords(){
  return {version:1,profiles:Object.create(null),solo:[],history:[],completed:[]};
 }
 function profilesFrom(value){
  var out=Object.create(null);
  if(!validObj(value))return out;
  Object.keys(value).forEach(function(n){
   if(!validObj(value[n]))return;
   var x=value[n],nn=name(n,0),total=int(x.total,0),good=Math.min(total,int(x.good,0)),wins=int(x.wins,0);
   var a=out[nn]||{games:0,wins:0,good:0,total:0};
   a.wins+=wins;a.games+=Math.max(wins,int(x.games,0));a.good+=good;a.total+=total;
   out[nn]=a;
  });
  return out;
 }
 function soloFrom(value){
  return arr(value).filter(function(x){return validObj(x)&&typeof x.name==='string'&&['score','speed'].indexOf(x.mode)>=0;}).map(function(x){
   return {name:name(x.name,0),score:int(x.score,0),ms:int(x.ms,0),mode:x.mode};
  }).slice(-MAX_SOLO);
 }
 function playerResult(x,i){
  if(!validObj(x))x={};
  var total=int(x.total,0),good=Math.min(total,int(x.good,0));
  return {name:name(x.name,i),score:int(x.score,0),good:good,total:total,won:x.won===true,pieces:int(x.pieces,0,6)};
 }
 function historyFrom(value){
  return arr(value).filter(function(x){return validObj(x)&&typeof x.id==='string'&&MODES.indexOf(x.mode)>=0&&Array.isArray(x.players)&&x.players.length>0;}).map(function(x){
   return {id:x.id.slice(0,200),date:int(x.date,0),duration:int(x.duration,0),mode:x.mode,
    players:x.players.slice(0,6).map(playerResult),
    winners:arr(x.winners).filter(function(n){return typeof n==='string';}).slice(0,6).map(function(n,i){return name(n,i);})};
  }).sort(function(a,b){return b.date-a.date;}).slice(0,MAX_HISTORY);
 }
 function records(){
  var raw=read(RECORDS),r=emptyRecords();
  if(validObj(raw)&&raw.version===1){
   r.profiles=profilesFrom(raw.profiles);r.solo=soloFrom(raw.solo);r.history=historyFrom(raw.history);
   r.completed=arr(raw.completed).filter(function(x,i,a){return typeof x==='string'&&x.length<=200&&a.indexOf(x)===i;}).slice(-MAX_IDS);
   // History also serves as a durable backup deduplication index.
   r.history.forEach(function(h){if(r.completed.indexOf(h.id)<0)r.completed.push(h.id);});
   r.completed=r.completed.slice(-MAX_IDS);
   return r;
  }
  // Existing v2 records didn't store participation counts. Use wins as a lower
  // bound: don't invent played games or history based on unrecorded old data.
  var old=read(OLD_RECORDS);
  if(validObj(old)){r.profiles=profilesFrom(old.profiles);r.solo=soloFrom(old.solo);}
  return r;
 }
 function theme(value,allowed){return typeof value==='string'&&allowed.indexOf(value)>=0?value:'classic';}
 function settingsFrom(raw,priorCount){
  raw=validObj(raw)?raw:{};
  var mode=MODES.indexOf(raw.mode)>=0?raw.mode:'classic',names=arr(raw.names),themes=arr(raw.tokenThemes);
  var count=clampCount(raw.count);
  if(mode==='clear'&&priorCount!=null)count=clampCount(priorCount);
  if(mode==='friends'&&count<2)count=2;
  var seconds=int(raw.seconds,0);
  return {count:count,names:Array.from({length:6},function(_,i){return name(names[i],i);}),
   seconds:TIMES.indexOf(seconds)>=0?seconds:0,mode:mode,solo:raw.solo==='speed'?'speed':'score',
   boardTheme:theme(raw.boardTheme,BOARD_THEMES),tokenThemes:Array.from({length:6},function(_,i){return theme(themes[i],TOKEN_THEMES);})};
 }
 function loadSettings(){
  var raw=read(SETTINGS);
  if(validObj(raw)&&raw.version===1)return settingsFrom(raw);
  var game=read(OLD_GAME), legacy=validObj(game)&&Array.isArray(game.players)&&game.players.length>0;
  if(legacy){
   var players=game.players.slice(0,6);
   return settingsFrom({count:players.length,names:players.map(function(p){return validObj(p)?p.name:null;}),seconds:game.seconds,mode:game.mode,solo:game.solo,boardTheme:game.boardTheme,tokenThemes:players.map(function(p){return validObj(p)?p.theme:null;})});
  }
  // Previous completed games may have familiar profile names even if there is
  // no resume file left; restore those names instead of always defaulting.
  var oldNames=Object.keys(records().profiles).slice(0,6);
  return settingsFrom({count:oldNames.length||2,names:oldNames,seconds:0,mode:'classic',solo:'score'});
 }
 function saveSettings(settings){
  var before=loadSettings(),raw=validObj(settings)?settings:{},merged={};
  Object.keys(raw).forEach(function(k){if(k!=='__proto__')merged[k]=raw[k];});
  // Older settings callers and solo/short rosters must not erase unused slots.
  if(!own(raw,'boardTheme'))merged.boardTheme=before.boardTheme;
  if(!own(raw,'tokenThemes'))merged.tokenThemes=before.tokenThemes;
  else if(Array.isArray(raw.tokenThemes))merged.tokenThemes=Array.from({length:6},function(_,i){return own(raw.tokenThemes,i)?raw.tokenThemes[i]:before.tokenThemes[i];});
  var clean=settingsFrom(merged,before.count);
  write(SETTINGS,{version:1,count:clean.count,names:clean.names,seconds:clean.seconds,mode:clean.mode,solo:clean.solo,boardTheme:clean.boardTheme,tokenThemes:clean.tokenThemes});
  return clean;
 }
 function newGameId(){
  try{if(root.crypto&&typeof root.crypto.randomUUID==='function')return root.crypto.randomUUID();}catch(e){}
  return 'match-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,12)+'-'+(++idCounter).toString(36);
 }
 function playerTotal(p,key){return arr(p[key]).reduce(function(a,n){return a+int(n,0);},0);}
 function legacyId(state){
  var str=String(state.startedAt)+'|'+String(state.mode)+'|'+arr(state.players).map(function(p){return p&&p.name;}).join('|');
  var h=2166136261;
  for(var i=0;i<str.length;i++){h^=str.charCodeAt(i);h=Math.imul(h,16777619);}
  return 'legacy-'+(h>>>0).toString(36);
 }
 function recordGame(state,ids){
  if(!validObj(state)||!Array.isArray(state.players)||!state.players.length||MODES.indexOf(state.mode)<0)return false;
  var id=typeof state.profileGameId==='string'&&state.profileGameId.length&&state.profileGameId.length<=200?state.profileGameId:legacyId(state);
  var r=records();
  if(state.recorded||r.completed.indexOf(id)>=0)return false;
  state.profileGameId=id;
  var winners=arr(ids),end=int(state.finishedAt,Date.now()),start=int(state.startedAt,end),duration=Math.max(0,end-start);
  var results=state.players.slice(0,6).map(function(p,i){
   p=validObj(p)?p:{};
   var result=playerResult({name:p.name,score:p.score,total:playerTotal(p,'attempts'),good:playerTotal(p,'correct'),pieces:arr(p.pieces).length,won:winners.indexOf(i)>=0},i);
   var old=r.profiles[result.name]||{games:0,wins:0,good:0,total:0};
   old.games++;if(result.won)old.wins++;old.good+=result.good;old.total+=result.total;
   r.profiles[result.name]=old;
   return result;
  });
  if(state.mode==='clear'){
   var p=results[0];
   r.solo.push({name:p.name,score:p.score,ms:duration,mode:state.solo==='speed'?'speed':'score'});
   r.solo=r.solo.slice(-MAX_SOLO);
  }
  r.history.unshift({id:id,date:end,duration:duration,mode:state.mode,players:results,winners:results.filter(function(p){return p.won;}).map(function(p){return p.name;})});
  r.history=r.history.slice(0,MAX_HISTORY);
  r.completed.push(id);r.completed=r.completed.slice(-MAX_IDS);
  write(RECORDS,r);
  return true;
 }
 function storageAvailable(){
  if(!available)return false;
  var st=storage();if(!st)return false;
  try{return typeof st.getItem==='function'&&typeof st.setItem==='function';}catch(e){return false;}
 }
 // There is deliberately no automatic reset or migration deletion. Old saves
 // and records remain intact. Statistics can be cleared only by a user action.
 function resetRecords(){
  // Store an empty v1 snapshot; otherwise old v2 stats would be imported again.
  return write(RECORDS,emptyRecords());
 }
 function resetSettings(){
  var defaults=settingsFrom({});
  return write(SETTINGS,{version:1,count:defaults.count,names:defaults.names,seconds:0,mode:'classic',solo:'score',boardTheme:defaults.boardTheme,tokenThemes:defaults.tokenThemes});
 }
 return {loadSettings:loadSettings,saveSettings:saveSettings,newGameId:newGameId,
  recordGame:recordGame,records:records,storageAvailable:storageAvailable,
  resetRecords:resetRecords,resetSettings:resetSettings};
});
