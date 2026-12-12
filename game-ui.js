'use strict';
const E=window.NightCageEngine, C=['🟡','🟣','🔴','🔵'], N=['เหลือง','ม่วง','แดง','ฟ้า'];
let state,selected=14,selectedRotation=0,manualPreviewRotation=0,manualPreviewType='',setupPanelOpen=false,undos=[],loadDecisionPending=false,loadBackupRaw=null,loadBackupKey=null;
try{undos=JSON.parse(localStorage.getItem('tnc-original-undo'))||[]}catch(e){undos=[]}
const savedRaw=localStorage.getItem('tnc-original-v3');
if(savedRaw){try{state=JSON.parse(savedRaw)}catch(e){loadDecisionPending=true;loadBackupRaw=savedRaw}}
if(!loadDecisionPending&&state&&(state.version!==3||!Array.isArray(state.board)||state.board.length!==36)){loadDecisionPending=true;loadBackupRaw=savedRaw}
if(loadDecisionPending){loadBackupKey='tnc-original-backup-'+Date.now();try{localStorage.setItem(loadBackupKey,loadBackupRaw)}catch(e){}}
if(!state||loadDecisionPending)state=E.fresh();
if(state.ui){selected=state.ui.selected??14;selectedRotation=state.ui.selectedRotation||0;delete state.ui}
if(state.pendingManualDraw){const opts=state.pendingManualDraw.options||[{index:state.pendingManualDraw.index,dir:state.pendingManualDraw.dir}];if(!opts.some(o=>o.index===selected))selected=opts[0]?.index??state.pendingManualDraw.index;manualPreviewRotation=0}
function save(){if(loadDecisionPending)return;state.ui={selected,selectedRotation};try{localStorage.setItem('tnc-original-v3',JSON.stringify(state));localStorage.setItem('tnc-original-undo',JSON.stringify(undos.slice(-30)))}catch(e){const el=document.getElementById('bootError');el.style.display='block';el.textContent='บันทึกอัตโนมัติไม่สำเร็จ: '+e.message+' · สถานะเกมยังอยู่ในหน่วยความจำ'}}
function startNewGameAfterBackup(){loadDecisionPending=false;state=E.fresh(Math.random,state.controllers||1);state.sessionStarted=true;undos=[];selected=14;selectedRotation=0;save();render();say('เริ่มเกมใหม่แล้ว · ไฟล์สำรองเดิมยังเก็บไว้')}
function downloadBackup(){if(!loadBackupRaw){say('ไม่พบข้อมูลสำรองในหน่วยความจำ');return}const a=document.createElement('a');a.href='data:application/json;charset=utf-8,'+encodeURIComponent(loadBackupRaw);a.download='tnc-original-backup.json';a.click()}
function snap(){undos.push(E.clone(state));if(undos.length>30)undos.shift()}
function say(t){document.getElementById('message').textContent=t}
function current(){return state.turn%4}
function askBlock(p,m){if(state.nerve[p]<=0)return false;const name='Prisoner '+(p+1)+' สี'+N[p],nerve=state.nerve[p],prompt='เหตุการณ์ Wax Eater โจมตี\\n'+name+' ถูกโจมตีจาก Wax Eater ที่ช่อง '+E.label(m)+'\\n\\n'+name+' มี Nerve '+nerve+' อัน\\n\\nกด ตกลง = ใช้ Nerve 1 อัน ลดจำนวนไพ่ที่ต้องทิ้งจาก 3 เหลือ 1 ใบ\\nกด ยกเลิก = ไม่ใช้ Nerve และต้องทิ้ง 3 ใบ\\n\\nต้องการใช้ Nerve ป้องกันหรือไม่?';say(name+' ถูก Wax Eater โจมตี · กำลังรอเลือกว่าจะใช้ Nerve หรือไม่');const use=confirm(prompt);const decision=name+(use?' ใช้ Nerve 1 · ทิ้ง 1 ใบ':' ไม่ใช้ Nerve · ทิ้ง 3 ใบ');state.log.unshift(decision);if(state.log.length>100)state.log.length=100;say(decision);return use}
function tileSvg(t){
 const dirs=E.exits(t),type=t.type||'straight';
 const gold='#d8bd87',light='#f2dfb7',dark='#090909';
 let x='<svg viewBox="0 0 100 100" role="img" aria-label="'+type+' tile" xmlns="http://www.w3.org/2000/svg"><defs><radialGradient id="stone" cx="50%" cy="42%" r="75%"><stop offset="0" stop-color="#29231c"/><stop offset=".7" stop-color="#100f0e"/><stop offset="1" stop-color="#050505"/></radialGradient><linearGradient id="pathGold" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#ffffff"/><stop offset=".45" stop-color="#e9edf2"/><stop offset="1" stop-color="#aeb8c5"/></linearGradient><filter id="glow"><feGaussianBlur stdDeviation="2.2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs><rect x="1" y="1" width="98" height="98" rx="8" fill="url(#stone)" stroke="#765d3b" stroke-width="1.6"/><path d="M5 15L18 7 26 12 38 5M95 84L82 93 74 87 62 96M8 78L15 69M92 20L85 31" fill="none" stroke="#b99a68" stroke-opacity=".32" stroke-width="1.2"/>';
 if(type==='start'){
   x+='<circle cx="50" cy="50" r="42" fill="#0b0b0a" stroke="#b99b69" stroke-width="3"/><circle cx="50" cy="50" r="34" fill="#17130f" stroke="#e2c58e" stroke-width="1.5"/>';
 }
 const pathData={0:'M50 50 C50 36 50 23 50 2',1:'M50 50 C64 50 77 50 98 50',2:'M50 50 C50 64 50 77 50 98',3:'M50 50 C36 50 23 50 2 50'};
 dirs.forEach(d=>{const p=pathData[d];x+='<path d="'+p+'" fill="none" stroke="#080706" stroke-width="22" stroke-linecap="square"/><path d="'+p+'" fill="none" stroke="url(#pathGold)" stroke-width="16" stroke-linecap="square"/><path d="'+p+'" fill="none" stroke="#fff0cf" stroke-opacity=".55" stroke-width="1.7" stroke-dasharray="2 5"/>'});
 if(type!=='start')x+='<circle cx="50" cy="50" r="14" fill="#0a0908" stroke="#b89a69" stroke-width="2"/>';
 if(type==='gate'){
   x+='<path d="M36 58V43a14 14 0 0 1 28 0v15M32 58H68M40 58V45a10 10 0 0 1 20 0v13" fill="none" stroke="'+light+'" stroke-width="3"/><circle cx="57" cy="49" r="2" fill="'+gold+'"/>';
 }else if(type==='key'){
   x+='<circle cx="44" cy="43" r="8" fill="none" stroke="'+light+'" stroke-width="4"/><path d="M50 49L65 64M60 59L65 54M64 64L69 59" fill="none" stroke="'+gold+'" stroke-width="4" stroke-linecap="round"/>';
 }else if(type==='wax'){
   x+='<path d="M50 30C39 38 35 46 39 54L32 62 43 61 50 70 57 61 68 62 61 54C65 45 60 37 50 30Z" fill="#17100f" stroke="#c89a70" stroke-width="2"/><path d="M43 48L47 51M57 48L53 51M45 59L55 59" stroke="#e6c99a" stroke-width="2" stroke-linecap="round"/><path d="M28 38L19 31M72 38L81 31M27 68L18 75M73 68L82 75" stroke="#9b7750" stroke-width="2"/>';
 }else if(type==='pit'){
   x+='<circle cx="50" cy="50" r="20" fill="#020202" stroke="#9a7a4c" stroke-width="3"/><circle cx="50" cy="50" r="12" fill="#000" stroke="#3d3021" stroke-width="2"/><path d="M35 39L43 45M65 39L57 45M35 61L43 55M65 61L57 55" stroke="#c3a477" stroke-width="2"/>';
 }else if(type==='keyCollected'){
   x+='<path d="M38 50L47 59 65 39" fill="none" stroke="'+light+'" stroke-width="5" stroke-linecap="round"/>';
 }else if(type==='start'){
   x+='<circle cx="50" cy="50" r="8" fill="'+gold+'" stroke="'+light+'" stroke-width="2"/><path d="M50 35V42M50 58V65M35 50H42M58 50H65" stroke="'+light+'" stroke-width="2"/>';
 }else if(type==='straight'){
   x+='<circle cx="50" cy="50" r="13" fill="#17120d" stroke="'+gold+'" stroke-width="2"/><path d="M50 39L53 47 61 50 53 53 50 61 47 53 39 50 47 47Z" fill="'+light+'" stroke="'+gold+'" stroke-width="1.5"/><circle cx="50" cy="50" r="3" fill="'+gold+'"/>';
 }else if(type==='tee'){
   x+='<circle cx="50" cy="50" r="14" fill="#17120d" stroke="'+gold+'" stroke-width="2"/><path d="M50 39V50M39 50H61M43 57L50 50 57 57" fill="none" stroke="'+light+'" stroke-width="3" stroke-linecap="round"/><circle cx="50" cy="50" r="4" fill="'+gold+'"/>';
 }else if(type==='cross'){
   x+='<circle cx="50" cy="50" r="17" fill="#17120d" stroke="'+gold+'" stroke-width="2"/><path d="M50 34L54 46 66 50 54 54 50 66 46 54 34 50 46 46Z" fill="'+light+'" stroke="'+gold+'" stroke-width="1.5"/><circle cx="50" cy="50" r="4" fill="'+gold+'"/>';
 }else{
   x+='<circle cx="50" cy="50" r="5" fill="'+gold+'"/>';
 }
 if(t.crumbling)x+='<path d="M13 14L25 24 19 35M87 14L75 24 81 35M13 86L25 76 19 65M87 86L75 76 81 65M48 5L44 17 53 22" stroke="#d9a45c" stroke-width="2.4" fill="none"/>';
 return x+'</svg>';
}

function renderTileReference(){
 const host=document.getElementById('tileReferenceGrid');if(!host)return;
 const tiles=[['start','Start Tile',4],['gate','Gate',4],['key','Key',6],['straight','Straight',10],['tee','T-Bend',32],['cross','Crossroads',14],['wax','Wax Eater',12]];
 host.innerHTML=tiles.map(([type,name,count])=>'<div class="tile-reference-card"><div class="tile-reference-art">'+tileSvg({...E.makeTile(type,'REFERENCE',false),rot:0,crumbling:false})+'</div><b>'+name+'</b><small>'+count+' ใบ</small></div>').join('');
}

function prisonerTokenSvg(j){
 const fills=['#e6b83d','#a88bd2','#c65e5d','#6394cb'],fill=fills[j]||'#c6b28a';
 return '<span class="piece prisoner-token p'+j+'" aria-label="Prisoner '+(j+1)+'"><svg viewBox="0 0 48 52" aria-hidden="true"><path d="M5 45C7 31 11 25 17 22L13 14 18 5 30 5 35 14 31 22C38 26 42 34 43 45Z" fill="'+fill+'" stroke="#f7e4bd" stroke-width="2"/><path d="M13 17C13 7 20 2 25 2S37 8 35 18L30 27H18Z" fill="#17120f" stroke="'+fill+'" stroke-width="2"/><path d="M19 20Q24 15 29 20L28 28H20Z" fill="#080808"/><path d="M10 42Q24 34 38 42" fill="none" stroke="#fff0cf" stroke-opacity=".55" stroke-width="2"/></svg><b>'+(j+1)+'</b></span>';
}
function legal(){
 const who=current();
 if(loadDecisionPending)return [];
 if(state.pendingManualDraw){const opts=state.pendingManualDraw.options||[{index:state.pendingManualDraw.index,dir:state.pendingManualDraw.dir}];return opts.map(o=>o.index)}
 if(state.phase==='setup')return state.board.map((t,i)=>!t?i:null).filter(i=>i!==null);
 if(state.phase==='flicker'){const free=state.board.map((t,i)=>t&&!state.players.includes(i)?i:null).filter(i=>i!==null);return free.length?free:state.board.map((t,i)=>t?i:null).filter(i=>i!==null)}
 if(state.pendingScramble)return E.scrambleOptions(state);
 if(state.pendingReplacement)return state.pendingReplacement.candidates;
 if(state.pendingFall&&state.pendingFall.prisoner===who&&state.pendingFall.axis!==null&&state.pendingFall.readyTurnSerial<=state.turnSerial)return E.landingSpaces(state);
 if(state.phase==='play'&&state.players[who]!=null){if(state.turnAction&&!state.moveAgainArmed)return [];const a=E.connectedMoves(state,who);const moves=state.lights[who]?a:a.concat(E.legalEmptyMoves(state,who));return moves.filter(i=>!(state.board[i]?.type==='wax'&&state.lights[who]&&state.nerve[who]<1))}
 return [];
}
function previewSelectedMove(){
 const panel=document.getElementById('decisionPreview'),body=document.getElementById('decisionPreviewBody');
 if(!panel||!body)return;
 const who=current(),from=state.players[who],dest=selected;
 const canPreview=state.phase==='play'&&!state.gameStatus&&!state.pendingManualDraw&&!state.pendingScramble&&!state.pendingReplacement&&from!==null&&legal().includes(dest);
 if(!canPreview){panel.style.display='none';return}
 panel.style.display='block';
 const tile=state.board[dest],charge=tile?.type==='wax'&&state.lights[who],items=[];
 items.push('<b>ก่อนเดิน:</b> '+E.label(from)+' → '+E.label(dest));
 if(!tile&&!state.lights[who]){items.push('ช่องนี้ว่าง · LIGHTS OUT จะต้องจั่วไทล์จริงมาวางที่ช่องนี้');items.push('<b>ผลหลังเปิดไทล์ยังไม่แน่นอน</b> จนกว่าคุณจะบอกชนิดไทล์ที่จั่วได้');body.innerHTML=items.join('<br>');return}
 if(tile?.type==='wax'&&state.lights[who]){items.push('<b>พบ Wax Eater:</b> ต้องเลือก CHARGE และใช้ Nerve 1 ก่อนเดินเข้า');if(state.nerve[who]<1){items.push('Nerve ไม่พอ · เดินเข้าไม่ได้');body.innerHTML=items.join('<br>');return}}
 const sim=E.clone(state),before=sim.log.length,result=E.move(sim,dest,()=>0.37,()=>false,!!charge);
 if(!result.ok){items.push('ไม่สามารถเดินได้: '+result.error);body.innerHTML=items.join('<br>');return}
 const newLogs=sim.log.slice(0,Math.max(0,sim.log.length-before));
 if(sim.board[from]?.type==='pit')items.push('ช่องเดิม '+E.label(from)+' จะกลายเป็น Pit (เพราะเป็น Crumbling)');
 if(tile?.type==='key')items.push('จะเก็บ Key ที่ '+E.label(dest));
 if(tile?.type==='wax'){items.push('<b>อสูรโจมตี:</b> ระบบคำนวณแนวโจมตีและผลต่อ Prisoner จากกระดานปัจจุบัน');const hits=newLogs.filter(x=>x.includes('ถูกโจมตี'));items.push(hits.length?hits.join('<br>'):'ยังไม่มีผู้เล่นอยู่ในแนวโจมตีที่เชื่อมถึง');items.push('Wax Eater จะเปลี่ยนเป็น Pit · จากนั้นต้อง SCRAMBLE ไปช่องติดกัน'+(charge?' หรือเลือก FALL ได้เพราะ CHARGE':''))}
 else{const hits=newLogs.filter(x=>x.includes('ถูกโจมตี'));if(hits.length)items.push('<b>ผลอสูร:</b> '+hits.join('<br>'));else items.push('ไม่มี Wax Eater โจมตีจากการเดินครั้งนี้');if(newLogs.some(x=>x.includes('LIGHTS OUT')))items.push('มี Prisoner ถูกทำให้ LIGHTS OUT')}
 if(result.falling)items.push('<b>ผลต่อ:</b> Prisoner จะตก Pit และต้องเลือกแนว Pit Jump');
 if(sim.pendingManualDraw)items.push('ระบบจะหยุดรอให้คุณบันทึกไทล์จริงที่ต้องเปิดต่อ');
 items.push('<small>นี่คือการจำลองจากสถานะกระดานปัจจุบัน ยังไม่เปลี่ยนเกมจริงจนกด MOVE</small>');body.innerHTML=items.join('<br>');
}
function setActionMode(mode){
 if(state.gameStatus||state.phase!=='play'||state.pendingPhysicalDraw||state.pendingManualDraw){say('รอ Game Master จัดการขั้นตอนปัจจุบันให้เสร็จก่อน');return}
 if(mode==='move'){say('MOVE · แตะช่องที่มีกรอบไฮไลต์บนกระดาน แล้วกดยืนยัน');document.getElementById('board').scrollIntoView({behavior:'smooth',block:'center'});return}
 if(mode==='charge'){say('CHARGE · เลือกช่อง Wax Eater ที่เชื่อมถึงได้ แล้วกดยืนยัน ระบบจะถามยืนยันการใช้ Nerve');document.getElementById('board').scrollIntoView({behavior:'smooth',block:'center'});return}
}
function pick(i){
 if(state.pendingManualDraw){
  const opts=state.pendingManualDraw.options||[{index:state.pendingManualDraw.index,dir:state.pendingManualDraw.dir}],target=opts.find(o=>o.index===i);
  if(!target){say('เลือกได้เฉพาะช่องว่างที่ Game Master ไฮไลต์ไว้');return}
  if(!manualPreviewType){selected=i;say('เลือกช่อง '+E.label(i)+' แล้ว · แตะเลือกรูปไพ่จริงด้านบนก่อน');render();return}
  const rots=E.orientations(manualPreviewType,target.dir);
  if(!rots.length){say('ไพ่ชนิดนี้วางในช่องนี้ไม่ได้');return}
  if(selected===i){
   let at=rots.indexOf(manualPreviewRotation);if(at<0)at=0;
   manualPreviewRotation=rots[(at+1)%rots.length];
   say('หมุน '+tileTypeName(manualPreviewType)+' ในช่อง '+E.label(i)+' · '+(manualPreviewRotation*90)+'°');
  }else{
   selected=i;manualPreviewRotation=rots[0];
   say('เลือกช่อง '+E.label(i)+' · แตะช่องเดิมอีกครั้งเพื่อหมุนไพ่ 90°');
  }
  render();return;
 }
 selected=i;render();
}
function startOriginalGame(){
 if(state.sessionStarted&&!confirm('เริ่มเกมใหม่และแทนที่เกมปัจจุบัน?'))return;
 const mode=document.getElementById('setupDeckMode')?.value||'standard';
 const fields=['key','wax','gate','straight','tee','cross'],counts={};
 for(const type of fields){const raw=document.getElementById('setupCount-'+type)?.value;counts[type]=mode==='standard'?({key:6,wax:12,gate:4,straight:10,tee:32,cross:14})[type]:Number(raw)}
 if(mode==='custom'){
  for(const type of fields){if(!Number.isInteger(counts[type])||counts[type]<0||counts[type]>200){say('จำนวน '+type+' ต้องเป็นเลขจำนวนเต็ม 0–200');return}}
  if(counts.tee<4||counts.cross<2||counts.straight<2){say('Custom Setup ต้องมี T-Bend อย่างน้อย 4, Crossroads 2 และ Straight 2 สำหรับ Opening Stack');return}
  if(Object.values(counts).reduce((a,b)=>a+b,0)===0){say('ต้องมีไพ่ในกองอย่างน้อย 1 ใบ');return}
 }
 const n=Number(document.getElementById('setupControllerCount')?.value||document.getElementById('controllerCount')?.value||state.controllers||1);
 const monsterFields=['wax-standard','wax-advanced','keeper','pitfiend','pathless','omens'],monsterCounts={};
 for(const type of monsterFields){const el=document.getElementById('setupCount-'+type),value=Number(el?.value);if(!Number.isInteger(value)||value<0||value>200){say('จำนวน '+type+' ต้องเป็นเลขจำนวนเต็ม 0–200');return}monsterCounts[type]=value}
 const setup={deckMode:mode,counts,monsterCounts};
 selectedRotation=0;manualPreviewType='';manualPreviewRotation=0;
 snap();state=E.fresh(Math.random,n,setup);state.sessionStarted=true;state.controllers=n;
 state.setupConfig={counts:{...counts},monsterCounts:{...monsterCounts},startTiles:4,boardSize:6,deckMode:mode};selected=14;setupPanelOpen=false;save();render();
 say('ตั้งค่าเกมเรียบร้อย · '+(mode==='custom'?'Custom Deck':'Standard Deck')+' · '+Object.values(counts).reduce((a,b)=>a+b,0)+' ใบ · ผู้เล่น '+n+' คน');
}
function apply(){
 if(state.pendingPhysicalDraw){say('หยิบไพ่จริงและบันทึกในช่องกองจั่วก่อน');return}
 if(loadDecisionPending){say('เลือกว่าจะเริ่มเกมใหม่หรือดาวน์โหลดข้อมูลสำรองก่อน');return}
 if(state.gameStatus){say('เกมจบแล้ว · เริ่มเกมใหม่เพื่อเล่นอีกครั้ง');return}
 if(state.pendingManualDraw){say('เลือกไทล์ที่จั่วจริงก่อน แล้วกดยืนยัน');return}
 const before=E.clone(state),undoSnapshot=undos.slice();let pushed=false;
 try{
  snap();pushed=true;let r=null;const who=current();
  if(state.phase==='setup'){r=E.startAt(state,selected,Math.random,askBlock,selectedRotation);selectedRotation=0}
  else if(state.pendingScramble)r=E.scramble(state,selected,Math.random,askBlock);
  else if(state.pendingReplacement)r=E.replaceWithWax(state,selected,Math.random,askBlock);
  else if(state.pendingFall&&state.pendingFall.prisoner===who&&state.pendingFall.axis!==null)r=E.land(state,selected,Math.random,askBlock);
  else if(state.phase==='flicker')r=E.removeForFlicker(state,selected);
  else if(state.phase==='play'){const charge=state.board[selected]?.type==='wax'&&state.lights[who];if(charge&&!confirm('CHARGE เข้า Wax Eater ใช้ Nerve 1 และรับการโจมตีทันที ยืนยันหรือไม่?')){state=before;undos.splice(0,undos.length,...undoSnapshot);render();return}r=E.move(state,selected,Math.random,askBlock,charge)}
  if(r&&!r.ok){state=before;undos.splice(0,undos.length,...undoSnapshot);say('⚠ '+r.error)}else say(state.log[0]||'ดำเนินการแล้ว');
  save();render();
 }catch(e){state=before;if(pushed)undos.splice(0,undos.length,...undoSnapshot);say('⚠ '+e.message);render()}
}
function stayTurn(){
 if(loadDecisionPending||state.pendingManualDraw||state.pendingPhysicalDraw){say('จัดการข้อมูลสำรองหรือบันทึกไพ่จริงที่หยิบก่อน');return}
 if(state.moveAgainArmed){say('Move Again ใช้ได้เฉพาะ MOVE');return}
 snap();const who=current();
 if(!state.lights[who]){if(!confirm('LIGHTS OUT: ใช้ Nerve 1 เพื่อ STAY หรือไม่?')){undos.pop();return}const a=E.spendNerve(state,'stay-lights-out');if(!a.ok){undos.pop();say(a.error);return}}
 const r=E.stay(state,Math.random,askBlock);if(!r.ok){undos.pop();say(r.error)}else say('STAY เสร็จแล้ว · ตรวจ Pit / Darkness / Nerve');save();render();
}
function nextTurn(){if(loadDecisionPending||state.pendingManualDraw||state.pendingPhysicalDraw){say('จัดการข้อมูลสำรองหรือบันทึกไพ่จริงที่หยิบก่อน');return}snap();const r=E.endTurn(state,Math.random,askBlock);if(!r.ok){undos.pop();say(r.error)}else say(r.flicker?'FINAL FLICKERS · เลือก Tile ที่มีแสง 1 แผ่น':'เริ่มเทิร์น '+N[current()]);save();render()}
function fallFromScramble(){if(state.pendingPhysicalDraw||state.pendingManualDraw){say('บันทึกไพ่จริงที่หยิบก่อน');return}snap();const r=E.fallFromScramble(state,Math.random,askBlock);if(!r.ok){undos.pop();say(r.error)}else say('เลือก FALL · Prisoner จะ LAND ในเทิร์นถัดไป');save();render()}
function chooseFallAxis(a){if(state.pendingPhysicalDraw||state.pendingManualDraw){say('บันทึกไพ่จริงที่หยิบก่อน');return}snap();const r=E.chooseFallAxis(state,a);if(!r.ok){undos.pop();say(r.error)}else say('เลือกแนว '+(a==='row'?'แถว':'คอลัมน์')+' แล้ว · LAND เมื่อถึงเทิร์นถัดไป');save();render()}
function moveAgain(){if(state.pendingPhysicalDraw||state.pendingManualDraw){say('บันทึกไพ่จริงที่หยิบก่อน');return}snap();const r=E.spendNerve(state,'move-again');if(!r.ok){undos.pop();say(r.error)}else say('ใช้ Nerve แล้ว · MOVE เพิ่มอีกครั้ง');save();render()}
function sustain(){if(state.pendingPhysicalDraw||state.pendingManualDraw){say('บันทึกไพ่จริงที่หยิบก่อน');return}snap();const r=E.sustain(state);if(!r.ok){undos.pop();say(r.error)}else say('SUSTAIN สำเร็จ · ข้าม Final Flickers รอบนี้');save();render()}
function passKey(){const a=Number(document.getElementById('keyFrom').value),b=Number(document.getElementById('keyTo').value);snap();const r=E.passKey(state,a,b);if(!r.ok){undos.pop();say(r.error)}else say('ส่ง Key สำเร็จ');save();render()}
function undo(){if(!undos.length){say('ไม่มีประวัติให้ย้อน');return}state=undos.pop();if(state.ui){selected=state.ui.selected??14;selectedRotation=state.ui.selectedRotation||0;delete state.ui}save();render()}
function resetGame(){startOriginalGame()}
function setControllerCount(v){state.controllers=Math.max(1,Math.min(4,Number(v)||1));state.playerNames=Array.from({length:state.controllers},(_,i)=>state.playerNames?.[i]||'Player '+(i+1));state.owners=state.controllers===1?[0,0,0,0]:state.controllers===2?[0,0,1,1]:state.controllers===3?[0,1,2,0]:[0,1,2,3];save();render()}
function assignOwner(i,v){state.owners[i]=Number(v);save();render()}
function changeNerve(){say('Nerve จะเพิ่มหรือลดอัตโนมัติตามการ STAY, Block, Charge และ Move Again')}
function toggleKey(){say('Key จะได้รับอัตโนมัติเมื่อ Prisoner เดินเข้า Key Tile')}
function toggleLight(){say('ระบบจัดการ LIGHTS OUT / RE-LIGHT อัตโนมัติ');render()}
function adjust(){say('คลังไทล์ถูกล็อกตาม Standard Setup')}
function chooseDraw(){
 if(loadDecisionPending)return;
 const type=manualPreviewType||document.getElementById('manualDrawType')?.value||'';
 if(state.pendingPhysicalDraw){
  if(!type){say('หยิบไพ่จากกองจริงก่อน แล้วเลือกชนิดไพ่ที่หยิบได้');return}
  const before=E.clone(state),undoSnapshot=undos.slice();snap();
  const r=E.resolvePhysicalDraw(state,type,Math.random,askBlock);
  if(!r.ok){state=before;undos.splice(0,undos.length,...undoSnapshot);say(r.error);save();render();return}
  manualPreviewType='';say('บันทึกไพ่จริง '+tileTypeName(type)+(r.remaining?' · เหลืออีก '+r.remaining+' แผ่น':'')+(r.pending?' · ยังมีรายการจั่วต่อ':''));
  save();render();return;
 }
 if(!state.pendingManualDraw){say('ตอนนี้ยังไม่มีรายการจั่ว · ระบบจะขอให้หยิบไพ่จริงเมื่อถึงจังหวะที่ต้องจั่ว');return}
 const opts=state.pendingManualDraw.options||[{index:state.pendingManualDraw.index,dir:state.pendingManualDraw.dir}];
 if(!type){say('หยิบไพ่จากกองจริงก่อน แล้วเลือกชนิดไพ่ที่หยิบได้');return}
 if(!opts.some(o=>o.index===selected)){say('เลือกช่องปลายทางที่ไฮไลต์ก่อน');return}
 const target=opts.find(o=>o.index===selected),validRotations=target?E.orientations(type,target.dir):[];
 if(!validRotations.includes(manualPreviewRotation))manualPreviewRotation=validRotations[0]??0;
 const before=E.clone(state),undoSnapshot=undos.slice();snap();
 const r=E.resolveManualDraw(state,type,{index:selected,rot:manualPreviewRotation},Math.random,askBlock);
 if(!r.ok){state=before;undos.splice(0,undos.length,...undoSnapshot);say(r.error);save();render();return}
 say('บันทึกไพ่จริง '+tileTypeName(type)+' ที่ '+E.label(r.placed)+' · หมุน '+(manualPreviewRotation*90)+'°');
 manualPreviewRotation=0;manualPreviewType='';save();render();
}
function manualDrawTypeChanged(){const type=document.getElementById('manualDrawType')?.value||'';manualPreviewType=type;if(state.pendingPhysicalDraw){render();return}const opts=state.pendingManualDraw?.options||[{index:state.pendingManualDraw?.index,dir:state.pendingManualDraw?.dir}];let target=opts.find(o=>o.index===selected);if(!target&&opts[0]){selected=opts[0].index;target=opts[0]}const rots=type&&target?E.orientations(type,target.dir):[];manualPreviewRotation=rots[0]??0;say(type?'เลือก '+tileTypeName(type)+' แล้ว · แตะช่องว่างบนกระดานเพื่อวาง และแตะช่องเดิมเพื่อหมุน':'เลือกชนิดไพ่ที่หยิบได้จริง');render();const board=document.getElementById('board');if(type&&state.pendingManualDraw&&typeof board?.scrollIntoView==='function')board.scrollIntoView({behavior:'smooth',block:'center'})}
function tileTypeName(type){return ({key:'Key',wax:'Wax Eater',gate:'Gate',straight:'Straight',tee:'T-Bend',cross:'Crossroads'})[type]||type}
function physicalTilePreview(type,rotation){
 const actual=state.drawPile.find(t=>t.type===type);
 const tile=actual?E.clone(actual):E.makeTile(type,'PREVIEW',false);
 tile.rot=rotation||0;
 return tileSvg(tile);
}
function selectManualDrawCard(type){const el=document.getElementById('manualDrawType');if(!el)return;el.value=type;manualDrawTypeChanged()}
function updateManualDraw(){const el=document.getElementById('manualDrawType');if(!el)return;const counts={};state.drawPile.forEach(t=>counts[t.type]=(counts[t.type]||0)+1);const labels=[['key','Key'],['wax','Wax Eater'],['gate','Gate'],['straight','Straight'],['tee','T-Bend'],['cross','Crossroads']];const selectedType=(state.pendingManualDraw||state.pendingPhysicalDraw)?manualPreviewType:(manualPreviewType||state.manualDrawType||'');el.innerHTML='<option value="">เลือกชนิดไพ่ที่หยิบจริง</option>'+labels.map(([v,n])=>'<option value="'+v+'" '+(selectedType===v?'selected':'')+' '+(!(counts[v]||0)?'disabled':'')+'>'+n+' · '+(counts[v]||0)+' เหลือ</option>').join('');const cards=document.getElementById('manualDrawCards');if(cards){cards.innerHTML=labels.map(([v,n])=>{const count=counts[v]||0,disabled=count===0,active=selectedType===v,art=physicalTilePreview(v,0);return '<button type="button" class="draw-card'+(active?' active':'')+'" onclick="selectManualDrawCard(\''+v+'\')" '+(disabled?'disabled':'')+' aria-pressed="'+active+'"><span class="draw-card-art">'+art+'</span><span class="draw-card-name">'+n+'</span><span class="draw-card-count">'+count+' เหลือ</span></button>'}).join('')};const waitingPlacement=!!state.pendingManualDraw,waitingPhysical=!!state.pendingPhysicalDraw;const panel=document.getElementById('manualDrawControls');if(panel)panel.style.display=(waitingPlacement||waitingPhysical)?'block':'none';const chooser=document.getElementById('manualDrawChooser');if(chooser)chooser.style.display=(waitingPlacement||waitingPhysical)?'block':'none';const placementPanel=document.getElementById('manualDrawPlacementPanel');if(placementPanel)placementPanel.style.display=(waitingPlacement||waitingPhysical)?'block':'none';const orientationRow=document.getElementById('manualDrawPreview')?.parentElement;if(orientationRow)orientationRow.style.display=waitingPlacement?'flex':'none';const preview=document.getElementById('manualDrawPreview');const angle=document.getElementById('manualDrawAngle');if(preview){const target=(state.pendingManualDraw?.options||[]).find(o=>o.index===selected);preview.innerHTML=waitingPlacement&&selectedType&&target?physicalTilePreview(selectedType,manualPreviewRotation):'<div class="muted" style="font-size:12px;padding-top:25px">ตัวอย่างไพ่</div>'}if(angle)angle.textContent=(manualPreviewRotation*90)+'°';const placementHint=document.getElementById('manualDrawPlacementHint');if(placementHint)placementHint.style.display=state.pendingManualDraw?'block':'none';const hint=document.getElementById('physicalDrawHint');if(hint){if(state.pendingPhysicalDraw){const q=state.pendingPhysicalDraw.queue||[],req=q[0];hint.textContent='หยิบไพ่จริง 1 แผ่นจากกองจั่ว · '+(req?.reason||'บันทึกไพ่ที่หยิบ')+(q.length>1?' · คิวทั้งหมด '+q.length+' แผ่น':'')+' · เลือกรูปไพ่ให้ตรงกับแผ่นจริงแล้วกดยืนยัน';hint.style.display='block'}else if(state.pendingManualDraw){hint.textContent='หยิบไพ่จริง 1 แผ่น · เลือกรูปไพ่ ตำแหน่ง และทิศทางก่อนยืนยัน';hint.style.display='block'}else hint.style.display='none'}const confirm=document.getElementById('manualDrawConfirmButton');if(confirm)confirm.textContent=state.pendingPhysicalDraw?'ยืนยันไพ่จริงที่หยิบได้':'ยืนยันไพ่จริงและตำแหน่งวาง'}
function drawNextTile(){say('เมื่อระบบขอจั่ว ให้หยิบจากกองจริงแล้วบันทึกชนิดไพ่ที่หยิบได้')}
function choose(){render()}
function rotateManual(direction){if(!state.pendingManualDraw){say('ตอนนี้ไม่มีไพ่ที่รอวาง');return}const type=manualPreviewType||document.getElementById('manualDrawType')?.value||'',opts=state.pendingManualDraw.options||[{index:state.pendingManualDraw.index,dir:state.pendingManualDraw.dir}],target=opts.find(o=>o.index===selected),rots=type&&target?E.orientations(type,target.dir):[];if(!rots.length){say('เลือกช่องว่างและชนิดไพ่ก่อนหมุน');return}let at=rots.indexOf(manualPreviewRotation);if(at<0)at=0;manualPreviewRotation=rots[(at+(direction<0?-1:1)+rots.length)%rots.length];say('หมุน '+tileTypeName(type)+' ในช่อง '+E.label(selected)+' · '+(manualPreviewRotation*90)+'°');render()}
function rotate(){if(state.pendingManualDraw){rotateManual(1);return}if(state.phase!=='setup'){say('หมุนได้เฉพาะ Start Tile หรือไพ่ที่กำลังรอวาง');return}selectedRotation=(selectedRotation+1)%4;say('หมุน Start Tile เป็น '+(selectedRotation*90)+'°');render()}
function setMode(){render()}
function updateSetupTotal(){
 const fields=['key','wax','gate','straight','tee','cross'],mode=document.getElementById('setupDeckMode')?.value||'standard';
 const defaults={key:6,wax:12,gate:4,straight:10,tee:32,cross:14};
 const total=fields.reduce((sum,type)=>sum+(mode==='standard'?defaults[type]:Math.max(0,Number(document.getElementById('setupCount-'+type)?.value)||0)),0);
 const el=document.getElementById('setupTotal');if(el)el.textContent='รวมกองจั่ว '+total+' ใบ';
}
function openGameSetup(){
 setupPanelOpen=true;const panel=document.getElementById('gameSetupPanel');if(panel){panel.style.display='block';if(typeof panel.scrollIntoView==='function')panel.scrollIntoView({behavior:'smooth',block:'start'})}
}
function setupDeckModeChanged(){
 const mode=document.getElementById('setupDeckMode')?.value||'standard',custom=mode==='custom';
 document.querySelectorAll('[data-custom-deck-field]').forEach(el=>{el.disabled=!custom});
 const note=document.getElementById('setupModeNote');if(note)note.textContent=custom?'ระบบจะใช้จำนวนไพ่ที่กรอก และยังคงใช้กติกา Original Standard 2020 · Opening Stack ต้องมี T-Bend 4, Crossroads 2, Straight 2':'ใช้จำนวนไพ่ตามชุด Original Standard 2020 · 78 ใบ';
 updateSetupTotal();
}

function switchGameMode(){say('Original Standard เป็นโหมดหลัก · Advanced ปิดไว้เพื่อไม่ให้กติกาปะปน')}
function previewAttack(){
 const out=document.getElementById('attackInfo'),threat=E.monsterThreat(state,selected);
 if(!threat){out.textContent='เลือกช่องที่มีอสูรหรือบอสที่รองรับก่อน';return}
 const fmt=set=>[...set].sort((a,b)=>a-b).map(E.label).join(', ')||'ไม่มี';
 const names={wax:'Wax Eater',keeper:'Keeper',pathless:'Pathless',pitfiend:'Pit Fiend',dirge:'Dirge'};
 let parts=[names[threat.type]+' ที่ '+threat.label];
 if(threat.type==='wax')parts.push('แนวโจมตี 4 ทิศตาม Passageway = '+fmt(threat.range),'ทิ้ง 3 ไทล์; Block ได้ด้วย Nerve');
 if(threat.type==='keeper')parts.push('แนวโจมตี 3 ทิศ (ด้านหลังปลอดภัย) = '+fmt(threat.range),'โจมตีระยะไกลทิ้ง 1 ไทล์ / Block ไม่ได้ · เดินชนจากด้านหน้า/ด้านข้างทิ้ง 3 / Block ได้');
 if(threat.type==='pathless')parts.push('แนวแถวและคอลัมน์ทะลุช่องว่างและกำแพง = '+fmt(threat.range),'ทิ้ง 5 ไทล์ · Block ไม่ได้');
 if(threat.type==='pitfiend')parts.push('พื้นที่แนวทแยงที่จะกลายเป็น Pit = '+fmt(threat.pitCells),'ไม่วนขอบกระดาน · Prisoner ในพื้นที่ตกทันที');
 if(threat.type==='dirge')parts.push('พื้นที่บอส = '+fmt(threat.footprint),'ครอบครอง '+threat.footprintSize+'/9 ช่อง'+(threat.mustFitBoard?'':' · ตำแหน่งนี้ไม่ครบ 3×3 ภายในกระดาน'));
 if(threat.affectedPrisoners.length)parts.push('Prisoner ที่อยู่ในพื้นที่: '+threat.affectedPrisoners.map(p=>'P'+(p+1)).join(', '));
 out.textContent=parts.join(' · ');render()
}
function coachShowBoardHelp(){alert('Original Standard: MOVE 1 ช่องตาม Pathway · STAY รับ Nerve และทิ้ง 1 Tile · Crumbling กลายเป็น Pit ในเทิร์นถัดไป · Wax Eater โจมตี 4 ทิศและ Chain Reaction · Lights Out บังคับ MOVE · Draw Stack หมดเข้าสู่ Final Flickers')}
function monsterGuide(){return '<div><b>Wax Eater</b><ul><li>โจมตี 4 ทิศตาม Pathway ที่ต่อเนื่อง และวนขอบกระดานได้</li><li>ถูกกระตุ้นเมื่อ Prisoner MOVE เข้าไป อยู่ใน หรือ MOVE ออกจากแนวโจมตี; ถ้าตก Pit จะกระตุ้นได้แต่ผู้ที่ตกจะหลบการโจมตี</li><li>ช่องว่างและ Pit หยุดแนวโจมตี; ถ้า Wax Eater ถูกโจมตีต่อเนื่องจะเกิด Chain Reaction</li><li>ผู้ถูกโจมตีทิ้ง Draw Stack 3 แผ่นและ LIGHTS OUT; ใช้ Nerve Block เพื่อลดเหลือ 2 แผ่น</li><li>เมื่อ Prisoner เข้า Wax Eater มันกลายเป็น Pit; จากนั้นต้อง SCRAMBLE ไปช่องติดกัน (CHARGE เลือก FALL ได้)</li></ul><b>LIGHTS OUT</b><ul><li>ต้อง MOVE ทุกเทิร์น; ถ้าเข้าไปช่องว่าง ให้จั่วเฉพาะช่องที่เดินเข้า และช่องที่เดินออกจะถูกทิ้งถ้าไม่มีแสงจาก Prisoner อื่น</li><li>เมื่ออยู่ติดกับ Prisoner ที่มีแสงผ่าน Pathway ที่เชื่อมกัน เทียนจะติดอีกครั้ง และเติมช่องเปิดเมื่อจบเทิร์น</li></ul><b>CRUMBLING</b><ul><li>มีเฉพาะ Start, Straight และ Key Tile</li><li>เมื่อ MOVE ออกจากแผ่น Crumbling แผ่นเดิมกลายเป็น Pit; ถ้า STAY บนแผ่นนั้นจะตก Pit</li></ul><b>PIT JUMP</b><ul><li>เลือกแนวแถวหรือคอลัมน์ตอนตก; เทิร์นถัดไปจั่ว Tile ไปลงช่องว่างที่ยังไม่มีแสงในแนวนั้น</li></ul><b>FINAL FLICKERS</b><ul><li>เมื่อ Draw Stack หมด หลังจบแต่ละเทิร์นต้องทิ้ง Tile ใดก็ได้ 1 แผ่น หรือใช้ Nerve Sustain เพื่อข้ามการทิ้งครั้งนั้น</li></ul></div>'}
function coach(){
 const who=current(),at=state.players[who],name=E.LABELS[who],moves=legal(),fall=(state.pendingFalls||[]).find(f=>f.prisoner===who),fallReady=!!fall&&fall.axis!==null&&(fall.readyTurnSerial||0)<=(state.turnSerial||0),fallWaiting=!!fall&&fall.axis!==null&&(fall.readyTurnSerial||0)>(state.turnSerial||0);
 let title='ตาของ '+name,instruction='',details='';
 const key=state.keys[who]?'ถือ Key แล้ว':'ยังไม่มี Key';
 if(state.gameStatus){title=state.gameStatus==='victory'?'VICTORY · ชนะเกม':'DEFEAT · เกมจบแล้ว';instruction=state.gameReason||'เกมจบแล้ว';details='ระบบหยุดการกระทำทั้งหมดและเก็บสถานะเกมไว้แล้ว'}
 else if(state.pendingPhysicalDraw){const q=state.pendingPhysicalDraw.queue||[],req=q[0],target=req?.target,remainingForTarget=q.filter(x=>x.kind==='discard'&&x.target===target).length;if(req?.kind==='discard'&&target!==undefined){title='ผลการโจมตี · Prisoner '+(target+1)+' สี'+N[target];instruction='Wax Eater โจมตี Prisoner '+(target+1)+' · '+(req.monster!==undefined?'ต้นทาง '+E.label(req.monster):'ดูประวัติเหตุการณ์')+' · ต้องหยิบไพ่เพื่อทิ้ง '+(remainingForTarget||1)+' ใบ';details='หยิบไพ่จริง 1 ใบตามคิวนี้ แล้วแตะรูปชนิดไพ่ให้ตรงกับไพ่ที่หยิบได้ · '+(q.length-1)+' รายการยังรออยู่'+(remainingForTarget>1?' · Prisoner คนนี้ยังต้องหยิบอีก '+(remainingForTarget-1)+' ใบ':' · เมื่อครบคิว ระบบจะสรุปผลและบอกขั้นตอนถัดไป')}
 else{title='ต้องหยิบไพ่จริง';instruction=req?.reason||'หยิบไพ่จริง 1 ใบจากกอง แล้วเลือกรูปไพ่ให้ตรงกับใบที่หยิบได้';details='คิวที่เหลือ '+q.length+' ใบ · หลังยืนยัน ระบบจะดำเนินผลของเหตุการณ์นี้ต่อให้อัตโนมัติ'}}
 else if(state.phase==='setup'){title='ตั้งต้น Prisoner '+name;instruction='เลือกช่องว่างใดก็ได้ที่ไม่มี Prisoner แล้วกดยืนยันเพื่อวาง Start Tile (มี 2 ทางออกและเป็น Crumbling)';details='ตั้งต้นทีละ 4 ตัว · Opening Stack = 8 แผ่น: T 4 · Four-way 2 · Straight 2แรก'}
 else if(state.pendingReplacement){title='Wax Eater · เลือกแผ่นที่จะแทนที่';instruction='เลือก Tile ที่เชื่อมกับ Prisoner ปัจจุบันเพื่อแทนที่ด้วย Wax Eater';details='หลังแทนที่ '+(state.pendingCollapse?'Start / Straight / Key ที่กำลังยืนอยู่จะกลายเป็น Pit และ Prisoner จะ FALL':'ระบบจะตรวจแสงและทิ้ง Tile ที่มืด')}
 else if(state.pendingScramble){title='Wax Eater กลายเป็น Pit · SCRAMBLE';instruction=state.pendingScramble.canFall?'เลือกช่องติดกันเพื่อ SCRAMBLE หรือกด FALL ลง Pit':'ต้องเลือกช่องติดกันเพื่อ SCRAMBLE ไปยัง Tile ที่มีอยู่หรือจั่ว Tile ใหม่';details='ช่องที่เลือกได้: '+(moves.map(E.label).join(', ')||'ไม่มี')+(state.pendingScramble.canFall?' · CHARGE อนุญาตให้เลือก FALL ได้':'')}
 else if(fall&&fall.axis===null){title='PIT JUMP · เลือกแนว';instruction='เลือกแถวหรือคอลัมน์ของช่องที่ตก เพื่อกำหนดแนว LAND ในเทิร์นถัดไป';details='ตกที่ '+E.label(fall.pitIndex)+' · เลือกแนวตอนนี้ก่อนจบเทิร์น'}
 else if(fallWaiting){title='PIT JUMP · รอเทิร์นถัดไป';instruction='เลือกแนวแล้ว · เมื่อถึงเทิร์นของ Prisoner นี้ ให้แตะช่องว่างที่ยังไม่มีแสงในแนวที่เลือก';details='แนว '+(fall.axis==='row'?'แถว ':'คอลัมน์ ')+(fall.line+1)+' · Draw Stack '+state.drawPile.length}
 else if(fallReady){title='PIT JUMP · LAND';instruction='เลือกช่องว่างที่ยังไม่มีแสงในแถวหรือคอลัมน์ที่เลือก แล้วกดยืนยันเพื่อจั่ว Tile ลงจุด LAND';details='ช่อง LAND ที่เลือกได้: '+moves.map(E.label).join(', ')}
 else if(state.phase==='flicker'){title='FINAL FLICKERS';instruction='เลือก Tile ใดก็ได้บนกระดาน 1 แผ่นเพื่อทิ้ง หรือใช้ Nerve Sustain เพื่อข้ามการทิ้งครั้งนี้';details='อย่าเลือก Tile ที่มี Prisoner เว้นแต่ตั้งใจให้ตก Pit (Draw Stack หมดแล้วจึง LAND ไม่ได้)'}
 else if(state.moveAgainArmed){title='MOVE AGAIN · เลือกการกระทำเพิ่ม';instruction='ใช้การกระทำเพิ่มที่จ่าย Nerve ไปแล้ว: เลือก MOVE หรือ STAY';details='Nerve คงเหลือ '+state.nerve[who]+' · '+key}
 else if(state.turnAction){title='การกระทำเสร็จแล้ว';instruction='กดเทิร์นถัดไปเพื่อส่งต่อ หรือใช้ Nerve · Move Again หากต้องการทำ MOVE / STAY เพิ่ม';details='การกระทำล่าสุด: '+state.turnAction.toUpperCase()+' · Nerve '+state.nerve[who]+' · '+key}
 else if(!state.lights[who]){title='LIGHTS OUT · ต้อง MOVE';instruction='เทียนดับจึงต้อง MOVE ทุกเทิร์น; หากเดินเข้าช่องว่าง ระบบจะจั่ว Tile ให้ช่องนั้นโดยอัตโนมัติ';details='ช่อง MOVE ที่เลือกได้: '+moves.map(E.label).join(', ')+' · Nerve '+state.nerve[who]+(moves.length?'':' · ไม่มีทางเดินให้ MOVE')}
 else{title='ตาของ '+name+' · เลือก MOVE หรือ STAY';instruction='แตะช่องที่ไฮไลต์เพื่อ MOVE หนึ่งช่อง หรือกด STAY เพื่อทิ้ง Tile 1 แผ่นและรับ Nerve 1';details='ช่อง MOVE ที่เลือกได้: '+moves.map(E.label).join(', ')+' · '+key+' · Nerve '+state.nerve[who]}
 details+='<br><b>ตำแหน่ง:</b> '+(at===null?'กำลังตก Pit / ยังไม่ LAND':E.label(at))+'<br><b>Draw Stack:</b> '+state.drawPile.length+' · <b>Discard:</b> '+state.discardPile.length;
 if(state.finalFlickers)details+='<br><b>FINAL FLICKERS:</b> เริ่มแล้ว';
 document.getElementById('coachTitle').textContent=title;
 document.getElementById('coachInstruction').textContent=instruction;
 document.getElementById('coachDetails').innerHTML=details;
 document.getElementById('coachStatus').textContent=state.gameStatus?'GAME OVER':state.phase==='setup'?'SETUP':state.phase==='flicker'?'FINAL FLICKERS':state.pendingScramble?'SCRAMBLE':state.pendingReplacement?'REPLACE':fall?'PIT JUMP':'TURN';

}
let mobileLayoutOrganized=false;function organizeMobileLayout(){if(mobileLayoutOrganized)return;const board=document.getElementById('board');if(!board)return;const host=board.parentElement,stats=document.getElementById('stats')?.closest?.('.panel'),coach=document.getElementById('gameMasterCoach'),drawPanel=document.getElementById('manualDrawPlacementPanel');if(coach&&host?.insertBefore)host.insertBefore(coach,board);if(drawPanel&&host?.insertBefore)host.insertBefore(drawPanel,board);if(stats&&host?.insertBefore){if(board.nextSibling)host.insertBefore(stats,board.nextSibling);else host.appendChild(stats)}mobileLayoutOrganized=true}
function render(){
 if(state.pendingManualDraw){const opts=state.pendingManualDraw.options||[{index:state.pendingManualDraw.index,dir:state.pendingManualDraw.dir}];if(!opts.some(o=>o.index===selected))selected=opts[0]?.index??state.pendingManualDraw.index}
 const board=document.getElementById('board'),moves=new Set(legal()),lit=E.litSet(state),selectedThreat=E.monsterThreat(state,selected),attackCells=new Set(selectedThreat?[...selectedThreat.range,...selectedThreat.footprint]:[]),pitThreatCells=new Set(selectedThreat?selectedThreat.pitCells:[]),activeFallForBoard=(state.pendingFalls||[]).find(f=>f.prisoner===current()),fallLine=new Set(activeFallForBoard&&activeFallForBoard.axis!==null?Array.from({length:6},(_,k)=>activeFallForBoard.axis==='row'?activeFallForBoard.line*6+k:k*6+activeFallForBoard.line):[]);board.innerHTML='<span class="board-axis corner"></span>'+['A','B','C','D','E','F'].map(v=>'<span class="board-axis">'+v+'</span>').join('');
 for(let i=0;i<36;i++){if(i%6===0){const axis=document.createElement('span');axis.className='board-axis row-axis';axis.textContent=String(Math.floor(i/6)+1);board.appendChild(axis)}const t=state.board[i],ps=state.players.map((p,j)=>p===i?j:null).filter(j=>j!==null),b=document.createElement('button');b.className='cell'+(selected===i?' sel':'')+(moves.has(i)?' legal':'')+(attackCells.has(i)?' attack-range':'')+(selectedThreat?.index===i?' attack-source':'')+(pitThreatCells.has(i)?' pit-threat':'')+(selectedThreat?.footprint?.has(i)?' boss-footprint':'')+(fallLine.has(i)?' fall-line':'')+(activeFallForBoard&&activeFallForBoard.axis!==null&&moves.has(i)?' landing-option':'')+(state.pendingManualDraw&&selected===i?' preview':'');b.type='button';b.title=state.pendingManualDraw?'ช่อง '+E.label(i)+' · แตะเพื่อเลือก/หมุนไทล์':pitThreatCells.has(i)?E.label(i)+' · จะกลายเป็น Pit จาก Pit Fiend':selectedThreat?.footprint?.has(i)?E.label(i)+' · อยู่ในพื้นที่ Dirge':attackCells.has(i)?E.label(i)+' · อยู่ในแนวโจมตีของ '+selectedThreat?.type:activeFallForBoard&&activeFallForBoard.axis!==null&&moves.has(i)?E.label(i)+' · จุด LAND ที่เลือกได้':E.label(i);b.setAttribute('aria-label',b.title);let preview='';if(!t&&state.phase==='setup'&&selected===i)preview=tileSvg({...E.makeTile('start','PREVIEW'),rot:selectedRotation}).replace('<svg','<svg style="opacity:.68;filter:drop-shadow(0 0 5px #facc15)"');else if(state.pendingManualDraw&&selected===i){const type=manualPreviewType||document.getElementById('manualDrawType')?.value||'',opts=state.pendingManualDraw.options||[{index:state.pendingManualDraw.index,dir:state.pendingManualDraw.dir}],target=opts.find(o=>o.index===i);if(type&&target&&E.orientations(type,target.dir).includes(manualPreviewRotation))preview=physicalTilePreview(type,manualPreviewRotation)};b.innerHTML=(preview||(t?tileSvg(t):''))+ps.map(j=>prisonerTokenSvg(j)).join('')+(ps.length?'<span style="position:absolute;right:2px;bottom:1px;font-size:9px;background:#111827;padding:1px 3px">'+ps.map(j=>j+1).join('/')+'</span>':'');b.onclick=()=>pick(i);board.appendChild(b)}
 renderTileReference();
 const setupPanel=document.getElementById('gameSetupPanel');if(setupPanel)setupPanel.style.display=state.sessionStarted&&!setupPanelOpen?'none':'block';
 const setupMode=document.getElementById('setupDeckMode');if(setupMode&&document.activeElement!==setupMode)setupMode.value=state.setupConfig?.deckMode||'standard';
 const setupPlayers=document.getElementById('setupControllerCount'),legacyPlayers=document.getElementById('controllerCount');if(setupPlayers)setupPlayers.value=String(state.controllers||1);if(legacyPlayers)legacyPlayers.value=String(state.controllers||1);
 if(state.setupConfig?.counts){for(const [type,count] of Object.entries(state.setupConfig.counts)){const input=document.getElementById('setupCount-'+type);if(input&&document.activeElement!==input)input.value=count}}
 updateSetupTotal();
 if(state.setupConfig?.monsterCounts){for(const [type,count] of Object.entries(state.setupConfig.monsterCounts)){const input=document.getElementById('setupCount-'+type);if(input&&document.activeElement!==input)input.value=count}}
 document.getElementById('turnTitle').textContent=state.phase==='setup'?'SETUP '+(state.setupIndex+1)+'/4':'TURN '+N[current()];
 document.getElementById('round').textContent='Draw '+state.drawPile.length+' · Discard '+state.discardPile.length;
 document.getElementById('drawCount').textContent=state.drawPile.length;document.getElementById('discardCount').textContent=state.discardPile.length;updateManualDraw();
 document.getElementById('drawnTileNotice').textContent=state.pendingPhysicalDraw?'รอหยิบไพ่จริง · '+(state.pendingPhysicalDraw.queue?.[0]?.reason||'บันทึกไพ่ที่หยิบ')+' · คิว '+(state.pendingPhysicalDraw.queue?.length||0):state.pendingManualDraw?'รอคุณเลือกไทล์ที่จั่วจริง · ช่อง '+E.label(state.pendingManualDraw.index):state.phase==='setup'?'วาง Start Tile ตามลำดับ':state.finalFlickers?'Final Flickers · ไม่มีการจั่วใหม่':state.manualDrawType?'จั่วครั้งถัดไป: '+tileTypeName(state.manualDrawType):'เลือกชนิดไทล์สำหรับการจั่วครั้งถัดไปได้';
 ['topModes','tilePicker','tileControls','tabPlace','tabMove','tabRemove','moveHelp','legacyTilePanel','legacyDrawPanel','inventoryPanel','manualStatsControls','manualLightControl','normalBtn','advancedBtn'].forEach(id=>{const el=document.getElementById(id);if(el)el.style.display='none'});
 const who=current(),activeFall=(state.pendingFalls||[]).find(f=>f.prisoner===who),fallAxisNeeded=!!activeFall&&activeFall.axis===null,fallReady=!!activeFall&&activeFall.axis!==null&&(activeFall.readyTurnSerial||0)<=(state.turnSerial||0),fallWaiting=!!activeFall&&activeFall.axis!==null&&(activeFall.readyTurnSerial||0)>(state.turnSerial||0);
 document.getElementById('rotateStart').style.display=state.phase==='setup'?'inline-flex':'none';document.getElementById('rotateStart').textContent='หมุน Start Tile '+(selectedRotation*90)+'°';const startPreview=document.getElementById('startTilePreview');if(startPreview){startPreview.innerHTML=tileSvg({...E.makeTile('start','PREVIEW'),rot:selectedRotation});startPreview.style.display=state.phase==='setup'?'flex':'none';}document.getElementById('fallChoice').style.display=!state.pendingManualDraw&&!loadDecisionPending&&state.pendingScramble?.canFall?'inline-flex':'none';document.getElementById('chooseRow').style.display=!state.pendingManualDraw&&!loadDecisionPending&&fallAxisNeeded?'inline-flex':'none';document.getElementById('chooseCol').style.display=!state.pendingManualDraw&&!loadDecisionPending&&fallAxisNeeded?'inline-flex':'none';
 document.getElementById('moveAgainButton').style.display=!state.pendingManualDraw&&!loadDecisionPending&&state.phase==='play'&&state.turnAction&&['move','stay'].includes(state.turnAction)&&!state.moveAgainArmed&&state.nerve[who]>0&&state.players[who]!==null&&!state.pendingScramble&&!state.pendingReplacement&&!state.pendingCollapse?'inline-flex':'none';
 document.getElementById('sustainButton').style.display=!state.pendingManualDraw&&!loadDecisionPending&&state.phase==='flicker'&&state.nerve[who]>0?'inline-flex':'none';document.getElementById('passKeyButton').style.display=!state.pendingManualDraw&&!loadDecisionPending&&state.phase==='play'&&state.keys.some(Boolean)&&!state.pendingScramble&&!state.pendingReplacement?'inline-flex':'none';
 document.getElementById('stayButton').style.display=!state.pendingManualDraw&&!loadDecisionPending&&state.phase==='play'&&!state.moveAgainArmed&&!state.turnAction&&state.players[who]!==null&&!state.pendingScramble&&!state.pendingReplacement&&!state.pendingCollapse&&(state.lights[who]||state.nerve[who]>0)?'inline-flex':'none';
 document.getElementById('nextTurnButton').style.display=!state.pendingManualDraw&&!loadDecisionPending&&state.phase==='play'&&!!state.turnAction&&!state.moveAgainArmed&&!state.pendingScramble&&!state.pendingReplacement&&!state.pendingCollapse&&(!activeFall||(activeFall.axis!==null&&(activeFall.readyTurnSerial||0)>(state.turnSerial||0)))?'inline-flex':'none';
 document.getElementById('simpleGuide').textContent=state.gameStatus?'เกมจบแล้ว':state.pendingPhysicalDraw?'หยิบไพ่จริงจากกองจั่ว แล้วเลือกชนิดไพ่เพื่อบันทึก':state.pendingManualDraw?'เลือกชนิดไทล์ที่คุณจั่วได้จากกองจริง':state.phase==='setup'?'เลือกช่องว่างเพื่อวาง Start Tile · หมุน '+(selectedRotation*90)+'°':state.pendingReplacement?'เลือก Tile เพื่อแทนที่ด้วย Wax Eater':state.pendingScramble?'เลือกช่อง SCRAMBLE หรือ FALL ถ้า CHARGE':fallAxisNeeded?'เลือกแถวหรือคอลัมน์สำหรับ Pit Jump':fallReady?'เลือกช่องว่างที่ยังไม่มีแสงเพื่อ LAND':fallWaiting?'เลือกแนวแล้ว · รอเทิร์นถัดไป':state.phase==='flicker'?'เลือก Tile ใดก็ได้ 1 แผ่น หรือใช้ Nerve Sustain':state.moveAgainArmed?'เลือก MOVE หรือ STAY เพิ่มอีกครั้ง':state.turnAction?'การกระทำเสร็จแล้ว · ใช้ Move Again หรือจบเทิร์น':!state.lights[who]?'LIGHTS OUT · ต้อง MOVE ทุกเทิร์น':'เลือก MOVE หรือ STAY';
 document.getElementById('drawnTileNotice').textContent=state.phase==='setup'?'Opening Stack '+(2*(state.controllers||1))+' แผ่น · วาง Start Tile ทีละ Prisoner':state.pendingScramble?'Wax Eater กลายเป็น Pit · ต้อง SCRAMBLE':state.pendingReplacement?'รอแทนที่ Tile ด้วย Wax Eater':fallReady?'LAND ในช่องว่างที่ยังไม่มีแสง':state.finalFlickers?'FINAL FLICKERS · ไม่มีการจั่วใหม่':'จั่วอัตโนมัติเมื่อมี Pathway เปิด';
 document.getElementById('mainConfirm').textContent=state.pendingPhysicalDraw?'รอหยิบและบันทึกไพ่จริง':state.pendingManualDraw?'รอเลือกไทล์ที่จั่ว':state.phase==='setup'?'✓ วาง Start Tile':fallReady?'✓ LAND':state.pendingScramble?'✓ SCRAMBLE':state.pendingReplacement?'✓ แทนที่ Wax Eater':state.phase==='flicker'?'✓ ทิ้ง Tile':'✓ MOVE';
 document.getElementById('mainConfirm').disabled=!!state.gameStatus||!!state.pendingManualDraw||!!state.pendingPhysicalDraw||loadDecisionPending||!moves.has(selected);
 document.getElementById('phaseControls').style.display=state.gameStatus?'none':'block';
 document.getElementById('keyFrom').innerHTML=state.players.map((p,i)=>'<option value="'+i+'">'+N[i]+' '+(state.keys[i]?'🔑':'')+'</option>').join('');
 document.getElementById('keyTo').innerHTML=state.players.map((p,i)=>'<option value="'+i+'">'+N[i]+' '+(state.keys[i]?'🔑':'')+'</option>').join('');
 document.getElementById('stats').innerHTML=state.players.map((p,i)=>'<div class="stat stat-p'+i+'"><div class="stat-portrait">'+prisonerTokenSvg(i)+'<div><b>Prisoner '+(i+1)+'</b><small>'+N[i]+'</small></div></div><div class="stat-values"><span>🕯 Nerve <strong>'+state.nerve[i]+'/2</strong></span><span>🗝 Keys <strong>'+(state.keys[i]?1:0)+'</strong></span><span>ตำแหน่ง <strong>'+(p===null?'ตก / ยังไม่เริ่ม':E.label(p))+'</strong></span><span class="light-state">'+(state.lights[i]?'● Lit':'○ Lights Out')+'</span></div></div>').join('');
 document.getElementById('history').innerHTML=state.log.slice(0,14).map(x=>'<div style="padding:5px 0;border-bottom:1px solid #374151;font-size:12px">'+x+'</div>').join('');
 document.getElementById('controllerCount').value=state.controllers||1;
 document.getElementById('controllerSetup').innerHTML=state.owners.map((v,i)=>'<div class="row" style="margin:5px 0"><span>'+N[i]+'</span><select onchange="assignOwner('+i+',this.value)">'+state.playerNames.map((n,j)=>'<option value="'+j+'" '+(v===j?'selected':'')+'>'+n+'</option>').join('')+'</select></div>').join('')+(state.controllers===3?'<small>Prisoner 4 ใช้ Shared Marker · ผู้ควบคุมจะหมุนตามเข็มนาฬิกาหลังจบเทิร์นที่ 4</small>':'');
 const counts={};state.drawPile.concat(state.discardPile,state.board.filter(Boolean)).forEach(t=>counts[t.type]=(counts[t.type]||0)+1);
 document.getElementById('inventory').innerHTML=['key','wax','gate','straight','tee','cross'].map(k=>'<div class="row"><span>'+({key:'Key',wax:'Wax Eater',gate:'Gate',straight:'Straight',tee:'T',cross:'Four-way'})[k]+'</span><b>'+(counts[k]||0)+'</b></div>').join('');
 document.getElementById('light').checked=state.lights[current()];
 document.getElementById('modeDescription').textContent='กำลังเล่น Standard · คู่มือที่แนบ · 4 Prisoners · 6×6 · ผู้เล่นจริง 1–4 คน · Advanced และโหมด 5 คนยังไม่เปิดใช้จนกว่าจะเพิ่มกฎเฉพาะครบ';document.getElementById('modeLabel').textContent='STANDARD MODE · RULEBOOK 2020 · 6×6';
 const loadPanel=document.getElementById('loadDecision');if(loadPanel)loadPanel.style.display=loadDecisionPending?'block':'none';
 coach();previewSelectedMove();save();
}
try{organizeMobileLayout();render()}catch(e){const el=document.getElementById('bootError');el.style.display='block';el.textContent='Game Master error: '+e.message;console.error(e)}
