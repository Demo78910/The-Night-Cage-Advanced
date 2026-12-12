/* The Night Cage — Original Standard rules engine.
   Board geometry and turn flow follow the publisher rulebook and Dized Standard rules.
   6x6 toroidal board; four Prisoners; deterministic state transitions. */
(function(root){
'use strict';
const SIZE=6, N=36, DIRS=[0,1,2,3], DR=[-1,0,1,0], DC=[0,1,0,-1];
const MASKS={start:[0,1],straight:[0,2],tee:[0,1,3],cross:[0,1,2,3],gate:[0,1,2,3],key:[0],wax:[0,1,2,3],keeper:[0,1,2,3],pathless:[0,1,2,3],pitfiend:[0,1,2,3],dirge:[0,1,2,3],pit:[0,1,2,3]};
const CRUMBLING=new Set(['start','straight','key']);
const LABELS=['เหลือง','ม่วง','แดง','ฟ้า'];
const clone=x=>JSON.parse(JSON.stringify(x));
function exits(tile){if(!tile)return [];const base=MASKS[tile.type]||[];return base.map(d=>(d+(tile.rot||0))%4)}
function step(i,d){const r=Math.floor(i/6),c=i%6;return ((r+DR[d]+6)%6)*6+((c+DC[d]+6)%6)}
function label(i){return String.fromCharCode(65+Math.floor(i/6))+(i%6+1)}
function connected(board,a,b){if(a==null||b==null||!board[a]||!board[b])return false;for(const d of exits(board[a]))if(step(a,d)===b&&exits(board[b]).includes((d+2)%4))return true;return false}
function makeTile(type,id,crumbling){return {type:type,rot:0,id:id,crumbling:crumbling===undefined?CRUMBLING.has(type):!!crumbling}}
function shuffle(a,rng){for(let i=a.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
const STANDARD_COUNTS={key:6,wax:12,gate:4,straight:10,tee:32,cross:14};
function deck(rng,controllers,composition){
 let all=[],id=1;const random=rng||Math.random,counts={...STANDARD_COUNTS,...(composition||{})};
 for(const type of ['key','wax','gate','straight','tee','cross']){
  const count=Math.max(0,Math.floor(Number(counts[type])||0));
  const crumbCount=type==='key'||type==='straight'?count:0;
  for(let i=0;i<count;i++)all.push(makeTile(type,'T'+String(id++).padStart(3,'0'),i<crumbCount));
 }
 const opening=[...all.filter(t=>t.type==='tee').slice(0,4),...all.filter(t=>t.type==='cross').slice(0,2),...all.filter(t=>t.type==='straight').slice(0,2)];
 const openingIds=new Set(opening.map(t=>t.id));all=all.filter(t=>!openingIds.has(t.id));
 shuffle(opening,random);shuffle(all,random);
 return {drawPile:opening.concat(all),nextTileId:id,counts};
}
function fresh(rng,controllers,setup){
 const controllerCount=Math.max(1,Math.min(4,Number(controllers)||1));
 const counts=setup?.deckMode==='custom'?{...STANDARD_COUNTS,...(setup?.counts||{})}:{...STANDARD_COUNTS};
 const d=deck(rng||Math.random,controllerCount,counts);
 return {version:3,mode:'standard',deckMode:setup?.deckMode==='custom'?'custom':'standard',setupConfig:{counts:{...d.counts},startTiles:4,boardSize:6},board:Array(N).fill(null),players:[null,null,null,null],keys:[false,false,false,false],lights:[true,true,true,true],nerve:[1,1,1,1],drawPile:d.drawPile,discardPile:[],nextTileId:d.nextTileId,turn:0,turnSerial:0,phase:'setup',setupIndex:0,pendingManualDraw:null,pendingPhysicalDraw:null,pendingFillPlayers:[],physicalDrawMode:true,manualDrawMode:true,setupPlaced:0,setupOpen:[],pendingFall:null,pendingFalls:[],turnAction:null,extraMoves:0,moveAgainArmed:false,finalFlickers:false,finalFlickersPending:false,flickerDoneThisTurn:false,pendingScramble:null,pendingReplacement:null,pendingCollapse:null,pendingNerveGain:[0,0,0,0],pendingKeyPass:null,gameStatus:null,gameReason:'',history:[],log:['เริ่มเกม Original Standard · '+(setup?.deckMode==='custom'?'Custom Deck':'Standard Deck')+' · 4 Prisoners · กระดาน 6×6'],controllers:controllerCount,owners:controllerCount===1?[0,0,0,0]:controllerCount===2?[0,0,1,1]:controllerCount===3?[0,1,2,0]:[0,1,2,3],playerNames:Array.from({length:controllerCount},(_,i)=>'Player '+(i+1)),lastAction:null};
}
function note(s,msg){s.log.unshift(msg);if(s.log.length>100)s.log.length=100}
function blocked(s){return s.pendingManualDraw||s.pendingPhysicalDraw?{ok:false,error:'หยิบไพ่จริงและบันทึกไพ่ก่อนดำเนินการต่อ'}:null}
function queuePhysicalDraw(s,request){const pending=s.pendingPhysicalDraw?.queue?.length||0;if(s.drawPile.length<=pending)return false;if(!s.pendingPhysicalDraw)s.pendingPhysicalDraw={queue:[]};s.pendingPhysicalDraw.queue.push(request);note(s,'หยิบไพ่จริงจากกองจั่ว · '+(request.reason||request.kind));return true}
function draw(s){if(!s.drawPile.length){s.finalFlickers=true;return null}let at=0;if(s.manualDrawType){const wanted=s.manualDrawType;s.manualDrawType=null;const found=s.drawPile.findIndex(t=>t.type===wanted);if(found>=0)at=found;else note(s,'ไทล์ที่เลือกหมดกองแล้ว · ระบบจั่วจากบนกองแทน')}const t=s.drawPile.splice(at,1)[0];if(!s.drawPile.length)s.finalFlickers=true;return t}
function setManualDrawType(s,type){const allowed=['key','wax','gate','straight','tee','cross'];if(type&& !allowed.includes(type))return {ok:false,error:'ชนิดไทล์ไม่ถูกต้อง'};if(type&&!s.drawPile.some(t=>t.type===type))return {ok:false,error:'ไทล์ชนิดนี้หมดกองแล้ว'};s.manualDrawType=type||null;note(s,type?'กำหนดการจั่วครั้งถัดไป: '+type:'กลับไปจั่วอัตโนมัติ');return {ok:true}}
function current(s){return s.turn%4}
function occupied(s,i,except){return s.players.some((p,j)=>j!==except&&p===i)}
function litSet(s){
 const out=new Set();
 for(let p=0;p<4;p++){const at=s.players[p];if(at==null||!s.lights[p]||!s.board[at])continue;out.add(at);
  for(const d of exits(s.board[at])){const n=step(at,d);if(s.board[n])out.add(n)}
 }
 return out;
}
function darkTiles(s){const lit=litSet(s);return s.board.map((t,i)=>t&&!lit.has(i)&&!s.players.includes(i)?i:null).filter(i=>i!==null)}
function removeTile(s,i,why){const t=s.board[i];if(!t)return null;s.discardPile.push({...t,discardedFrom:label(i),reason:why||'darkness'});s.board[i]=null;return t}
function discardDarkness(s,why){
 const fading=darkTiles(s);for(const i of fading)removeTile(s,i,why||'darkness');
 if(fading.length)note(s,'ความมืดทิ้ง '+fading.map(label).join(', '));
 checkEnd(s);return fading;
}
function relightAdjacent(s){const relit=[];let changed=true;while(changed){changed=false;for(let p=0;p<4;p++){if(s.players[p]==null||s.lights[p])continue;for(let q=0;q<4;q++){if(p===q||s.players[q]==null||!s.lights[q])continue;if(connected(s.board,s.players[p],s.players[q])){s.lights[p]=true;relit.push(p);changed=true;note(s,LABELS[p]+' RE-LIGHT จาก '+LABELS[q]);break}}}}return [...new Set(relit)];}
function settleRelight(s,askBlock,who,drawCurrent,rng){const random=rng||Math.random;for(let i=0;i<8&&!s.gameStatus;i++){const relit=relightAdjacent(s);discardDarkness(s,'หลัง LIGHT / DARKNESS');if(s.gameStatus)break;const toFill=new Set(relit);if(drawCurrent&&who!=null&&s.players[who]!=null&&s.lights[who])toFill.add(who);let placed=0;for(const p of toFill)placed+=fillOpen(s,p,random,askBlock||null).length;if(!relit.length&&!placed)break}return s.gameStatus}
function openDirections(s,who){
 const at=s.players[who];if(at==null||!s.board[at])return [];
 const out=[];
 for(const d of exits(s.board[at])){const n=step(at,d);if(s.board[n])continue;
  let seen=false;
  for(let p=0;p<4;p++){if(p===who||!s.lights[p]||s.players[p]==null)continue;if(exits(s.board[s.players[p]]).some(pd=>step(s.players[p],pd)===n)){seen=true;break}}
  if(!seen)out.push({index:n,from:at,dir:d});
 }
 return out;
}
function orientations(type,dir){const a=[];for(let r=0;r<4;r++)if(MASKS[type].some(d=>(d+r)%4===(dir+2)%4))a.push(r);return a}
function autoOrient(type,dir,rng){const opts=orientations(type,dir);if(!opts.length)return null;return opts[Math.floor(rng()*opts.length)]}
function placeDrawn(s,where,dir,tile,rng){
 if(!tile||s.board[where])return false;
 const rot=autoOrient(tile.type,dir,rng||Math.random);if(rot===null)return false;
 tile.rot=rot;s.board[where]=tile;note(s,'วาง '+tile.type+' ที่ '+label(where)+' เชื่อมกับ '+label(step(where,(dir+2)%4)));
 return true;
}
function fillOpen(s,who,rng,askBlock){
 if(!s.lights[who]||s.pendingManualDraw)return [];
 if(s.pendingPhysicalDraw){if(!Array.isArray(s.pendingFillPlayers))s.pendingFillPlayers=[];if(!s.pendingFillPlayers.includes(who))s.pendingFillPlayers.push(who);return []}
 const placed=[];let guard=0;
 while(guard++<4&&s.lights[who]&&!s.pendingManualDraw){
  const open=openDirections(s,who);if(!open.length||!s.drawPile.length)break;
  const target=open[0];
  if(s.manualDrawMode!==false){s.pendingManualDraw={who,index:target.index,dir:target.dir,options:open.map(o=>({index:o.index,dir:o.dir}))};note(s,'รอเลือกไทล์ที่จั่วจริงและตำแหน่งวาง');break}
  const tile=draw(s);if(!tile)break;
  if(!placeDrawn(s,target.index,target.dir,tile,rng)){s.discardPile.push({...tile,reason:'unplaceable'});continue}
  placed.push(target.index);
  if(tile.type==='wax')note(s,'คำเตือน: พบ Wax Eater ที่ '+label(target.index));
  const revealed=target.index,near=[];for(let m=0;m<N;m++){if(m===revealed||s.board[m]?.type!=='wax')continue;if(monsterRays(s,m).has(revealed))near.push(m)}if(near.length)attack(s,near,rng,askBlock||null);
 }
 if(s.drawPile.length===0)s.finalFlickers=true;
 return placed;
}
function resolveManualDraw(s,type,placementOrRng,rngOrAskBlock,maybeAskBlock){
 if(!s.pendingManualDraw)return {ok:false,error:'ไม่มีการจั่วที่รอเลือก'};
 const allowed=['key','wax','gate','straight','tee','cross'];if(!allowed.includes(type))return {ok:false,error:'เลือกชนิดไทล์ก่อน'};
 const manualPlacement=!!placementOrRng&&typeof placementOrRng==='object';
 const rng=manualPlacement?(rngOrAskBlock||Math.random):(placementOrRng||Math.random);
 const askBlock=manualPlacement?maybeAskBlock:rngOrAskBlock;
 const pending=s.pendingManualDraw,options=Array.isArray(pending.options)&&pending.options.length?pending.options:[{index:pending.index,dir:pending.dir}];
 const choice=manualPlacement?placementOrRng:{index:pending.index,rot:null};
 const target=options.find(o=>o.index===choice.index);
 if(!target)return {ok:false,error:'เลือกช่องวางจากช่องเปิดที่ระบบไฮไลต์เท่านั้น'};
 if(manualPlacement&&!orientations(type,target.dir).includes(choice.rot))return {ok:false,error:'ทิศทางไทล์นี้ไม่เชื่อมกับ Pathway'};
 const at=s.drawPile.findIndex(t=>t.type===type);if(at<0)return {ok:false,error:'ไทล์ชนิดนี้หมดกองแล้ว'};
 const tile=s.drawPile.splice(at,1)[0];s.pendingManualDraw=null;
 if(manualPlacement){tile.rot=choice.rot;s.board[target.index]=tile;note(s,'วาง '+type+' ที่ '+label(target.index)+' · หมุน '+(choice.rot*90)+'°')}
 else if(!placeDrawn(s,target.index,target.dir,tile,rng)){s.discardPile.push({...tile,reason:'unplaceable'});return {ok:false,error:'วางไทล์ชนิดนี้ไม่ได้'}}
 note(s,'เลือกจั่ว '+type+' และวางที่ '+label(target.index));if(type==='wax')note(s,'คำเตือน: พบ Wax Eater ที่ '+label(target.index));
 const revealed=target.index,near=[];for(let m=0;m<N;m++){if(m===revealed||s.board[m]?.type!=='wax')continue;if(monsterRays(s,m).has(revealed))near.push(m)}if(near.length)attack(s,near,rng,askBlock||null);
 fillOpen(s,pending.who,rng,askBlock||null);
 if(s.drawPile.length===0)s.finalFlickers=true;
 return {ok:true,placed:target.index,pending:!!s.pendingManualDraw};
}
function isIlluminatedSpace(s,index){for(let p=0;p<4;p++){const at=s.players[p];if(at==null||!s.lights[p]||!s.board[at])continue;if(exits(s.board[at]).some(d=>step(at,d)===index))return true}return false}
function startAt(s,index,rng,askBlock,rotation){
 const guard=blocked(s);if(guard)return guard;
 s.sessionStarted=true;
 if(s.phase!=='setup')return {ok:false,error:'ไม่อยู่ในขั้นตอนตั้งต้น'};
 const who=s.setupIndex;
 if(index<0||index>=N||s.board[index]||occupied(s,index,-1))return {ok:false,error:'ตำแหน่งเริ่มต้นต้องเป็นช่องว่างที่ไม่มี Prisoner'};
 s.board[index]=makeTile('start','S'+(who+1),true);s.board[index].rot=((rotation||0)%4+4)%4;s.players[who]=index;s.setupPlaced++;
 note(s,LABELS[who]+' วาง Start Tile ที่ '+label(index));
 settleRelight(s,askBlock||null,who,true,rng||Math.random);
 s.setupIndex++;
 if(s.setupIndex>=4){s.phase='play';s.turn=0;s.turnAction=null;note(s,'ตั้งต้นครบ 4 Prisoners · เริ่มเกม');}
 checkEnd(s);return {ok:true,setupComplete:s.phase==='play'};
}
function lineFrom(s,monster,dir){
 const cells=[],seen=new Set([monster]);let at=monster;
 for(let n=0;n<N-1;n++){const here=s.board[at];if(!here||here.type==='pit'||!exits(here).includes(dir))break;const next=step(at,dir),there=s.board[next];if(!there||there.type==='pit'||!exits(there).includes((dir+2)%4)||seen.has(next))break;cells.push(next);seen.add(next);at=next}
 return cells;
}
function monsterRays(s,m){let cells=new Set();for(const d of DIRS)for(const i of lineFrom(s,m,d))cells.add(i);return cells}

/* Rulebook threat geometry (Night Cage Rules 10-15-20.pdf, pp.12, 16-19).
   These are preview calculations only; they do not resolve an attack or mutate state. */
function monsterThreat(s,index){
 const tile=s.board[index];if(!tile)return null;
 const type=tile.type,range=new Set(),footprint=new Set(),pitCells=new Set(),details={type,index,label:label(index),range,footprint,pitCells,affectedPrisoners:[],wraps:false,blockedBy:'none'};
 const add=(set,i)=>{if(i>=0&&i<N)set.add(i)};
 if(type==='wax'){
  for(const i of monsterRays(s,index))add(range,i);
  details.wraps=true;details.blockedBy='ช่องว่าง / Pit / Passageway ที่ไม่เชื่อม';details.penalty=3;details.blockable=true;
 }else if(type==='keeper'){
  const facing=((Number(tile.facing??tile.rot)||0)%4+4)%4,rear=(facing+2)%4;
  for(const d of DIRS)if(d!==rear)for(const i of lineFrom(s,index,d))add(range,i);
  details.facing=facing;details.safeSide=rear;details.wraps=true;details.blockedBy='ช่องว่าง / Pit / Passageway ที่ไม่เชื่อม';details.rangedPenalty=1;details.rangedBlockable=false;details.contactPenalty=3;details.contactBlockable=true;
 }else if(type==='pathless'){
  const row=Math.floor(index/6),col=index%6;
  for(let c=0;c<6;c++)if(c!==col)add(range,row*6+c);
  for(let r=0;r<6;r++)if(r!==row)add(range,r*6+col);
  details.wraps=true;details.blockedBy='ไม่ถูกหยุดด้วยกำแพง ช่องว่าง หรือ Pit';details.penalty=5;details.blockable=false;
 }else if(type==='pitfiend'){
  add(pitCells,index);
  const r0=Math.floor(index/6),c0=index%6;
  for(const [dr,dc] of [[-1,-1],[-1,1],[1,-1],[1,1]]){
   let r=r0+dr,c=c0+dc;
   while(r>=0&&r<6&&c>=0&&c<6){const i=r*6+c;add(pitCells,i);r+=dr;c+=dc}
  }
  details.wraps=false;details.blockedBy='ขอบกระดานเท่านั้น';details.turnsIntoPit=true;
 }else if(type==='dirge'){
  const r0=Math.floor(index/6),c0=index%6;
  for(let r=r0-1;r<=r0+1;r++)for(let c=c0-1;c<=c0+1;c++)if(r>=0&&r<6&&c>=0&&c<6)add(footprint,r*6+c);
  details.footprintSize=footprint.size;details.mustFitBoard=footprint.size===9;details.turnsIntoPit=true;
 }else return null;
 const affected=new Set([...range,...footprint,...pitCells]);
 details.affectedPrisoners=s.players.map((p,who)=>p!=null&&affected.has(p)?who:null).filter(x=>x!==null);
 return details;
}
function attack(s,triggered,rng,askBlock){
 const queue=[...new Set(triggered)],done=new Set(),events=[];
 while(queue.length){
  const mi=queue.shift(),monster=s.board[mi];if(!monster||monster.type!=='wax'||done.has(monster.id))continue;done.add(monster.id);
  note(s,'Wax Eater โจมตีจาก '+label(mi));
  const rays=monsterRays(s,mi);
  for(const cell of rays){const other=s.board[cell];if(other&&other.type==='wax'&&!done.has(other.id))queue.push(cell)}
  for(let p=0;p<4;p++){if(s.players[p]==null||(!rays.has(s.players[p])&&s.players[p]!==mi))continue;
   const block=s.nerve[p]>0&&askBlock?!!askBlock(p,mi):false;
   if(block)s.nerve[p]--;
   const count=block?1:3;
   if(s.physicalDrawMode!==false){for(let k=0;k<count;k++)if(!queuePhysicalDraw(s,{kind:'discard',reason:'Wax Eater · '+LABELS[p]+' · '+(k+1)+'/'+count,discardedBy:'monster',target:p,monster:mi}))break}else for(let k=0;k<count;k++){const t=draw(s);if(!t)break;s.discardPile.push({...t,discardedBy:'monster',target:p})}
   s.lights[p]=false;events.push({prisoner:p,monster:mi,discarded:count,blocked:block});
   note(s,LABELS[p]+' ถูกโจมตี · ทิ้ง '+count+' แผ่น · LIGHTS OUT');
  }
 }
 return events;
}
function triggeredByPosition(s,index){const out=[];for(let i=0;i<N;i++){if(s.board[i]?.type==='wax'&&(i===index||monsterRays(s,i).has(index)))out.push(i)}return out}
function triggeredByMove(s,from,dest){const out=[];for(let i=0;i<N;i++){if(s.board[i]?.type!=='wax')continue;const rays=monsterRays(s,i);if(rays.has(dest)||i===dest||(from!=null&&rays.has(from)))out.push(i)}return out}
function triggerForMove(s,who,dest,rng,askBlock,from){return attack(s,triggeredByMove(s,from,dest),rng,askBlock)}
function checkEnd(s){
 if(s.gameStatus)return s.gameStatus;
 const readyFall=(s.pendingFalls||[]).find(f=>f.prisoner===current(s)&&(f.readyTurnSerial||0)<=(s.turnSerial||0));if(readyFall&&!s.drawPile.length){s.gameStatus='defeat';s.gameReason='Prisoner ตก Pit แต่ไม่มี Tile ให้ LAND';note(s,'DEFEAT · '+s.gameReason);return 'defeat'}
 if((s.pendingFalls||[]).length&&!s.drawPile.length){s.gameStatus='defeat';s.gameReason='Prisoner ตก Pit แต่ไม่มี Tile เหลือให้ LAND';note(s,'DEFEAT · '+s.gameReason);return 'defeat'}
 if(s.pendingScramble&&!s.pendingScramble.canFall&&!scrambleOptions(s).length){s.gameStatus='defeat';s.gameReason='ไม่มีช่องติดกันหรือ Tile เหลือสำหรับ SCRAMBLE';note(s,'DEFEAT · '+s.gameReason);return 'defeat'}
 if(s.phase==='play'&&!s.turnAction&&!s.pendingScramble&&!s.pendingReplacement&&!s.pendingCollapse){const who=current(s);if(s.players[who]!=null&&!s.lights[who]&&s.nerve[who]===0&&!connectedMoves(s,who).length&&!legalEmptyMoves(s,who).length){s.gameStatus='defeat';s.gameReason=LABELS[who]+' อยู่ใน LIGHTS OUT และไม่มีทางเดินหรือ Nerve ให้ MOVE / STAY';note(s,'DEFEAT · '+s.gameReason);return 'defeat'}}
 if(s.keys.every(Boolean)&&s.players.every(p=>p!=null)&&s.players.every(p=>s.board[p]?.type==='gate')&&s.players.every(p=>p===s.players[0])){
  s.gameStatus='victory';s.gameReason='Prisoners ทั้ง 4 มี Key และรวมกันบน Gate เดียว';note(s,'VICTORY · '+s.gameReason);return 'victory';
 }
 const gates=s.board.filter(t=>t?.type==='gate').length+s.drawPile.filter(t=>t.type==='gate').length;
 if(gates===0){s.gameStatus='defeat';s.gameReason='Gate ทั้ง 4 บานสูญหาย';note(s,'DEFEAT · '+s.gameReason);return 'defeat'}
 const remainingKeys=s.board.filter(t=>t?.type==='key'&&!t.keyCollected).length+s.drawPile.filter(t=>t.type==='key').length;
 const needed=s.keys.filter(k=>!k).length;
 if(remainingKeys<needed){s.gameStatus='defeat';s.gameReason='Key ที่เหลือไม่พอสำหรับ Prisoner ที่ยังไม่มี Key';note(s,'DEFEAT · '+s.gameReason);return 'defeat'}
 
 if(s.finalFlickers&&s.drawPile.length===0){
  const currentFall=(s.pendingFalls||[]).find(f=>f.prisoner===current(s));if(currentFall&&(currentFall.readyTurnSerial||0)<=(s.turnSerial||0)&&!s.drawPile.length){s.gameStatus='defeat';s.gameReason='Prisoner ตก Pit แต่ไม่มี Tile สำหรับ LAND';note(s,'DEFEAT · '+s.gameReason);return 'defeat'}
  const gatesOnBoard=s.board.map((t,i)=>t?.type==='gate'?i:null).filter(i=>i!==null);
  if((s.pendingFalls||[]).length&&s.drawPile.length===0){s.gameStatus='defeat';s.gameReason='Prisoner ตกอยู่ในความมืดและไม่มี Tile สำหรับ LAND';note(s,'DEFEAT · '+s.gameReason);return 'defeat'}
  if(s.players.some(p=>p==null)){s.gameStatus='defeat';s.gameReason='Prisoner หายไปในความมืด';note(s,'DEFEAT · '+s.gameReason);return 'defeat'}
  const reachableFromGate=gatesOnBoard.some(g=>{const seen=new Set([g]),q=[g];while(q.length){const at=q.shift();for(const d of exits(s.board[at])){const n=step(at,d);if(s.board[n]&&connected(s.board,at,n)&&!seen.has(n)){seen.add(n);q.push(n)}}}return s.players.every(p=>seen.has(p))});
  if(!reachableFromGate){s.gameStatus='defeat';s.gameReason='ไม่มี Gate เดียวที่ Prisoners ทั้ง 4 สามารถเดินทางไปถึงร่วมกันได้';note(s,'DEFEAT · '+s.gameReason);return 'defeat'}
  const componentFrom=(start)=>{const seen=new Set([start]),q=[start];while(q.length){const at=q.shift();for(const d of exits(s.board[at])){const n=step(at,d);if(s.board[n]&&connected(s.board,at,n)&&!seen.has(n)){seen.add(n);q.push(n)}}}return seen};
  for(let p=0;p<4;p++){if(s.keys[p])continue;const seen=componentFrom(s.players[p]);const canReachKey=s.board.some((t,i)=>t?.type==='key'&&!t.keyCollected&&seen.has(i));const canReceive= s.players.some((pos,j)=>j!==p&&s.keys[j]&&seen.has(pos));if(!canReachKey&&!canReceive){s.gameStatus='defeat';s.gameReason='Prisoner '+LABELS[p]+' ไม่มีเส้นทางไปยัง Key หรือผู้ถือ Key';note(s,'DEFEAT · '+s.gameReason);return 'defeat'}}
 }
 return null;
}
function fall(s,who,pitIndex,triggered,rng,askBlock){
 s.moveAgainArmed=false;
 s.players[who]=null;if(!Array.isArray(s.pendingFalls))s.pendingFalls=s.pendingFall?[s.pendingFall]:[];const f={prisoner:who,pitIndex:pitIndex,axis:null,line:null,readyTurnSerial:(s.turnSerial||0)+1};const old=s.pendingFalls.findIndex(x=>x.prisoner===who);if(old>=0)s.pendingFalls[old]=f;else s.pendingFalls.push(f);s.pendingFall=s.pendingFalls.find(x=>x.prisoner===current(s))||s.pendingFall||f;s.phase='play';note(s,LABELS[who]+' ตก Pit ที่ '+label(pitIndex)+' · เลือกแนวแถวหรือคอลัมน์ แล้วจะ LAND ในเทิร์นถัดไป');if(triggered?.length)attack(s,triggered,rng||Math.random,askBlock||null);
}
function chooseFallAxis(s,axis){
 const guard=blocked(s);if(guard)return guard;
 if(!Array.isArray(s.pendingFalls))s.pendingFalls=s.pendingFall?[s.pendingFall]:[];const f=s.pendingFalls.find(x=>x.prisoner===current(s));if(!f||!['row','col'].includes(axis))return {ok:false,error:'ไม่มี Prisoner ที่กำลังตกในเทิร์นนี้'};s.pendingFall=f;
 f.axis=axis;f.line=axis==='row'?Math.floor(f.pitIndex/6):f.pitIndex%6;
 note(s,'เลือก Pit Jump '+(axis==='row'?'แถว ':'คอลัมน์ ')+(s.pendingFall.line+1));
 return {ok:true};
}
function landingSpaces(s){
 if(!s.pendingFall||s.pendingFall.prisoner!==current(s)||s.pendingFall.axis==null)return [];
 const f=s.pendingFall,empty=[],existing=[];
 for(let k=0;k<6;k++){const i=f.axis==='row'?f.line*6+k:k*6+f.line;if(!s.board[i]&&!occupied(s,i,-1)&&!isIlluminatedSpace(s,i))empty.push(i);else if(s.board[i]&&s.board[i].type!=='pit'&&(!occupied(s,i,-1)||s.board[i].type==='gate'))existing.push(i)}
 // Dized Falling: only when no empty spaces remain, land on an existing tile.
 return empty.length?empty:existing;
}
function finishLand(s,index,t,rng,askBlock){
 const who=current(s);s.board[index]=t;s.players[who]=index;s.pendingFalls=s.pendingFalls.filter(x=>x.prisoner!==who);s.pendingFall=s.pendingFalls.find(x=>x.prisoner===current(s))||null;s.phase='play';
 note(s,LABELS[who]+' LAND ที่ '+label(index)+' ด้วย '+t.type);
 if(t.type==='key'&&!s.keys[who]){s.keys[who]=true;t.keyCollected=true;note(s,LABELS[who]+' เก็บ Key')}
 if(t.type==='pit'){s.turnAction='fall';fall(s,who,index);discardDarkness(s,'LAND ลง Pit');return {ok:true,falling:true}}
 if(t.type==='wax'){triggerForMove(s,who,index,rng,askBlock,index);s.board[index]=makeTile('pit',t.id,false);s.pendingScramble={prisoner:who,from:index,canFall:false};s.phase='scramble';note(s,'LAND บน Wax Eater · โจมตีแล้วกลายเป็น Pit · ต้อง SCRAMBLE ไปยังช่องติดกัน');discardDarkness(s,'หลัง LAND บน Wax Eater');checkEnd(s);return {ok:true,pendingScramble:true}}
 fillOpen(s,who,rng,askBlock);discardDarkness(s,'หลัง LAND');settleRelight(s,askBlock);checkEnd(s);return {ok:true};
}
function land(s,index,rng,askBlock){
 const guard=blocked(s);if(guard)return guard;
 if(!Array.isArray(s.pendingFalls))s.pendingFalls=s.pendingFall?[s.pendingFall]:[];const f=s.pendingFalls.find(x=>x.prisoner===current(s));if(!f||(s.turnSerial||0)<(f.readyTurnSerial||0))return {ok:false,error:'ยังไม่ถึงเทิร์น LAND ของ Prisoner นี้'};s.pendingFall=f;
 if(!landingSpaces(s).includes(index))return {ok:false,error:'ต้องเลือกช่อง LAND ในแถว/คอลัมน์ที่เลือก'};
 const who=f.prisoner;if(!s.drawPile.length){s.gameStatus='defeat';s.gameReason='Prisoner ตก Pit แต่ไม่มีแผ่นเหลือให้ LAND';note(s,'DEFEAT · '+s.gameReason);return {ok:false,error:'Draw Stack หมด · DEFEAT'}}
 const existing=s.board[index];if(existing){note(s,'ไม่มีช่องว่าง · LAND บน Tile เดิมที่ '+label(index));s.players[who]=index;s.pendingFalls=s.pendingFalls.filter(x=>x.prisoner!==who);s.pendingFall=s.pendingFalls.find(x=>x.prisoner===current(s))||null;s.phase='play';note(s,LABELS[who]+' LAND ที่ '+label(index)+' ด้วย '+existing.type);if(existing.type==='key'&&!s.keys[who]){s.keys[who]=true;existing.keyCollected=true}fillOpen(s,who,rng,askBlock);discardDarkness(s,'หลัง LAND');settleRelight(s,askBlock);checkEnd(s);return {ok:true}}
 if(s.physicalDrawMode!==false){queuePhysicalDraw(s,{kind:'land',index,who,reason:'LAND · หยิบไพ่ 1 แผ่นเพื่อวาง'});return {ok:true,pendingPhysicalDraw:true}}
 const t=draw(s);if(!t)return {ok:false,error:'Draw Stack หมด · DEFEAT'};const rot=autoOrient(t.type,0,rng||Math.random);t.rot=rot===null?0:rot;return finishLand(s,index,t,rng||Math.random,askBlock);
}
function scrambleOptions(s){if(!s.pendingScramble)return [];const at=s.pendingScramble.from;return exits(s.board[at]).map(d=>step(at,d)).filter(i=>(!occupied(s,i,s.pendingScramble.prisoner)||s.board[i]?.type==='gate')&&(!s.board[i]?s.drawPile.length>0:connected(s.board,at,i)))}
function fallFromScramble(s,rng,askBlock){const guard=blocked(s);if(guard)return guard;if(s.gameStatus)return {ok:false,error:'เกมจบแล้ว'};if(!s.pendingScramble||!s.pendingScramble.canFall)return {ok:false,error:'กติกานี้ต้อง SCRAMBLE ไม่สามารถเลือก FALL ได้'};const who=s.pendingScramble.prisoner,at=s.pendingScramble.from;s.pendingScramble=null;s.phase='play';s.turnAction=s.turnAction||'move';fall(s,who,at,[],rng||Math.random,askBlock||null);discardDarkness(s,'FALL หลัง CHARGE');settleRelight(s,askBlock);checkEnd(s);return {ok:true,falling:true}}
function finishScramble(s,index,t,from,who,rng,askBlock){
 s.board[index]=t;s.players[who]=index;s.pendingScramble=null;s.phase='play';note(s,LABELS[who]+' SCRAMBLE ไป '+label(index));
 if(t.type==='wax'){const events=triggerForMove(s,who,index,rng,askBlock,from);s.board[index]=makeTile('pit',t.id,false);s.pendingScramble={prisoner:who,from:index,canFall:false};s.phase='scramble';note(s,'พบ Wax Eater อีกตัว · โจมตีแล้วกลายเป็น Pit · SCRAMBLE ซ้ำ');discardDarkness(s,'หลัง Wax Eater ใน SCRAMBLE');checkEnd(s);return {ok:true,events,pending:true}}
 if(t.type==='pit'){const triggered=triggeredByMove(s,from,index);s.turnAction='fall';fall(s,who,index,triggered,rng,askBlock);discardDarkness(s,'SCRAMBLE ลง Pit');settleRelight(s,askBlock);checkEnd(s);return {ok:true,falling:true,events:triggered}}
 if(t.type==='key'&&!s.keys[who]){s.keys[who]=true;t.keyCollected=true;note(s,LABELS[who]+' เก็บ Key')}
 const events=triggerForMove(s,who,index,rng,askBlock,from);if(s.lights[who])fillOpen(s,who,rng,askBlock);discardDarkness(s,'หลัง SCRAMBLE');settleRelight(s,askBlock);checkEnd(s);return {ok:true,events};
}
function scramble(s,index,rng,askBlock){
 const guard=blocked(s);if(guard)return guard;if(s.gameStatus)return {ok:false,error:'เกมจบแล้ว'};if(!s.pendingScramble||!scrambleOptions(s).includes(index))return {ok:false,error:'เลือกช่องติดกันสำหรับ SCRAMBLE'};
 const who=s.pendingScramble.prisoner,from=s.pendingScramble.from;let t=s.board[index];
 if(!t){if(!s.drawPile.length){s.gameStatus='defeat';s.gameReason='ไม่มี Tile ให้ SCRAMBLE';return {ok:false,error:'ไม่มีแผ่นให้ SCRAMBLE · DEFEAT'}}
  if(s.physicalDrawMode!==false){queuePhysicalDraw(s,{kind:'scramble',index,from,who,reason:'SCRAMBLE · หยิบไพ่ 1 แผ่นเพื่อวาง'});return {ok:true,pendingPhysicalDraw:true}}
  t=draw(s);if(!t)return {ok:false,error:'ไม่มีแผ่นให้ SCRAMBLE'};const d=exits(s.board[from]).find(x=>step(from,x)===index);t.rot=autoOrient(t.type,d,rng||Math.random)||0;
 }
 return finishScramble(s,index,t,from,who,rng||Math.random,askBlock);
}
function connectedMoves(s,who){
 const at=s.players[who];if(at==null||!s.board[at])return [];
 return exits(s.board[at]).map(d=>{const n=step(at,d),t=s.board[n];if(!t||!connected(s.board,at,n))return null;if(occupied(s,n,who)&&t.type!=='gate')return null;return n}).filter(x=>x!==null);
}
function legalEmptyMoves(s,who){
 const at=s.players[who];if(!s.drawPile.length||at==null||!s.board[at])return [];
 return exits(s.board[at]).map(d=>{const n=step(at,d);return !s.board[n]?n:null}).filter(x=>x!==null);
}
function finishMove(s,who,from,dest,old,wasLight,charge,rng,askBlock){
 const landedTile=s.board[dest],triggered=triggeredByMove(s,from,dest);
 if(landedTile?.type==='key'&&!s.keys[who]){s.keys[who]=true;landedTile.keyCollected=true;note(s,LABELS[who]+' เก็บ Key ที่ '+label(dest))}
 if(old?.crumbling){s.board[from]=makeTile('pit',old.id,false);note(s,'Crumbling Tile '+label(from)+' กลายเป็น Pit')}
 if(landedTile?.type==='pit'){fall(s,who,dest,triggered,rng,askBlock);settleRelight(s,askBlock,null,false,rng);checkEnd(s);return {ok:true,falling:true,events:[]}}
 if(landedTile?.type==='wax'){const events=attack(s,triggered,rng,askBlock);s.board[dest]=makeTile('pit',landedTile.id,false);s.pendingScramble={prisoner:who,from:dest,canFall:!!(charge&&wasLight)};s.phase='scramble';note(s,(charge&&wasLight?'CHARGE · ':'LIGHTS OUT · ')+'Wax Eater โจมตีแล้วกลายเป็น Pit · ต้อง SCRAMBLE');discardDarkness(s,'หลัง Wax Eater');checkEnd(s);return {ok:true,events,charged:!!(charge&&wasLight)}}
 const events=attack(s,triggered,rng,askBlock);settleRelight(s,askBlock,who,true,rng);checkEnd(s);return {ok:true,events};
}
function move(s,dest,rng,askBlock,charge){
 const guard=blocked(s);if(guard)return guard;
 if(s.gameStatus||s.phase!=='play')return {ok:false,error:'เกมยังไม่อยู่ในขั้นตอน MOVE'};
 if(s.turnAction&&!s.moveAgainArmed)return {ok:false,error:'เทิร์นนี้ใช้ MOVE / STAY ไปแล้ว · ใช้ Nerve เพื่อ MOVE อีกครั้ง'};
 const who=current(s),from=s.players[who],wasLight=s.lights[who],random=rng||Math.random;
 if(from==null)return {ok:false,error:'Prisoner ยังไม่อยู่บนกระดาน'};
 const allowed=wasLight?connectedMoves(s,who):connectedMoves(s,who).concat(legalEmptyMoves(s,who));
 if(!allowed.includes(dest))return {ok:false,error:'เดินได้เฉพาะช่องติดกันที่เชื่อม Pathway และไม่มี Prisoner อื่น'};
 if(s.board[dest]?.type==='wax'&&wasLight&&!charge)return {ok:false,error:'การเดินเข้า Wax Eater ต้องใช้ Nerve เพื่อ CHARGE'};
 if(s.board[dest]?.type==='wax'&&charge&&wasLight){if(s.nerve[who]<1)return {ok:false,error:'Nerve ไม่พอสำหรับ CHARGE'};s.nerve[who]--}
 const old=s.board[from],destTile=s.board[dest];
 if(!wasLight&&!destTile&&!s.drawPile.length)return {ok:false,error:'LIGHTS OUT: Draw Stack หมด ไม่สามารถเปิดช่องใหม่ได้'};
 s.players[who]=dest;s.turnAction='move';s.moveAgainArmed=false;
 s.lastAction={who,from,to:dest,kind:'move'};note(s,LABELS[who]+' MOVE '+label(from)+' → '+label(dest));
 if(!wasLight&&!destTile){if(s.physicalDrawMode!==false){const d=exits(old).find(x=>step(from,x)===dest);queuePhysicalDraw(s,{kind:'lights-out-move',who,from,dest,dir:d,reason:'LIGHTS OUT MOVE · หยิบไพ่ 1 แผ่นเพื่อเปิดช่อง'});return {ok:true,pendingPhysicalDraw:true}}const t=draw(s);if(!t)return {ok:false,error:'Draw Stack หมด'};const d=exits(old).find(x=>step(from,x)===dest);t.rot=autoOrient(t.type,d,random)||0;s.board[dest]=t;note(s,'LIGHTS OUT · จั่วและวาง '+t.type+' ที่ '+label(dest))}
 return finishMove(s,who,from,dest,old,wasLight,charge,random,askBlock);
}
function collapseAfterStay(s,rng,askBlock){const p=s.pendingCollapse;if(!p)return {ok:false};const at=p.index,who=p.prisoner,here=s.board[at],triggered=triggeredByPosition(s,at);if(here?.crumbling)s.board[at]=makeTile('pit',here.id,false);s.pendingCollapse=null;fall(s,who,at,triggered,rng,askBlock);return {ok:true}}
function finishStay(s,t,rng,askBlock,who,at,here){
 if(t){if(t.type==='wax'){const adjacent=exits(here).map(d=>step(at,d)).filter(i=>s.board[i]&&connected(s.board,at,i));if(adjacent.length){s.pendingReplacement={tile:t,candidates:adjacent,prisoner:who};s.phase='replace';note(s,'STAY จั่ว Wax Eater · เลือกแผ่นที่เชื่อมอยู่เพื่อแทนที่')}else s.discardPile.push({...t,reason:'no-connected-replacement'})}else s.discardPile.push({...t,reason:'stay-discard'})}
 if(here.crumbling){if(s.pendingReplacement){s.pendingCollapse={prisoner:who,index:at};note(s,'หลังแทนที่ Wax Eater จะ COLLAPSE และ FALL จาก Crumbling Tile')}else{note(s,'STAY บน Crumbling Tile · กลายเป็น Pit');s.pendingCollapse={prisoner:who,index:at};collapseAfterStay(s,rng,askBlock)}}
 settleRelight(s,askBlock,who,false,rng||Math.random);checkEnd(s);return {ok:true};
}
function stay(s,rng,askBlock){
 const guard=blocked(s);if(guard)return guard;
 const who=current(s);
 if(s.moveAgainArmed)return {ok:false,error:'Move Again ใช้ได้เฉพาะ MOVE'};if(s.phase!=='play'||s.gameStatus)return {ok:false,error:'ไม่สามารถ STAY ตอนนี้'};
 if(s.turnAction&&!s.moveAgainArmed)return {ok:false,error:'เทิร์นนี้ดำเนินการไปแล้ว · ใช้ Nerve เพื่อเลือก MOVE / STAY อีกครั้ง'};
 if(!s.lights[who]&&!s._nerveStay)return {ok:false,error:'LIGHTS OUT ต้อง MOVE ทุกเทิร์น หรือใช้ Nerve เพื่อ STAY'};
 const at=s.players[who],here=s.board[at];if(at==null||!here)return {ok:false,error:'Prisoner ยังไม่อยู่บนกระดาน'};
 if(s.lights[who]){if(!Array.isArray(s.pendingNerveGain))s.pendingNerveGain=[0,0,0,0];s.pendingNerveGain[who]=(s.pendingNerveGain[who]||0)+1}else s._nerveStay=false;s.turnAction='stay';s.lastAction={who,from:at,to:at,kind:'stay'};note(s,LABELS[who]+(s.lights[who]?' STAY · ได้ Nerve 1':' STAY ด้วย Nerve · ไม่ได้รับ Nerve เพิ่ม'));
 if(s.drawPile.length&&s.physicalDrawMode!==false){queuePhysicalDraw(s,{kind:'stay',who,at,reason:'STAY · หยิบไพ่ 1 แผ่นเพื่อทิ้ง'});return {ok:true,pendingPhysicalDraw:true}}
 const t=draw(s);return finishStay(s,t,rng||Math.random,askBlock,who,at,here);
}
function resolvePhysicalDraw(s,type,rng,askBlock){
 if(!s.pendingPhysicalDraw||!s.pendingPhysicalDraw.queue?.length)return {ok:false,error:'ไม่มีการจั่วจริงที่รออยู่'};
 const allowed=['key','wax','gate','straight','tee','cross'];if(!allowed.includes(type))return {ok:false,error:'เลือกชนิดไพ่ที่หยิบจริงก่อน'};
 const request=s.pendingPhysicalDraw.queue[0],supported=['discard','stay','land','scramble','lights-out-move'];if(!supported.includes(request.kind))return {ok:false,error:'ไม่รู้จักประเภทการจั่วจริง'};
 const at=s.drawPile.findIndex(t=>t.type===type);if(at<0)return {ok:false,error:'ไพ่ชนิดนี้หมดในกองจั่วดิจิทัลแล้ว'};
 const tile=s.drawPile.splice(at,1)[0];s.pendingPhysicalDraw.queue.shift();const random=rng||Math.random;if(!s.drawPile.length)s.finalFlickers=true;
 if(request.kind==='discard'){s.discardPile.push({...tile,discardedBy:request.discardedBy||request.kind,target:request.target,reason:request.reason});note(s,'ทิ้งไพ่จริง '+type+' · '+(request.reason||'การจั่ว'))}
 else if(request.kind==='stay')finishStay(s,tile,random,askBlock,request.who,request.at,s.board[request.at]);
 else if(request.kind==='land'){const rot=autoOrient(tile.type,0,random);tile.rot=rot===null?0:rot;finishLand(s,request.index,tile,random,askBlock)}
 else if(request.kind==='scramble'){const d=exits(s.board[request.from]).find(x=>step(request.from,x)===request.index);tile.rot=autoOrient(tile.type,d,random)||0;finishScramble(s,request.index,tile,request.from,request.who,random,askBlock)}
 else if(request.kind==='lights-out-move'){const old=s.board[request.from];const rot=autoOrient(tile.type,request.dir,random);tile.rot=rot===null?0:rot;s.board[request.dest]=tile;note(s,'LIGHTS OUT · หยิบจริงและวาง '+type+' ที่ '+label(request.dest));finishMove(s,request.who,request.from,request.dest,old,false,false,random,askBlock)}
 if(!s.pendingPhysicalDraw.queue.length)s.pendingPhysicalDraw=null;
 if(!s.pendingPhysicalDraw&&Array.isArray(s.pendingFillPlayers)&&s.pendingFillPlayers.length){const pending=s.pendingFillPlayers.splice(0);for(const who of pending)fillOpen(s,who,random,askBlock)}
 checkEnd(s);return {ok:true,type,remaining:s.pendingPhysicalDraw?.queue.length||0,pending:!!s.pendingPhysicalDraw};
}
function replaceWithWax(s,index,rng,askBlock){const guard=blocked(s);if(guard)return guard;if(s.gameStatus)return {ok:false,error:'เกมจบแล้ว'};if(!s.pendingReplacement||!s.pendingReplacement.candidates.includes(index))return {ok:false,error:'เลือกแผ่นที่เชื่อมกับ Prisoner เพื่อแทนที่ด้วย Wax Eater'};const p=s.pendingReplacement,t=s.board[index];if(t)s.discardPile.push({...t,reason:'replaced-by-wax',discardedFrom:label(index)});s.board[index]=makeTile('wax',p.tile.id,false);s.pendingReplacement=null;s.phase='play';note(s,'Wax Eater แทนที่ '+label(index));if(s.pendingCollapse)collapseAfterStay(s,rng,askBlock);settleRelight(s,askBlock,p.prisoner,false,rng||Math.random);checkEnd(s);return {ok:true}}
function passKey(s,from,to){
 const guard=blocked(s);if(guard)return guard;
 if(s.phase!=='play'||s.pendingScramble||s.pendingReplacement||s.pendingCollapse||s.gameStatus)return {ok:false,error:'ยังไม่สามารถส่ง Key ได้ในสถานะนี้'};
 if(!s.keys[from]||s.keys[to])return {ok:false,error:'การส่ง Key ต้องมีผู้ส่งที่ถือ Key และผู้รับที่ยังไม่มี Key'};
 if(!(s.players[from]===s.players[to]&&s.board[s.players[from]]?.type==='gate')&&!connected(s.board,s.players[from],s.players[to]))return {ok:false,error:'Prisoners ต้องอยู่ติดกันและเชื่อมด้วย Pathway'};
 s.keys[from]=false;s.keys[to]=true;note(s,LABELS[from]+' ส่ง Key ให้ '+LABELS[to]);checkEnd(s);return {ok:true};
}
function spendNerve(s,kind,opts){
 const guard=blocked(s);if(guard)return guard;
 const who=current(s);if(s.nerve[who]<1)return {ok:false,error:'Nerve ไม่พอ'};
 if(kind==='move-again'){if(s.phase!=='play'||!['move','stay'].includes(s.turnAction)||s.moveAgainArmed||s.players[who]==null||s.pendingReplacement||s.pendingScramble||s.pendingCollapse)return {ok:false,error:'ต้อง MOVE หรือ STAY ก่อน และต้องไม่อยู่ระหว่าง FALL / การแทนที่ Wax Eater'};s.nerve[who]--;s.extraMoves++;s.moveAgainArmed=true;note(s,LABELS[who]+' ใช้ Nerve เพื่อ MOVE อีกครั้ง');return {ok:true}}
 if(kind==='stay-lights-out'){if(s.moveAgainArmed)return {ok:false,error:'Move Again ใช้ได้เฉพาะ MOVE'};if(s.phase!=='play'||s.pendingScramble||s.pendingReplacement||s.pendingCollapse)return {ok:false,error:'ยังไม่สามารถ STAY ได้ในสถานะนี้'};if(s.lights[who])return {ok:false,error:'เทียนยังติดอยู่'};if(s.turnAction&&!s.moveAgainArmed)return {ok:false,error:'ใช้ MOVE ไปแล้ว ไม่สามารถ STAY ซ้ำในเทิร์นเดียวกัน'};s.nerve[who]--;s._nerveStay=true;note(s,LABELS[who]+' ใช้ Nerve เพื่อ STAY ขณะ LIGHTS OUT');return {ok:true}}
 if(kind==='sustain'){if(s.phase!=='flicker'||!s.finalFlickers||!s.turnAction||s.pendingScramble||s.pendingReplacement||s.pendingCollapse)return {ok:false,error:'Sustain ใช้ได้หลังดำเนินการในเทิร์นที่เข้าสู่ Final Flickers'};s.nerve[who]--;s.finalFlickersPending=false;note(s,LABELS[who]+' ใช้ Nerve SUSTAIN · ข้ามการทิ้ง Tile เพิ่ม');return {ok:true}}
 return {ok:false,error:'คำสั่ง Nerve ไม่ถูกต้อง'};
}
function endTurn(s,rng,askBlock){
 const guard=blocked(s);if(guard)return guard;
 if(s.gameStatus)return {ok:false,error:'เกมจบแล้ว'};
 if(s.phase==='setup')return {ok:false,error:'ยังตั้งต้นไม่ครบ 4 Prisoners'};
 if(s.pendingScramble)return {ok:false,error:'ต้อง SCRAMBLE หลังถูก Wax Eater โจมตี'};
 const fallingNow=(s.pendingFalls||[s.pendingFall].filter(Boolean)).find(x=>x.prisoner===current(s));if(fallingNow&&fallingNow.axis===null)return {ok:false,error:'ต้องเลือกแนวแถวหรือคอลัมน์สำหรับ Pit Jump ก่อนจบเทิร์น'};if(fallingNow&&(s.turnSerial||0)>=(fallingNow.readyTurnSerial||0))return {ok:false,error:'Prisoner ที่กำลัง FALL ต้อง LAND ก่อน'};
 if(s.pendingReplacement)return {ok:false,error:'ต้องเลือกแผ่นเพื่อแทนที่ด้วย Wax Eater ก่อน'};if(s.pendingCollapse)return {ok:false,error:'ต้องแก้ขั้นตอน COLLAPSE / FALL ก่อนจบเทิร์น'};
 if(s.finalFlickersPending)return {ok:false,error:'ต้องเลือก Tile ที่จะทิ้งใน Final Flickers ก่อน'};
 if(!s.turnAction)return {ok:false,error:'ต้องเลือก MOVE หรือ STAY ก่อนจบเทิร์น'};
 if(s.moveAgainArmed&&!fallingNow)return {ok:false,error:'ใช้ MOVE เพิ่มจาก Nerve ให้เสร็จก่อนจบเทิร์น'};
 const who=current(s);
 settleRelight(s,askBlock,null,false,rng||Math.random);
 if(s.finalFlickers&&s.drawPile.length===0&&!s._sustained&&!s.flickerDoneThisTurn){
  s.finalFlickersPending=true;s.phase='flicker';note(s,'FINAL FLICKERS · เลือก Tile ที่มีแสง 1 แผ่นเพื่อทิ้ง');return {ok:true,flicker:true};
 }
 const gain=Number(s.pendingNerveGain?.[who]||0);if(gain){s.nerve[who]=Math.min(2,s.nerve[who]+gain);s.pendingNerveGain[who]=0;note(s,LABELS[who]+' ได้รับ Nerve '+gain+' เมื่อจบเทิร์น')}s._sustained=false;s.flickerDoneThisTurn=false;const finished=who;s.turnSerial=(s.turnSerial||0)+1;s.turn=(s.turn+1)%4;if(finished===3&&s.controllers===3)s.owners[3]=((s.owners[3]||0)+1)%3;s.pendingFall=(s.pendingFalls||[]).find(x=>x.prisoner===current(s))||null;s.turnAction=null;s.extraMoves=0;s.moveAgainArmed=false;s.phase='play';note(s,'เริ่มเทิร์น '+LABELS[current(s)]);
 checkEnd(s);return {ok:true};
}
function removeForFlicker(s,index){
 const guard=blocked(s);if(guard)return guard;
 if(s.gameStatus)return {ok:false,error:'เกมจบแล้ว'};
 if(s.phase!=='flicker'||!s.finalFlickersPending||!s.board[index])return {ok:false,error:'เลือก Tile ที่จะทิ้งไม่ได้'};
 const hasUnoccupied=s.board.some((t,i)=>t&&!s.players.includes(i));if(s.players.includes(index)&&hasUnoccupied)return {ok:false,error:'ต้องทิ้ง Tile ที่ไม่มี Prisoner ก่อน'};
 const t=removeTile(s,index,'final-flickers');const affected=s.players.map((p,i)=>p===index?i:null).filter(i=>i!==null);for(const who of affected)fall(s,who,index);
 s.finalFlickersPending=false;s.flickerDoneThisTurn=true;s.phase=s.pendingFall?'play':'play';note(s,'FINAL FLICKERS ทิ้ง '+label(index));checkEnd(s);return {ok:true};
}
function sustain(s){const r=spendNerve(s,'sustain');if(r.ok){s._sustained=true;s.flickerDoneThisTurn=true;s.finalFlickersPending=false;s.phase='play'}return r}
function undoSnapshot(s){return clone(s)}
const api={SIZE,N,DIRS,MASKS,CRUMBLING,LABELS,clone,exits,step,label,connected,fresh,makeTile,litSet,darkTiles,openDirections,orientations,autoOrient,fillOpen,resolvePhysicalDraw,startAt,monsterRays,monsterThreat,attack,triggerForMove,checkEnd,fall,chooseFallAxis,landingSpaces,land,connectedMoves,legalEmptyMoves,move,stay,passKey,spendNerve,endTurn,removeForFlicker,sustain,discardDarkness,removeTile,draw,setManualDrawType,resolveManualDraw,scramble,scrambleOptions,fallFromScramble,relightAdjacent,settleRelight,replaceWithWax,isIlluminatedSpace,triggeredByMove};
root.NightCageEngine=api;
})(typeof window!=='undefined'?window:globalThis);
