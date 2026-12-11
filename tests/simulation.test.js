'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
require('../game-engine.js');
const E=global.NightCageEngine;

function seeded(seed){let x=seed;return ()=>((x=(x*48271)%2147483647)/2147483647)}
function pick(a,rng){return a[Math.floor(rng()*a.length)]}
function resolveDraws(s,rng,log){
 let guard=0;
 while(s.pendingManualDraw&&guard++<100){
  const p=s.pendingManualDraw,options=p.options||[{index:p.index,dir:p.dir}],target=pick(options,rng);
  const types=[...new Set(s.drawPile.map(t=>t.type))];
  if(!types.length)break;
  const type=pick(types,rng),rots=E.orientations(type,target.dir);
  if(!rots.length)throw Error('no legal orientation for '+type+' at '+target.index);
  const rot=pick(rots,rng),r=E.resolveManualDraw(s,type,{index:target.index,rot},rng,()=>false);
  if(!r.ok)throw Error('manual draw failed: '+r.error);
  log.push('DRAW '+type+' @ '+E.label(target.index)+' rot '+rot);
 }
 if(s.pendingManualDraw)throw Error('manual draw loop exceeded 100 resolutions');
}
function assertInvariants(s){
 const all=[...s.board.filter(Boolean),...s.drawPile,...s.discardPile];
 assert.ok(all.length<=78,'tile count exceeds 78');
 const ids=all.map(t=>t.id);assert.equal(new Set(ids).size,ids.length,'duplicate tile id');
 if(s.phase==='play'||s.phase==='flicker'){
  for(let p=0;p<4;p++)if(s.players[p]===null)assert.ok((s.pendingFalls||[]).some(f=>f.prisoner===p),'null Prisoner without pending fall: '+p);
 }
 for(let i=0;i<36;i++)if(s.board[i]&&s.board[i].type!=='gate')assert.ok(s.players.filter(p=>p===i).length<=1,'multiple Prisoners on non-Gate '+i);
 assert.equal((s.turnSerial||0)%4,s.turn,'turnSerial/turn mismatch');
}
function simulate(controllers,seed){
 const rng=seeded(seed),s=E.fresh(rng,controllers),log=[],maxSteps=600;
 let errors=0,invariantErrors=0,stuck=false,steps=0;
 try{
  for(let p=0;p<4;p++){
   const empty=s.board.map((t,i)=>t?null:i).filter(i=>i!==null);
   const at=pick(empty,rng),rot=Math.floor(rng()*4);
   const r=E.startAt(s,at,rng,()=>false,rot);if(!r.ok)throw Error('setup: '+r.error);
   log.push('START P'+p+' @ '+E.label(at));resolveDraws(s,rng,log);assertInvariants(s);
  }
  while(!s.gameStatus&&steps++<maxSteps){
   if(s.pendingManualDraw){resolveDraws(s,rng,log);assertInvariants(s);continue}
   const who=s.turn,fall=(s.pendingFalls||[]).find(f=>f.prisoner===who);
   if(s.pendingScramble){
    const opts=E.scrambleOptions(s);
    if(opts.length&&(!s.pendingScramble.canFall||rng()<0.8)){
     const at=pick(opts,rng),r=E.scramble(s,at,rng,()=>false);if(!r.ok)throw Error('SCRAMBLE: '+r.error);log.push('SCRAMBLE P'+who+' @ '+E.label(at));
    }else if(s.pendingScramble.canFall){const r=E.fallFromScramble(s,rng,()=>false);if(!r.ok)throw Error('FALL FROM SCRAMBLE: '+r.error);log.push('FALL from SCRAMBLE P'+who)}
    else throw Error('SCRAMBLE has no legal option');
    resolveDraws(s,rng,log);assertInvariants(s);continue;
   }
   if(s.pendingReplacement){
    const opts=s.pendingReplacement.candidates||[];if(!opts.length)throw Error('replacement has no candidates');
    const at=pick(opts,rng),r=E.replaceWithWax(s,at,rng,()=>false);if(!r.ok)throw Error('REPLACE: '+r.error);log.push('REPLACE WAX @ '+E.label(at));
    resolveDraws(s,rng,log);assertInvariants(s);continue;
   }
   if(s.phase==='flicker'&&s.finalFlickersPending){
    if(s.nerve[who]>0&&rng()<0.2){const r=E.sustain(s);if(!r.ok)throw Error('SUSTAIN: '+r.error);log.push('SUSTAIN P'+who)}
    else{const free=s.board.map((t,i)=>t&&!s.players.includes(i)?i:null).filter(i=>i!==null),opts=free.length?free:s.board.map((t,i)=>t?i:null).filter(i=>i!==null);if(!opts.length)throw Error('Final Flickers has no tile to remove');const at=pick(opts,rng),r=E.removeForFlicker(s,at);if(!r.ok)throw Error('FLICKER: '+r.error);log.push('FLICKER @ '+E.label(at))}
    assertInvariants(s);continue;
   }
   if(fall&&fall.readyTurnSerial<=(s.turnSerial||0)){
    if(fall.axis===null){const r=E.chooseFallAxis(s,rng()<0.5?'row':'col');if(!r.ok)throw Error('FALL AXIS: '+r.error);log.push('PIT JUMP '+fall.axis)}
    const opts=E.landingSpaces(s);if(!opts.length){E.checkEnd(s);if(!s.gameStatus)throw Error('falling prisoner has no legal landing');continue}
    const at=pick(opts,rng),r=E.land(s,at,rng,()=>false);if(!r.ok)throw Error('LAND: '+r.error);log.push('LAND P'+who+' @ '+E.label(at));
    resolveDraws(s,rng,log);assertInvariants(s);continue;
   }
   if(fall&&fall.readyTurnSerial>(s.turnSerial||0)&&fall.axis===null){const r=E.chooseFallAxis(s,rng()<0.5?'row':'col');if(!r.ok)throw Error('FALL AXIS: '+r.error);log.push('CHOOSE PIT JUMP');}
   if(s.pendingCollapse)throw Error('unresolved pending collapse');
   const connected=E.connectedMoves(s,who),empty=s.lights[who]?[]:E.legalEmptyMoves(s,who);
   let moves=[...new Set([...connected,...empty])].filter(i=>!(s.board[i]?.type==='wax'&&s.lights[who]&&s.nerve[who]<1));
   if(s.turnAction&&s.moveAgainArmed){
    if(!moves.length){E.checkEnd(s);if(!s.gameStatus)throw Error('Move Again armed with no legal MOVE');continue}
    const dest=pick(moves,rng),before=s.players.slice(),charge=s.board[dest]?.type==='wax'&&s.lights[who],r=E.move(s,dest,rng,()=>false,!!charge);
    if(!r.ok)throw Error('extra MOVE: '+r.error);for(let p=0;p<4;p++)if(p!==who)assert.equal(s.players[p],before[p]);
    log.push('EXTRA MOVE P'+who+' @ '+E.label(dest));resolveDraws(s,rng,log);assertInvariants(s);continue;
   }
   if(!s.turnAction){
    if(moves.length){
     const dest=pick(moves,rng),before=s.players.slice(),charge=s.board[dest]?.type==='wax'&&s.lights[who],r=E.move(s,dest,rng,()=>false,!!charge);
     if(!r.ok)throw Error('MOVE: '+r.error);for(let p=0;p<4;p++)if(p!==who)assert.equal(s.players[p],before[p]);
     log.push('MOVE P'+who+' @ '+E.label(dest));resolveDraws(s,rng,log);assertInvariants(s);continue;
    }
    const before=s.players.slice();let r;
    if(s.lights[who])r=E.stay(s,rng,()=>false);
    else if(s.nerve[who]>0){r=E.spendNerve(s,'stay-lights-out');if(r.ok)r=E.stay(s,rng,()=>false)}
    else{E.checkEnd(s);if(!s.gameStatus)throw Error('no legal action for current Prisoner');continue}
    if(!r.ok)throw Error('STAY: '+r.error);for(let p=0;p<4;p++)if(p!==who)assert.equal(s.players[p],before[p]);
    log.push('STAY P'+who);resolveDraws(s,rng,log);assertInvariants(s);continue;
   }
   if(moves.length&&s.nerve[who]>0&&rng()<0.22){const r=E.spendNerve(s,'move-again');if(!r.ok)throw Error('MOVE AGAIN: '+r.error);log.push('SPEND NERVE MOVE AGAIN P'+who);continue}
   const r=E.endTurn(s,rng,()=>false);if(!r.ok)throw Error('END TURN: '+r.error);log.push('END TURN P'+who);resolveDraws(s,rng,log);assertInvariants(s);
  }
  if(!s.gameStatus)stuck=true;
 }catch(e){errors++;log.push('ERROR '+e.message);if(/duplicate tile|tile count|Prisoner|Gate|turnSerial|multiple Prisoners/.test(e.message))invariantErrors++}
 return {controllers,seed,status:s.gameStatus,steps,stuck,errors,invariantErrors,reason:s.gameReason,last10:log.slice(-10),logCount:log.length};
}
test('Seeded policy-random full-game fuzz: 500 games for each 1-4 player count',()=>{
 const totals={games:0,finished:0,victory:0,defeat:0,stuck:0,errors:0,invariantViolations:0},failures=[];
 for(const controllers of [1,2,3,4])for(let seed=1;seed<=500;seed++){
  const r=simulate(controllers,seed+controllers*100000);totals.games++;if(r.status)totals.finished++;if(r.status==='victory')totals.victory++;if(r.status==='defeat')totals.defeat++;if(r.stuck)totals.stuck++;totals.errors+=r.errors;totals.invariantViolations+=r.invariantErrors;
  if((r.stuck||r.errors||r.invariantErrors)&&failures.length<20)failures.push({controllers,seed:r.seed,status:r.status,reason:r.reason,last10:r.last10});
 }
 console.log('NIGHT CAGE FUZZ',JSON.stringify({totals,failures}));
 assert.equal(totals.stuck,0,'stuck games: '+JSON.stringify(failures));
 assert.equal(totals.errors,0,'exceptions/action errors: '+JSON.stringify(failures));
 assert.equal(totals.invariantViolations,0,'invariant violations: '+JSON.stringify(failures));
});
