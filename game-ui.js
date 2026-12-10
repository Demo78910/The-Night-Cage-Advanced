'use strict';
const E=window.NightCageEngine, C=['🟡','🟣','🔴','🔵'], N=['เหลือง','ม่วง','แดง','ฟ้า'];
let state,selected=14,selectedRotation=0,undos=[];try{undos=JSON.parse(localStorage.getItem('tnc-original-undo'))||[]}catch(e){undos=[]}
try{state=JSON.parse(localStorage.getItem('tnc-original-v3'))||E.fresh()}catch(e){state=E.fresh()}
if(!state||state.version!==3||!Array.isArray(state.board)||state.board.length!==36)state=E.fresh();
function save(){localStorage.setItem('tnc-original-v3',JSON.stringify(state));localStorage.setItem('tnc-original-undo',JSON.stringify(undos.slice(-30)))}
function snap(){undos.push(E.clone(state));if(undos.length>30)undos.shift()}
function say(t){document.getElementById('message').textContent=t}
function current(){return state.turn%4}
function askBlock(p,m){return state.nerve[p]>0&&confirm(N[p]+' ถูก Wax Eater โจมตีจาก '+E.label(m)+'. ใช้ Nerve 1 เพื่อลดการทิ้งจาก 3 เหลือ 2 แผ่นหรือไม่?')}
function tileSvg(t){
 const dirs=E.exits(t);let x='<svg viewBox="0 0 100 100"><rect x="2" y="2" width="96" height="96" rx="10" fill="'+(t.type==='wax'?'#6f3342':t.type==='gate'?'#3b7055':t.type==='key'?'#725c2d':t.type==='pit'?'#111827':'#d7dce6')+'"/>';
 dirs.forEach(d=>{let a=37,b=37,w=26,h=26;if(d===0){b=0;h=50}else if(d===1){a=50;w=50}else if(d===2){b=50;h=50}else{a=0;w=50}x+='<rect x="'+a+'" y="'+b+'" width="'+w+'" height="'+h+'" fill="'+(t.type==='pit'?'#374151':'#f1f5f9')+'"/>'});
 x+='<rect x="37" y="37" width="26" height="26" rx="4" fill="'+(t.type==='pit'?'#374151':'#f1f5f9')+'"/>';
 const sym={start:'✦',gate:'🚪',key:t.keyCollected?'✓':'🔑',wax:'☠',pit:'○'}[t.type];if(sym)x+='<text x="50" y="62" text-anchor="middle" font-size="30" fill="#17202b">'+sym+'</text>';
 if(t.crumbling)x+='<path d="M18 18L28 25L23 34M82 18L72 25L77 34M18 82L28 75L23 66M82 82L72 75L77 66" stroke="#dc2626" stroke-width="3" fill="none"/>';
 return x+'</svg>';
}
function legal(){
 const who=current();
 if(state.phase==='setup')return state.board.map((t,i)=>!t?i:null).filter(i=>i!==null);
 if(state.phase==='flicker')return state.board.map((t,i)=>t?i:null).filter(i=>i!==null);
 if(state.pendingScramble)return E.scrambleOptions(state);
 if(state.pendingReplacement)return state.pendingReplacement.candidates;
 if(state.pendingFall&&state.pendingFall.prisoner===who&&state.pendingFall.axis!==null&&state.pendingFall.readyTurnSerial<=state.turnSerial)return E.landingSpaces(state);
 if(state.phase==='play'&&state.players[who]!=null){const a=E.connectedMoves(state,who);return state.lights[who]?a:a.concat(E.legalEmptyMoves(state,who))}
 return [];
}
function pick(i){selected=i;render()}
function startOriginalGame(){
 if(state.sessionStarted&&!confirm('เริ่มเกมใหม่และแทนที่เกมปัจจุบัน?'))return;selectedRotation=0;
 const n=state.controllers||1,owners=state.owners||[0,1,2,3],names=state.playerNames||['Player 1'];
 snap();state=E.fresh(Math.random,n);state.sessionStarted=true;state.controllers=n;state.owners=owners;state.playerNames=names;selected=14;save();render();
}
function apply(){
 if(state.gameStatus){say('เกมจบแล้ว · เริ่มเกมใหม่เพื่อเล่นอีกครั้ง');return}
 snap();let r=null;
 if(state.phase==='setup'){r=E.startAt(state,selected,Math.random,askBlock,selectedRotation);selectedRotation=0}
 else if(state.pendingScramble)r=E.scramble(state,selected,Math.random,askBlock);
 else if(state.pendingReplacement)r=E.replaceWithWax(state,selected,Math.random,askBlock);
 else if(state.pendingFall&&state.pendingFall.prisoner===current()&&state.pendingFall.axis!==null)r=E.land(state,selected,Math.random,askBlock);
 else if(state.phase==='flicker')r=E.removeForFlicker(state,selected);
 else if(state.phase==='play'){const charge=state.board[selected]?.type==='wax'&&state.lights[who];if(charge&&!confirm('CHARGE เข้า Wax Eater ใช้ Nerve 1 และรับการโจมตีทันที ยืนยันหรือไม่?')){undos.pop();return}r=E.move(state,selected,Math.random,askBlock,charge)}
 if(r&&!r.ok){undos.pop();say('⚠ '+r.error)}else say(state.log[0]||'ดำเนินการแล้ว');
 save();render();
}
function stayTurn(){
 snap();const who=current();
 if(!state.lights[who]){if(!confirm('LIGHTS OUT: ใช้ Nerve 1 เพื่อ STAY หรือไม่?')){undos.pop();return}const a=E.spendNerve(state,'stay-lights-out');if(!a.ok){undos.pop();say(a.error);return}}
 const r=E.stay(state,Math.random,askBlock);if(!r.ok){undos.pop();say(r.error)}else say('STAY เสร็จแล้ว · ตรวจ Pit / Darkness / Nerve');save();render();
}
function nextTurn(){snap();const r=E.endTurn(state,Math.random,askBlock);if(!r.ok){undos.pop();say(r.error)}else say(r.flicker?'FINAL FLICKERS · เลือก Tile ที่มีแสง 1 แผ่น':'เริ่มเทิร์น '+N[current()]);save();render()}
function fallFromScramble(){snap();const r=E.fallFromScramble(state,Math.random,askBlock);if(!r.ok){undos.pop();say(r.error)}else say('เลือก FALL · Prisoner จะ LAND ในเทิร์นถัดไป');save();render()}
function chooseFallAxis(a){snap();const r=E.chooseFallAxis(state,a);if(!r.ok){undos.pop();say(r.error)}else say('เลือกแนว '+(a==='row'?'แถว':'คอลัมน์')+' แล้ว · LAND เมื่อถึงเทิร์นถัดไป');save();render()}
function moveAgain(){snap();const r=E.spendNerve(state,'move-again');if(!r.ok){undos.pop();say(r.error)}else say('ใช้ Nerve แล้ว · MOVE เพิ่มอีกครั้ง');save();render()}
function sustain(){snap();const r=E.sustain(state);if(!r.ok){undos.pop();say(r.error)}else say('SUSTAIN สำเร็จ · ข้าม Final Flickers รอบนี้');save();render()}
function passKey(){const a=Number(document.getElementById('keyFrom').value),b=Number(document.getElementById('keyTo').value);snap();const r=E.passKey(state,a,b);if(!r.ok){undos.pop();say(r.error)}else say('ส่ง Key สำเร็จ');save();render()}
function undo(){if(!undos.length){say('ไม่มีประวัติให้ย้อน');return}state=undos.pop();save();render()}
function resetGame(){startOriginalGame()}
function setControllerCount(v){state.controllers=Math.max(1,Math.min(4,Number(v)||1));state.playerNames=Array.from({length:state.controllers},(_,i)=>state.playerNames?.[i]||'Player '+(i+1));state.owners=state.controllers===1?[0,0,0,0]:state.controllers===2?[0,0,1,1]:state.controllers===3?[0,1,2,0]:[0,1,2,3];save();render()}
function assignOwner(i,v){state.owners[i]=Number(v);save();render()}
function changeNerve(){say('Nerve จะเพิ่มหรือลดอัตโนมัติตามการ STAY, Block, Charge และ Move Again')}
function toggleKey(){say('Key จะได้รับอัตโนมัติเมื่อ Prisoner เดินเข้า Key Tile')}
function toggleLight(){say('ระบบจัดการ LIGHTS OUT / RE-LIGHT อัตโนมัติ');render()}
function adjust(){say('คลังไทล์ถูกล็อกตาม Standard Setup')}
function chooseDraw(){say('ระบบจั่วอัตโนมัติเมื่อเปิด Pathway')}
function drawNextTile(){say('ระบบจั่วไทล์อัตโนมัติ ไม่ต้องจั่วเอง')}
function choose(){render()}
function rotate(){if(state.phase!=='setup'){say('หมุนได้เฉพาะตอนวาง Start Tile');return}selectedRotation=(selectedRotation+1)%4;say('หมุน Start Tile เป็น '+(selectedRotation*90)+'°');render()}
function setMode(){render()}
function switchGameMode(){say('Original Standard เป็นโหมดหลัก · Advanced ปิดไว้เพื่อไม่ให้กติกาปะปน')}
function previewAttack(){const t=state.board[selected];document.getElementById('attackInfo').textContent=t?.type==='wax'?'แนวโจมตี: '+Array.from(E.monsterRays(state,selected)).map(E.label).join(', '):'เลือกช่อง Wax Eater ก่อน'}
function coachShowBoardHelp(){alert('Original Standard: MOVE 1 ช่องตาม Pathway · STAY รับ Nerve และทิ้ง 1 Tile · Crumbling กลายเป็น Pit ในเทิร์นถัดไป · Wax Eater โจมตี 4 ทิศและ Chain Reaction · Lights Out บังคับ MOVE · Draw Stack หมดเข้าสู่ Final Flickers')}
function monsterGuide(){return '<details open><summary>Wax Eater</summary><p>โจมตี 4 ทิศตาม Pathway ต่อเนื่องและวนขอบกระดานได้ ช่องว่างและ Pit หยุดแนวโจมตี Chain Reaction ทำงานอัตโนมัติ ผู้ถูกโจมตีทิ้ง 3 แผ่นและ LIGHTS OUT; ใช้ Nerve 1 เพื่อ Block เหลือ 2 แผ่น</p></details><details><summary>Lights Out / Re-light</summary><p>ต้อง MOVE ทุกเทิร์นและจั่วเฉพาะช่องที่เดินเข้า เมื่ออยู่ติดกับผู้เล่นที่มีแสงผ่าน Pathway เทียนจะติดอีกครั้ง</p></details><details><summary>Crumbling / Pit Jump</summary><p>Start, Straight, Key และ T ที่มีรอยแตกจะกลายเป็น Pit ในเทิร์นหลังจากเข้าไปอยู่บนแผ่นนั้น การตก Pit จบเทิร์น เลือกแถวหรือคอลัมน์ แล้ว LAND ในเทิร์นถัดไป</p></details>'}
function coach(){
 const title=document.getElementById('coachTitle'),inst=document.getElementById('coachInstruction'),detail=document.getElementById('coachDetails'),who=current(),at=state.players[who];
 if(state.gameStatus){title.textContent=state.gameStatus==='victory'?'🏆 ESCAPED THE NIGHT CAGE':'☠ THE NIGHT CAGE HAS WON';inst.textContent=state.gameReason;detail.textContent='เกมสิ้นสุดแล้ว · เริ่มเกมใหม่ได้เมื่อต้องการ';return}
 if(state.phase==='setup'){title.textContent='ตั้งต้น Prisoner '+(state.setupIndex+1)+' / 4';inst.textContent='แตะช่องว่างแล้วกดยืนยันเพื่อวาง Start Tile ระบบจั่วและวางทางเริ่มต้นให้อัตโนมัติ';detail.textContent='Start Tile เป็น 4-way และ Crumbling · Draw Stack '+state.drawPile.length;return}
 if(state.pendingReplacement){title.textContent='STAY · เลือกแผ่นแทนที่ด้วย Wax Eater';inst.textContent='เลือก Tile ที่เชื่อมต่อกับ Prisoner เพื่อแทนที่ด้วย Wax Eater';detail.textContent='ตัวเลือก: '+state.pendingReplacement.candidates.map(E.label).join(', ');return}
 if(state.pendingScramble){title.textContent='SCRAMBLE · หนีจาก Wax Eater';inst.textContent='เลือกช่องติดกันที่มีทางเชื่อมเพื่อหนีหลังถูกโจมตี';detail.textContent='ช่องที่เลือกได้: '+E.scrambleOptions(state).map(E.label).join(', ');return}
 if(state.pendingFall&&state.pendingFall.prisoner===who){title.textContent=state.pendingFall.axis===null?'FALLING · เลือกแนว':'FALLING · LAND';inst.textContent=state.pendingFall.axis===null?'เลือกแถวหรือคอลัมน์ที่ตัดผ่าน Pit':'แตะช่องว่างในแนวที่เลือกเพื่อ LAND';detail.textContent='ช่อง LAND: '+E.landingSpaces(state).map(E.label).join(', ')+' · Draw '+state.drawPile.length;return}
 if(state.phase==='flicker'){title.textContent='FINAL FLICKERS';inst.textContent='เลือกไทล์ที่มีแสง 1 แผ่นเพื่อนำออก หรือใช้ Nerve เพื่อ Sustain';detail.textContent='สามารถเลือกไทล์ที่มี Prisoner อยู่ได้หากจำเป็น';return}
 title.textContent='เทิร์น '+N[who]+' · '+(state.lights[who]?'เทียนยังติด':'LIGHTS OUT');
 inst.textContent=state.lights[who]?'เลือกช่องที่ไฮไลต์เพื่อ MOVE 1 ช่อง หรือ STAY เพื่อรับ Nerve และทิ้ง 1 แผ่น':'ต้อง MOVE ทุกเทิร์น · ช่องว่างที่เดินเข้าไปจะจั่วไทล์ใหม่ให้อัตโนมัติ';
 const moves=legal();detail.innerHTML='<b>ตำแหน่ง:</b> '+(at===null?'กำลังตก':E.label(at))+'<br><b>Key:</b> '+(state.keys[who]?'มีแล้ว':'ยังไม่มี')+'<br><b>Nerve:</b> '+state.nerve[who]+' / 2<br><b>ช่องเดิน:</b> '+moves.map(E.label).join(', ')+'<br><b>Draw:</b> '+state.drawPile.length+' · <b>Discard:</b> '+state.discardPile.length+(state.finalFlickers?' · FINAL FLICKERS':'');
}
function render(){
 const board=document.getElementById('board'),moves=new Set(legal()),lit=E.litSet(state);board.innerHTML='';
 for(let i=0;i<36;i++){const t=state.board[i],ps=state.players.map((p,j)=>p===i?j:null).filter(j=>j!==null),b=document.createElement('button');b.className='cell'+(selected===i?' sel':'')+(moves.has(i)?' legal':'');b.type='button';b.innerHTML='<small>'+E.label(i)+'</small>'+(t?tileSvg(t):'')+ps.map(j=>'<span class="piece" style="color:'+['#fde047','#c4b5fd','#f87171','#60a5fa'][j]+'">●</span>').join('')+(ps.length?'<span style="position:absolute;right:2px;bottom:1px;font-size:9px;background:#111827;padding:1px 3px">'+ps.map(j=>j+1).join('/')+'</span>':'');b.onclick=()=>pick(i);board.appendChild(b)}
 document.getElementById('turnTitle').textContent=state.phase==='setup'?'SETUP '+(state.setupIndex+1)+'/4':'TURN '+N[current()];
 document.getElementById('round').textContent='Draw '+state.drawPile.length+' · Discard '+state.discardPile.length;
 document.getElementById('drawCount').textContent=state.drawPile.length;document.getElementById('discardCount').textContent=state.discardPile.length;
 document.getElementById('drawnTileNotice').textContent=state.phase==='setup'?'วาง Start Tile ตามลำดับ':state.finalFlickers?'Final Flickers · ไม่มีการจั่วใหม่':'ระบบจั่วอัตโนมัติ';
 document.getElementById('tilePicker').style.display='none';document.getElementById('tileControls').style.display='none';document.getElementById('tabPlace').style.display='none';document.getElementById('tabRemove').style.display='none';document.getElementById('tabMove').className='active';
 document.getElementById('fallChoice').style.display=state.pendingScramble?.canFall?'inline-flex':'none';
 document.getElementById('simpleGuide').textContent=state.phase==='setup'?'แตะช่องว่างเพื่อเลือก Start Tile · หมุน '+(selectedRotation*90)+'°':state.pendingFall?'Pit Jump / LAND':state.phase==='flicker'?'เลือก Tile ที่ต้องทิ้ง 1 แผ่น':state.pendingScramble?'เลือกช่อง SCRAMBLE':'แตะช่องที่ไฮไลต์เพื่อเลือก MOVE';
 document.getElementById('mainConfirm').textContent=state.phase==='setup'?'✓ วาง Start Tile':state.pendingFall&&state.pendingFall.prisoner===current()?'✓ LAND':state.pendingScramble?'✓ SCRAMBLE':state.pendingReplacement?'✓ แทนที่ Wax Eater':state.phase==='flicker'?'✓ ทิ้ง Tile':'✓ MOVE';
 document.getElementById('mainConfirm').disabled=!!state.gameStatus;
 document.getElementById('phaseControls').style.display=state.gameStatus?'none':'block';
 document.getElementById('keyFrom').innerHTML=state.players.map((p,i)=>'<option value="'+i+'">'+N[i]+' '+(state.keys[i]?'🔑':'')+'</option>').join('');
 document.getElementById('keyTo').innerHTML=state.players.map((p,i)=>'<option value="'+i+'">'+N[i]+' '+(state.keys[i]?'🔑':'')+'</option>').join('');
 document.getElementById('stats').innerHTML=state.players.map((p,i)=>'<div class="stat"><b>'+C[i]+' '+N[i]+'</b><br>'+(p===null?'กำลังตก / ยังไม่เริ่ม':E.label(p))+' · '+(state.lights[i]?'🕯 Lit':'🌑 Lights Out')+'<br>'+(state.keys[i]?'🔑 มี Key':'ไม่มี Key')+' · Nerve '+state.nerve[i]+'</div>').join('');
 document.getElementById('history').innerHTML=state.log.slice(0,14).map(x=>'<div style="padding:5px 0;border-bottom:1px solid #374151;font-size:12px">'+x+'</div>').join('');
 document.getElementById('controllerCount').value=state.controllers||1;
 document.getElementById('controllerSetup').innerHTML=state.owners.map((v,i)=>'<div class="row" style="margin:5px 0"><span>'+N[i]+'</span><select onchange="assignOwner('+i+',this.value)">'+state.playerNames.map((n,j)=>'<option value="'+j+'" '+(v===j?'selected':'')+'>'+n+'</option>').join('')+'</select></div>').join('')+(state.controllers===3?'<small>Prisoner 4 ใช้ Shared Marker · ผู้ควบคุมจะหมุนตามเข็มนาฬิกาหลังจบเทิร์นที่ 4</small>':'');
 const counts={};state.drawPile.concat(state.discardPile,state.board.filter(Boolean)).forEach(t=>counts[t.type]=(counts[t.type]||0)+1);
 document.getElementById('inventory').innerHTML=['key','wax','gate','straight','tee','cross'].map(k=>'<div class="row"><span>'+({key:'Key',wax:'Wax Eater',gate:'Gate',straight:'Straight',tee:'T',cross:'Four-way'})[k]+'</span><b>'+(counts[k]||0)+'</b></div>').join('');
 document.getElementById('light').checked=state.lights[current()];
 document.getElementById('modeDescription').textContent='Original Standard · 4 Prisoners · 6×6 · Wax Eater only · No Advanced tiles';
 document.getElementById('normalBtn').className='primary';document.getElementById('advancedBtn').style.display='none';
 coach();save();
}
try{render()}catch(e){const el=document.getElementById('bootError');el.style.display='block';el.textContent='Game Master error: '+e.message;console.error(e)}
