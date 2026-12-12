const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
require('../game-engine.js');
const E = global.NightCageEngine;
function seeded(seed=17){let x=seed;return ()=>((x=(x*48271)%2147483647)/2147483647)}
function tile(type,id,rot=0,crumbling){return {...E.makeTile(type,id,crumbling),rot}}
function playState(){const s=E.fresh(seeded());s.phase='play';s.physicalDrawMode=false;return s}
test('Custom setup builds the physical draw stack from the exact entered tile counts',()=>{
 const counts={key:2,wax:1,gate:0,straight:3,tee:5,cross:4};
 const s=E.fresh(seeded(),2,{deckMode:'custom',counts});
 assert.equal(s.deckMode,'custom');
 assert.deepEqual(s.setupConfig.counts,counts);
 assert.equal(s.drawPile.length,15);
 const actual={};for(const t of s.drawPile)actual[t.type]=(actual[t.type]||0)+1;
 assert.deepEqual(actual,{key:2,wax:1,straight:3,tee:5,cross:4});
 assert.equal(s.controllers,2);
 assert.equal(s.setupConfig.startTiles,4);
 assert.equal(s.setupConfig.boardSize,6);
});
test('Standard setup still uses the official 78-tile composition',()=>{
 const s=E.fresh(seeded(),1,{deckMode:'standard',counts:{key:1}});
 assert.equal(s.deckMode,'standard');
 assert.equal(s.drawPile.length,78);
 assert.deepEqual(s.setupConfig.counts,{key:6,wax:12,gate:4,straight:10,tee:32,cross:14});
});
test('Physical draw mode queues Wax Eater attack discards and consumes the actual reported tile types',()=>{
 const s=playState();s.physicalDrawMode=true;s.board[0]=tile('wax','W');s.board[1]=tile('cross','P');s.players[0]=1;
 const before=s.drawPile.length,discard=s.discardPile.length,events=E.attack(s,[0],seeded(),()=>false);
 assert.equal(events[0].discarded,3);assert.equal(s.lights[0],false);assert.equal(s.drawPile.length,before);assert.equal(s.pendingPhysicalDraw.queue.length,3);
 for(const type of ['key','tee','straight'])assert.equal(E.resolvePhysicalDraw(s,type,seeded(),()=>false).ok,true);
 assert.equal(s.drawPile.length,before-3);assert.equal(s.discardPile.length,discard+3);assert.equal(s.pendingPhysicalDraw,null);
});
test('Physical STAY draw waits for the real tile and handles Wax Eater replacement',()=>{
 const s=playState();s.physicalDrawMode=true;s.board[7]=tile('cross','S');s.board[8]=tile('straight','A',1);s.players[0]=7;
 const before=s.drawPile.length;const r=E.stay(s,seeded(),()=>false);assert.equal(r.pendingPhysicalDraw,true);assert.equal(s.drawPile.length,before);
 assert.equal(E.resolvePhysicalDraw(s,'wax',seeded(),()=>false).ok,true);assert.equal(s.drawPile.length,before-1);assert.equal(s.pendingPhysicalDraw,null);assert.ok(s.pendingReplacement);assert.deepEqual(s.pendingReplacement.candidates,[8]);
});
test('Physical Lights Out MOVE places the real drawn tile in the newly entered space',()=>{
 const s=playState();s.physicalDrawMode=true;s.board[7]=tile('cross','S');s.players[0]=7;s.lights[0]=false;
 const before=s.drawPile.length;const r=E.move(s,8,seeded(),()=>false,false);assert.equal(r.pendingPhysicalDraw,true);assert.equal(s.players[0],8);assert.equal(s.board[8],null);
 assert.equal(E.resolvePhysicalDraw(s,'straight',seeded(),()=>false).ok,true);assert.equal(s.drawPile.length,before-1);assert.equal(s.board[8].type,'straight');assert.ok(E.orientations('straight',1).includes(s.board[8].rot));
});
test('Physical draw queue survives save/load between cards and resumes without losing draw counts',()=>{
 const s=playState();s.physicalDrawMode=true;s.board[0]=tile('wax','W');s.board[1]=tile('cross','P');s.players[0]=1;
 E.attack(s,[0],seeded(),()=>false);assert.equal(s.pendingPhysicalDraw.queue.length,3);
 assert.equal(E.resolvePhysicalDraw(s,'key',seeded(),()=>false).ok,true);
 const restored=JSON.parse(JSON.stringify(s));assert.equal(restored.pendingPhysicalDraw.queue.length,2);
 assert.equal(E.resolvePhysicalDraw(restored,'tee',seeded(),()=>false).ok,true);
 assert.equal(E.resolvePhysicalDraw(restored,'gate',seeded(),()=>false).ok,true);
 assert.equal(restored.pendingPhysicalDraw,null);assert.equal(restored.drawPile.length,s.drawPile.length-2);assert.equal(restored.discardPile.length,3);
});
test('Unresolved physical draw queue blocks all unrelated turn actions without mutation',()=>{
 const s=playState();s.physicalDrawMode=true;s.board[7]=tile('cross','S');s.players[0]=7;E.stay(s,seeded(),()=>false);
 const before=E.clone(s);assert.equal(E.move(s,8,seeded(),()=>false,false).ok,false);assert.equal(E.endTurn(s).ok,false);assert.deepEqual(s,before);
});
test('Physical LAND and SCRAMBLE each wait for the actual tile before placing it',()=>{
 const s=playState();s.physicalDrawMode=true;s.board[7]=tile('cross','S');s.players[0]=null;s.pendingFalls=[{prisoner:0,pitIndex:6,axis:'row',line:1,readyTurnSerial:0}];s.pendingFall=s.pendingFalls[0];
 assert.equal(E.land(s,6,seeded(),()=>false).pendingPhysicalDraw,true);assert.equal(E.resolvePhysicalDraw(s,'key',seeded(),()=>false).ok,true);assert.equal(s.board[6].type,'key');assert.equal(s.players[0],6);assert.equal(s.keys[0],true);
 const q=playState();q.physicalDrawMode=true;q.board[7]=tile('pit','P');q.pendingScramble={prisoner:0,from:7,canFall:false};q.phase='scramble';
 assert.equal(E.scramble(q,8,seeded(),()=>false).pendingPhysicalDraw,true);assert.equal(E.resolvePhysicalDraw(q,'tee',seeded(),()=>false).ok,true);assert.equal(q.board[8].type,'tee');assert.equal(q.players[0],8);assert.equal(q.pendingScramble,null);
});
test('Standard Draw Stack has 78 tiles and Dized 1-4 player opening stack composition',()=>{for(const controllers of [1,2,3,4]){const s=E.fresh(seeded(controllers+1),controllers),counts=s.drawPile.reduce((a,t)=>(a[t.type]=(a[t.type]||0)+1,a),{}),opening=s.drawPile.slice(0,8),openingCounts=opening.reduce((a,t)=>(a[t.type]=(a[t.type]||0)+1,a),{});assert.equal(s.drawPile.length,78);assert.deepEqual(counts,{key:6,wax:12,gate:4,straight:10,tee:32,cross:14});assert.equal(new Set(s.drawPile.map(t=>t.id)).size,78);assert.equal(opening.length,8);assert.deepEqual(openingCounts,{tee:4,cross:2,straight:2});}});
test('Start Tile has two adjacent exits and is Crumbling',()=>{const s=E.fresh(seeded(2));assert.equal(E.exits(E.makeTile('start','S')).length,2);assert.equal(E.makeTile('start','S').crumbling,true)});
test('Four Prisoners complete their first-turn setup on unlit spaces',()=>{const s=E.fresh(seeded(3));s.manualDrawMode=false;for(const p of [0,9,27,18])assert.equal(E.startAt(s,p,seeded(p+3)).ok,true);assert.equal(s.phase,'play');assert.equal(s.players.every(p=>p!==null),true);for(const p of s.players){assert.equal(s.board[p].type,'start');assert.equal(E.exits(s.board[p]).length,2)}});
test('Start Tile may be placed on any unoccupied space, even if illuminated',()=>{const s=E.fresh(seeded(4));s.board[14]=tile('start','S');s.players[0]=14;s.phase='setup';s.setupIndex=1;s.drawPile=[];assert.equal(E.isIlluminatedSpace(s,8),true);assert.equal(E.startAt(s,8,seeded(5)).ok,true)});
test('Opening stack contains two randomly selected passageway tiles per human player',()=>{for(const n of [1,2,3,4]){const s=E.fresh(seeded(n),n),opening=s.drawPile.slice(0,2*n);assert.equal(s.drawPile.length,78);assert.equal(opening.length,2*n);assert.equal(opening.every(t=>['straight','tee','cross'].includes(t.type)),true);assert.equal(new Set(s.drawPile.map(t=>t.id)).size,78)}});
test('Board wraps at all four edges',()=>{assert.equal(E.step(0,0),30);assert.equal(E.step(5,1),0);assert.equal(E.step(30,2),0);assert.equal(E.step(0,3),5)});
test('Movement requires a connected passage and collapses the Crumbling tile left behind',()=>{const s=playState();s.board[7]=tile('start','S');s.board[8]=tile('straight','T',1);s.players[0]=7;const r=E.move(s,8,seeded(),()=>false,false);assert.equal(r.ok,true);assert.equal(s.board[7].type,'pit');assert.equal(s.players[0],8);assert.equal(E.move(s,9,seeded(),()=>false,false).ok,false)});
test('Wax Eater attacks chain through connected lines',()=>{const s=playState();s.board[0]=tile('wax','W1');s.board[1]=tile('straight','S1',1);s.board[2]=tile('wax','W2');s.board[3]=tile('straight','S2',1);s.players[0]=3;const hits=E.attack(s,[0],seeded(),()=>false);assert.equal(hits.length,2);assert.equal(s.discardPile.length,6);assert.equal(s.lights[0],false)});
test('Nerve Block reduces monster discard from three to one',()=>{const s=playState();s.board[0]=tile('wax','W1');s.board[1]=tile('straight','S1',1);s.players[0]=1;s.nerve[0]=1;const hits=E.attack(s,[0],seeded(),()=>true);assert.equal(hits[0].discarded,1);assert.equal(s.discardPile.length,1);assert.equal(s.nerve[0],0)});
test('Lights Out move draws only the tile entered and can collect a Key',()=>{const s=playState();s.board[7]=tile('cross','S');s.players[0]=7;s.lights[0]=false;s.drawPile=[tile('key','K1'),...s.drawPile];const before=s.drawPile.length,r=E.move(s,8,seeded(),()=>false,false);assert.equal(r.ok,true);assert.equal(before-s.drawPile.length,1);assert.equal(s.board[8].type,'key');assert.equal(s.keys[0],true)});
test('STAY queues Nerve until the end of the turn',()=>{const s=playState();s.board[7]=tile('cross','S');s.players[0]=7;s.nerve[0]=1;s.drawPile=[tile('tee','STAY'),...s.drawPile];const before=s.drawPile.length,r=E.stay(s,seeded(),()=>false);assert.equal(r.ok,true);assert.equal(s.nerve[0],1);assert.equal(before-s.drawPile.length,1);assert.equal(E.endTurn(s).ok,true);assert.equal(s.nerve[0],2)});
test('Nerve Move Again arms one extra move and prevents ending before it is used',()=>{const s=playState();s.board[7]=tile('cross','S');s.board[8]=tile('straight','A',1);s.board[9]=tile('straight','B',1);s.players[0]=7;s.turnAction='move';assert.equal(E.spendNerve(s,'move-again').ok,true);assert.equal(E.endTurn(s).ok,false);assert.equal(E.move(s,8,seeded(),()=>false,false).ok,true);assert.equal(s.moveAgainArmed,false)});
test('Pit fall ends the turn and the Prisoner lands on their next turn',()=>{const s=playState();s.board[7]=tile('cross','S');s.board[8]=tile('pit','P');s.players[0]=7;const r=E.move(s,8,seeded(),()=>false,false);assert.equal(r.falling,true);assert.equal(s.players[0],null);assert.equal(s.pendingFalls.length,1);assert.equal(E.chooseFallAxis(s,'row').ok,true);assert.equal(E.endTurn(s).ok,true);s.turn=0;s.turnSerial=4;s.pendingFall=s.pendingFalls[0];s.drawPile=[tile('tee','LAND'),...s.drawPile];const dest=E.landingSpaces(s)[0],land=E.land(s,dest,seeded(),()=>false);assert.equal(land.ok,true);assert.equal(s.players[0],dest);assert.equal(s.pendingFalls.length,0)});
test('Multiple Prisoners can be falling at the same time',()=>{const s=playState();s.players=[0,7,null,null];s.board[0]=tile('pit','P1');s.board[7]=tile('pit','P2');E.fall(s,0,0);E.fall(s,1,7);assert.equal(s.pendingFalls.length,2)});
test('LIGHTS OUT Prisoner automatically re-lights when adjacent and connected',()=>{const s=playState();s.board[7]=tile('cross','A');s.board[8]=tile('cross','B');s.players[0]=7;s.players[1]=8;s.lights[1]=false;assert.deepEqual(E.relightAdjacent(s),[1]);assert.equal(s.lights[1],true)});
test('Final Flickers removes one tile after each turn and advances once',()=>{const s=playState();s.board[7]=tile('cross','A');s.board[8]=tile('gate','G');s.board[14]=tile('key','K');s.players=[8,8,8,8];s.keys=[true,true,true,false];s.drawPile=[];s.finalFlickers=true;s.turnAction='move';const f=E.endTurn(s);assert.equal(f.flicker,true);assert.equal(E.removeForFlicker(s,7).ok,true);assert.equal(E.endTurn(s).ok,true);assert.equal(s.turn,1)});
test('Sustain spends one Nerve and skips this Final Flickers removal',()=>{const s=playState();s.board[7]=tile('cross','A');s.board[8]=tile('gate','G');s.board[14]=tile('key','K');s.players=[8,8,8,8];s.keys=[true,true,true,false];s.drawPile=[];s.finalFlickers=true;s.finalFlickersPending=true;s.phase='flicker';s.turnAction='move';s.nerve[0]=1;assert.equal(E.sustain(s).ok,true);assert.equal(s.nerve[0],0);assert.equal(E.endTurn(s).ok,true);assert.equal(s.turn,1)});
test('Keys can be passed between adjacent connected Prisoners',()=>{const s=playState();s.board[7]=tile('cross','A');s.board[8]=tile('cross','B');s.players[0]=7;s.players[1]=8;s.keys[0]=true;assert.equal(E.passKey(s,0,1).ok,true);assert.equal(s.keys[0],false);assert.equal(s.keys[1],true)});
test('Victory requires all four Keys and all four Prisoners on the same Gate',()=>{const s=playState();s.board[7]=tile('gate','G');s.players=[7,7,7,7];s.keys=[true,true,true,true];assert.equal(E.checkEnd(s),'victory')});
test('Defeat occurs when all Gates are lost',()=>{const s=playState();s.board=Array(36).fill(null);s.drawPile=s.drawPile.filter(t=>t.type!=='gate');assert.equal(E.checkEnd(s),'defeat')});
test('Defeat occurs when no shared Gate can be reached after the Draw Stack empties',()=>{const s=playState();s.board[0]=tile('gate','G');s.players=[0,9,18,27];s.keys=[true,true,true,true];s.drawPile=[];s.finalFlickers=true;assert.equal(E.checkEnd(s),'defeat')});

test('Defeat is declared when a SCRAMBLE has no legal adjacent tile or empty space',()=>{
 const s=playState();s.board[7]=tile('cross','FROM');s.board[1]=tile('cross','A');s.board[8]=tile('cross','B');s.board[13]=tile('cross','C');s.players=[7,1,8,13];s.drawPile=[];s.pendingScramble={prisoner:0,from:7,canFall:false};assert.equal(E.checkEnd(s),'defeat');assert.match(s.gameReason,/SCRAMBLE/);
});
test('Defeat is declared when remaining Keys cannot satisfy all Prisoners still missing a Key',()=>{
 const s=playState();s.board[7]=tile('gate','G');s.board[8]=tile('key','K');s.board[9]=tile('key','K2');s.drawPile=s.drawPile.filter(t=>t.type!=='key');s.keys=[false,false,false,false];assert.equal(E.checkEnd(s),'defeat');assert.match(s.gameReason,/Key/);
});
test('Final Flickers declares defeat when a Prisoner has already disappeared into darkness',()=>{
 const s=playState();s.board[7]=tile('gate','G');s.players=[7,7,null,7];s.keys=[true,true,true,true];s.drawPile=[];s.finalFlickers=true;assert.equal(E.checkEnd(s),'defeat');assert.match(s.gameReason,/Prisoner/);
});
test('Game Master UI boots, starts a session and completes all four Start Tile placements',()=>{
 const source=fs.readFileSync(require('node:path').join(__dirname,'..','game-ui.js'),'utf8');
 const elements=new Map();
 const makeElement=()=>({innerHTML:'',textContent:'',value:'',className:'',style:{},checked:false,disabled:false,appendChild(){},setAttribute(){}});
 const document={getElementById(id){if(!elements.has(id))elements.set(id,makeElement());return elements.get(id)},createElement(){return makeElement()}};
 const store=new Map(),localStorage={getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,String(v))};
 const fakeMath=Object.create(Math);fakeMath.random=()=>0.31;
 const build=()=>new Function('window','document','localStorage','confirm','alert','Math',source+';return {startOriginalGame,pick,apply,rotate,undo,chooseDraw,manualDrawTypeChanged,legal,getState:()=>state,getSelected:()=>selected,getUndos:()=>undos};')({NightCageEngine:E},document,localStorage,()=>true,()=>{},fakeMath);
 let app=build();app.startOriginalGame();const resolveDraws=()=>{let guard=0;while(app.getState().pendingManualDraw&&guard++<40){const opts=app.getState().pendingManualDraw.options||[{index:app.getState().pendingManualDraw.index}];app.pick(opts[0].index);document.getElementById('manualDrawType').value='tee';app.manualDrawTypeChanged();app.chooseDraw()}};app.pick(0);app.rotate();app.apply();resolveDraws();
 for(const p of [9,27,18]){app.pick(p);app.apply();resolveDraws()}
 const s=app.getState();
 assert.equal(s.phase,'play',document.getElementById('message').textContent);assert.equal(s.sessionStarted,true);assert.equal(s.players.every(p=>p!==null),true);assert.equal(s.players.length,4);assert.equal(s.board[0].rot,1);
 assert.ok(localStorage.getItem('tnc-original-v3'));
 app=build();const restored=app.getState();assert.deepEqual(restored.players,s.players);assert.equal(restored.drawPile.length,s.drawPile.length);assert.equal(app.getSelected(),s.ui.selected);
 app.undo();const undone=app.getState();assert.ok(undone.pendingManualDraw);assert.equal(undone.board[undone.pendingManualDraw.index],null);
});

test('Game Master UI records the tile actually drawn for a physical draw request',()=>{
 const source=fs.readFileSync(require('node:path').join(__dirname,'..','game-ui.js'),'utf8'),elements=new Map();
 const makeElement=()=>({innerHTML:'',textContent:'',value:'',className:'',style:{},checked:false,disabled:false,appendChild(){},setAttribute(){}});
 const document={getElementById(id){if(!elements.has(id))elements.set(id,makeElement());return elements.get(id)},createElement(){return makeElement()}};
 const store=new Map(),localStorage={getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,String(v))},fakeMath=Object.create(Math);fakeMath.random=()=>0.31;
 const app=new Function('window','document','localStorage','confirm','alert','Math',source+';return {startOriginalGame,chooseDraw,manualDrawTypeChanged,getState:()=>state};')({NightCageEngine:E},document,localStorage,()=>true,()=>{},fakeMath);
 app.startOriginalGame();const s=app.getState();s.board=Array(36).fill(null);s.board[7]=tile('cross','S');s.players=[7,null,null,null];s.phase='play';s.turn=0;s.turnAction=null;s.physicalDrawMode=true;
 const before=s.drawPile.length;assert.equal(E.stay(s,seeded(),()=>false).pendingPhysicalDraw,true);
 document.getElementById('manualDrawType').value='tee';app.manualDrawTypeChanged();app.chooseDraw();
 assert.equal(s.pendingPhysicalDraw,null);assert.equal(s.drawPile.length,before-1);assert.equal(s.discardPile.at(-1).type,'tee');
});
test('Game Master Undo restores 30 actions and deterministic replay produces identical state',()=>{
 const source=fs.readFileSync(require('node:path').join(__dirname,'..','game-ui.js'),'utf8'),elements=new Map();
 const makeElement=()=>({innerHTML:'',textContent:'',value:'',className:'',style:{},checked:false,disabled:false,appendChild(){},setAttribute(){}});
 const document={getElementById(id){if(!elements.has(id))elements.set(id,makeElement());return elements.get(id)},createElement(){return makeElement()}};
 const store=new Map(),localStorage={getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,String(v))},fakeMath=Object.create(Math);fakeMath.random=()=>0.31;
 const app=new Function('window','document','localStorage','confirm','alert','Math',source+';return {snap,undo,getState:()=>state,getUndos:()=>undos};')({NightCageEngine:E},document,localStorage,()=>true,()=>{},fakeMath);
 const s=app.getState();s.board=Array(36).fill(null);s.board[7]=tile('gate','G');s.players=[7,null,null,null];s.keys=[true,true,true,true];s.lights=[true,true,true,true];s.nerve=[1,1,1,1];s.phase='play';s.turn=0;s.turnSerial=0;s.turnAction=null;s.moveAgainArmed=false;s.pendingManualDraw=null;s.pendingPhysicalDraw=null;s.pendingFalls=[];s.pendingFall=null;s.pendingScramble=null;s.pendingReplacement=null;s.pendingCollapse=null;s.physicalDrawMode=false;
 const initial=E.clone(s);
 const play30=()=>{for(let n=0;n<30;n++){const current=app.getState();current.turn=0;current.turnAction=null;current.moveAgainArmed=false;app.snap();const result=E.stay(current,()=>0.31,()=>false);assert.equal(result.ok,true,'STAY action '+n);current.turnAction=null}};
 play30();const final=E.clone(app.getState());assert.equal(app.getUndos().length,30);
 for(let i=0;i<30;i++)app.undo();assert.equal(app.getUndos().length,0);
 const restored=app.getState();for(const k of ['board','players','keys','lights','nerve','turn','turnSerial','phase','drawPile','discardPile','gameStatus','pendingNerveGain'])assert.deepEqual(restored[k],initial[k]);
 play30();const replay=E.clone(app.getState()),finalCore=E.clone(final),replayCore=E.clone(replay);delete finalCore.ui;delete replayCore.ui;assert.deepEqual(replayCore,finalCore);
});
test('A Prisoner may spend Nerve to Move Again after STAY',()=>{
 const s=playState();s.board[7]=tile('cross','A');s.board[8]=tile('cross','B');s.players[0]=7;s.nerve[0]=1;s.drawPile=[tile('tee','STAY'),...s.drawPile];
 assert.equal(E.stay(s,seeded(),()=>false).ok,true);
 assert.equal(s.nerve[0],1);
 assert.equal(E.endTurn(s).ok,true);assert.equal(s.turn,1);s.turn=0;s.turnAction='stay';s.nerve[0]=2;
 assert.equal(E.spendNerve(s,'move-again').ok,true);
 assert.equal(E.move(s,8,seeded(),()=>false,false).ok,true);
 assert.equal(s.players[0],8);
});
test('Moving out of a Wax Eater line triggers the Monster but lets the moving Prisoner evade',()=>{
 const s=playState();s.board[0]=tile('wax','W');s.board[1]=tile('cross','A');s.board[2]=tile('straight','B',1);s.board[7]=tile('cross','C');s.players[0]=1;s.players[1]=2;
 const r=E.move(s,7,seeded(),()=>false,false);
 assert.equal(r.ok,true);assert.equal(s.lights[0],true);assert.equal(s.lights[1],false);
});
test('Falling into a Pit triggers a Wax Eater but avoids its hit',()=>{
 const s=playState();s.board[0]=tile('wax','W');s.board[1]=tile('cross','A');s.board[2]=tile('pit','P');s.board[5]=tile('straight','B',1);s.players[0]=1;s.players[1]=5;
 const r=E.move(s,2,seeded(),()=>false,false);
 assert.equal(r.ok,true);assert.equal(r.falling,true);assert.equal(s.players[0],null);assert.equal(s.lights[0],true);assert.equal(s.lights[1],false);
});
test('A lit Prisoner must spend Nerve to Charge onto a Wax Eater; the Monster becomes a Pit',()=>{
 const s=playState();s.board[7]=tile('cross','A');s.board[8]=tile('wax','W');s.players[0]=7;
 const r=E.move(s,8,seeded(),()=>false,true);
 assert.equal(r.ok,true);assert.equal(r.charged,true);assert.equal(s.nerve[0],0);assert.equal(s.board[8].type,'pit');assert.equal(s.pendingScramble.canFall,true);
 assert.equal(E.fallFromScramble(s,seeded(),()=>false).ok,true);assert.equal(s.pendingFalls.length,1);
});
test('A Lights Out Prisoner entering a Wax Eater scrambles without spending Nerve',()=>{
 const s=playState();s.board[7]=tile('cross','A');s.players[0]=7;s.lights[0]=false;s.drawPile=[tile('wax','W'),...s.drawPile];
 const r=E.move(s,8,seeded(),()=>false,false);
 assert.equal(r.ok,true);assert.equal(s.nerve[0],1);assert.equal(s.board[8].type,'pit');assert.equal(s.pendingScramble.canFall,false);
 assert.equal(E.scrambleOptions(s).length>0,true);
});
test('STAY on a Crumbling Tile triggers a Monster but the falling Prisoner avoids the attack',()=>{
 const s=playState();s.board[0]=tile('wax','W');s.board[1]=tile('straight','A',1);s.players[0]=1;s.nerve[0]=1;s.drawPile=[tile('tee','STAY'),...s.drawPile];
 const r=E.stay(s,seeded(),()=>true);
 assert.equal(r.ok,true);assert.equal(s.players[0],null);assert.equal(s.lights[0],true);assert.equal(s.nerve[0],1);assert.equal(s.pendingFalls.length,1);
});
test('STAY on a Crumbling Tile resolves Wax replacement before collapsing and falling',()=>{
 const s=playState();s.board[7]=tile('start','S');s.board[8]=tile('cross','A');s.players[0]=7;s.drawPile=[tile('wax','W'),...s.drawPile];
 assert.equal(E.stay(s,seeded(),()=>false).ok,true);
 assert.ok(s.pendingReplacement);assert.ok(s.pendingCollapse);assert.equal(s.players[0],7);
 assert.equal(E.replaceWithWax(s,8,seeded(),()=>false).ok,true);
 assert.equal(s.board[8],null);assert.equal(s.discardPile.some(t=>t.type==='wax'),true);assert.equal(s.players[0],null);assert.equal(s.pendingFalls.length,1);
});

test('Lights Out empty-space MOVE is unavailable when the Draw Stack is exhausted',()=>{const s=playState();s.board[7]=tile('cross','A');s.players[0]=7;s.lights[0]=false;s.nerve[0]=0;s.drawPile=[];assert.deepEqual(E.legalEmptyMoves(s,0),[]);assert.equal(E.checkEnd(s),'defeat')});
test('A Lights Out Prisoner with no legal move and no Nerve loses at the start of their turn',()=>{
 const s=playState();s.board[7]=tile('cross','S');s.players[0]=7;s.lights[0]=false;s.nerve[0]=0;s.drawPile=[];
 assert.equal(E.checkEnd(s),'defeat');
});
test('A Lights Out Prisoner may STAY by spending one Nerve',()=>{
 const s=playState();s.board[7]=tile('cross','S');s.players[0]=7;s.lights[0]=false;s.nerve[0]=1;s.drawPile=[tile('tee','D'),...s.drawPile];
 assert.equal(E.spendNerve(s,'stay-lights-out').ok,true);
 assert.equal(E.stay(s,seeded(),()=>false).ok,true);
 assert.equal(s.nerve[0],0);assert.equal(s.turnAction,'stay');
});
test('Manual draw selection takes the requested tile type from the remaining deck',()=>{const s=E.fresh(seeded(41));const before=s.drawPile.length;const wanted=s.drawPile.find(t=>t.type==='wax');assert.ok(wanted);assert.equal(E.setManualDrawType(s,'wax').ok,true);const drawn=E.draw(s);assert.equal(drawn.type,'wax');assert.equal(s.drawPile.length,before-1);assert.equal(s.manualDrawType,null);assert.equal(E.setManualDrawType(s,'gate').ok,true);assert.equal(s.manualDrawType,'gate')});
test('Manual draw pauses path placement until the physical tile type is chosen',()=>{const s=E.fresh(seeded(41));const result=E.startAt(s,14,seeded(42),null,0);assert.equal(result.ok,true);assert.ok(s.pendingManualDraw);const pending=s.pendingManualDraw;const type=s.drawPile.find(t=>['key','wax','gate','straight','tee','cross'].includes(t.type)).type;const resolved=E.resolveManualDraw(s,type,seeded(43),null);assert.equal(resolved.ok,true);assert.equal(s.board[pending.index].type,type);});

test('Move Again permits MOVE only; STAY cannot leave the turn armed',()=>{
 const s=playState();s.manualDrawMode=false;s.board[7]=tile('cross','A');s.board[8]=tile('cross','B');s.players[0]=7;s.nerve[0]=2;
 assert.equal(E.move(s,8,seeded(),()=>false,false).ok,true);
 assert.equal(E.spendNerve(s,'move-again').ok,true);
 const before=E.clone(s),stay=E.stay(s,seeded(),()=>false);
 assert.equal(stay.ok,false);assert.equal(stay.error,'Move Again ใช้ได้เฉพาะ MOVE');assert.deepEqual(s,before);
 assert.equal(E.endTurn(s).ok,false);
});
test('A forced fall during Move Again clears the armed flag and allows the turn to finish',()=>{
 const s=playState();s.board[7]=tile('cross','A');s.board[8]=tile('pit','P');s.players[0]=7;s.nerve[0]=1;s.turnAction='move';s.moveAgainArmed=true;
 const r=E.move(s,8,seeded(),()=>false,false);assert.equal(r.ok,true);assert.equal(r.falling,true);assert.equal(s.moveAgainArmed,false);
 assert.equal(E.chooseFallAxis(s,'row').ok,true);assert.equal(E.endTurn(s).ok,true);
});
test('All public turn actions are blocked without mutation while a manual draw is pending',()=>{
 const calls=[
  s=>E.startAt(s,1),s=>E.move(s,8),s=>E.stay(s),s=>E.endTurn(s),s=>E.chooseFallAxis(s,'row'),
  s=>E.land(s,1),s=>E.scramble(s,1),s=>E.fallFromScramble(s),s=>E.replaceWithWax(s,1),
  s=>E.passKey(s,0,1),s=>E.spendNerve(s,'move-again'),s=>E.removeForFlicker(s,1),s=>E.sustain(s)
 ];
 for(const call of calls){const s=playState();s.pendingManualDraw={who:0,index:1,dir:0};const before=E.clone(s);const result=call(s);assert.equal(result.ok,false);assert.equal(result.error,'หยิบไพ่จริงและบันทึกไพ่ก่อนดำเนินการต่อ');assert.deepEqual(s,before)}
});
test('Pit Jump falls back to an existing tile only when the chosen line has no empty spaces',()=>{
 const s=playState();s.pendingFall={prisoner:0,pitIndex:6,axis:'row',line:1,readyTurnSerial:0};s.pendingFalls=[s.pendingFall];s.players[0]=null;
 for(let i=6;i<12;i++)s.board[i]=tile('cross','L'+i);
 const before=s.drawPile.length;assert.deepEqual(E.landingSpaces(s),[6,7,8,9,10,11]);
 const r=E.land(s,6,seeded(),()=>false);assert.equal(r.ok,true);assert.equal(s.players[0],6);assert.equal(s.drawPile.length,before);
});
test('Final Flickers cannot remove an occupied tile while any unoccupied tile remains',()=>{
 const s=playState();s.phase='flicker';s.finalFlickersPending=true;s.board[7]=tile('cross','A');s.board[8]=tile('gate','G');s.players[0]=8;
 const before=E.clone(s);const rejected=E.removeForFlicker(s,8);assert.equal(rejected.ok,false);assert.deepEqual(s,before);
 s.players=[7,8,7,8];const allowed=E.removeForFlicker(s,8);assert.equal(allowed.ok,true);
});
test('Game Master CHARGE UI does not crash and rolls back a failed CHARGE without stale Undo',()=>{
 const source=fs.readFileSync(require('node:path').join(__dirname,'..','game-ui.js'),'utf8');
 const elements=new Map(),makeElement=()=>({innerHTML:'',textContent:'',value:'',className:'',style:{},checked:false,disabled:false,appendChild(){},setAttribute(){},click(){}});
 const document={getElementById(id){if(!elements.has(id))elements.set(id,makeElement());return elements.get(id)},createElement(){return makeElement()}};
 const store=new Map(),localStorage={getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,String(v))};
 const fakeMath=Object.create(Math);fakeMath.random=()=>0.31;
 const app=new Function('window','document','localStorage','confirm','alert','Math',source+';return {pick,apply,getState:()=>state,getUndos:()=>undos};')({NightCageEngine:E},document,localStorage,()=>true,()=>{},fakeMath);
 const s=app.getState();s.phase='play';s.board[7]=tile('cross','A');s.board[8]=tile('wax','W');s.players[0]=7;s.nerve[0]=1;s.lights[0]=true;
 app.pick(8);assert.doesNotThrow(()=>app.apply());assert.equal(s.nerve[0],0);assert.equal(s.pendingScramble.canFall,true);
 const app2=new Function('window','document','localStorage','confirm','alert','Math',source+';return {pick,apply,getState:()=>state,getUndos:()=>undos};')({NightCageEngine:E},document,localStorage,()=>true,()=>{},fakeMath);
 const s2=app2.getState();s2.phase='play';s2.board[7]=tile('cross','A');s2.board[8]=tile('wax','W');s2.players[0]=7;s2.nerve[0]=0;s2.lights[0]=true;
 app2.pick(8);const before=E.clone(s2),undoCount=app2.getUndos().length;assert.doesNotThrow(()=>app2.apply());assert.deepEqual(s2,before);assert.equal(app2.getUndos().length,undoCount);
});
test('Game Master UI restores state and Undo stack when an engine action throws',()=>{
 const source=fs.readFileSync(require('node:path').join(__dirname,'..','game-ui.js'),'utf8');
 const elements=new Map(),makeElement=()=>({innerHTML:'',textContent:'',value:'',className:'',style:{},checked:false,disabled:false,appendChild(){},setAttribute(){}});
 const document={getElementById(id){if(!elements.has(id))elements.set(id,makeElement());return elements.get(id)},createElement(){return makeElement()}};
 const store=new Map(),localStorage={getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,String(v))};
 const fakeMath=Object.create(Math);fakeMath.random=()=>0.31;
 const app=new Function('window','document','localStorage','confirm','alert','Math',source+';return {pick,apply,getState:()=>state,getUndos:()=>undos};')({NightCageEngine:E},document,localStorage,()=>true,()=>{},fakeMath);
 const s=app.getState();s.phase='play';s.board[7]=tile('cross','A');s.board[8]=tile('straight','B',1);s.players[0]=7;s.lights[0]=true;
 app.pick(8);const before=E.clone(app.getState()),undoCount=app.getUndos().length,originalMove=E.move;let throwOnce=true;
 E.move=(...args)=>{if(throwOnce){throwOnce=false;throw Error('forced engine failure')}return originalMove(...args)};
 try{assert.doesNotThrow(()=>app.apply())}finally{E.move=originalMove}
 assert.deepEqual(app.getState(),before);assert.equal(app.getUndos().length,undoCount);assert.match(elements.get('message').textContent,/forced engine failure/);
});
test('Game Master legal cells hide MOVE after action and hide CHARGE when Nerve is insufficient',()=>{
 const source=fs.readFileSync(require('node:path').join(__dirname,'..','game-ui.js'),'utf8');
 const elements=new Map(),makeElement=()=>({innerHTML:'',textContent:'',value:'',className:'',style:{},checked:false,disabled:false,appendChild(){},setAttribute(){}});
 const document={getElementById(id){if(!elements.has(id))elements.set(id,makeElement());return elements.get(id)},createElement(){return makeElement()}};
 const store=new Map(),localStorage={getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,String(v))};
 const fakeMath=Object.create(Math);fakeMath.random=()=>0.31;
 const app=new Function('window','document','localStorage','confirm','alert','Math',source+';return {legal,getState:()=>state};')({NightCageEngine:E},document,localStorage,()=>true,()=>{},fakeMath);
 const s=app.getState();s.phase='play';s.board[7]=tile('cross','A');s.board[8]=tile('cross','B');s.board[13]=tile('wax','W');s.players[0]=7;s.turnAction='move';s.moveAgainArmed=false;
 assert.deepEqual(app.legal(),[]);s.moveAgainArmed=true;s.nerve[0]=0;assert.deepEqual(app.legal(),[8]);
});

test('Manual draw preview offers every open target and places only the confirmed target and rotation',()=>{
 const s=E.fresh(seeded(71));assert.equal(E.startAt(s,14,seeded(72),null,0).ok,true);
 const options=s.pendingManualDraw.options;assert.ok(options.length>=1);
 const chosen=options[options.length-1],rot=E.orientations('cross',chosen.dir).at(-1);
 const before=E.clone(s.board);assert.equal(before[chosen.index],null);
 const result=E.resolveManualDraw(s,'cross',{index:chosen.index,rot},seeded(73),()=>false);
 assert.equal(result.ok,true);assert.equal(s.board[chosen.index].type,'cross');assert.equal(s.board[chosen.index].rot,rot);
 for(let i=0;i<36;i++)if(i!==chosen.index)assert.deepEqual(s.board[i],before[i]);
});
test('Manual draw preview rejects invalid target or rotation without changing the pending state',()=>{
 const s=E.fresh(seeded(74));assert.equal(E.startAt(s,14,seeded(75),null,0).ok,true);
 const before=E.clone(s),option=s.pendingManualDraw.options[0];
 assert.equal(E.resolveManualDraw(s,'straight',{index:option.index,rot:1},seeded(76),()=>false).ok,false);
 assert.deepEqual(s,before);
 assert.equal(E.resolveManualDraw(s,'straight',{index:35,rot:0},seeded(76),()=>false).ok,false);
 assert.deepEqual(s,before);
});

test('Old and corrupt saves are backed up and never overwritten before an explicit choice',()=>{
 const source=fs.readFileSync(require('node:path').join(__dirname,'..','game-ui.js'),'utf8');
 const boot=(raw,corrupt=false)=>{const elements=new Map(),makeElement=()=>({innerHTML:'',textContent:'',value:'',className:'',style:{},checked:false,disabled:false,appendChild(){},setAttribute(){},click(){}});const document={getElementById(id){if(!elements.has(id))elements.set(id,makeElement());return elements.get(id)},createElement(){return makeElement()}};const store=new Map([['tnc-original-v3',raw]]),writes=[];const localStorage={getItem:k=>store.has(k)?store.get(k):null,setItem:(k,v)=>{writes.push(k);store.set(k,String(v))}};const fakeMath=Object.create(Math);fakeMath.random=()=>0.31;const app=new Function('window','document','localStorage','confirm','alert','Math',source+';return {getState:()=>state,startNewGameAfterBackup,downloadBackup};')({NightCageEngine:E},document,localStorage,()=>true,()=>{},fakeMath);return {app,store,writes,document}};
 for(const raw of [JSON.stringify({version:2,board:[]}),'{bad json']){
  const x=boot(raw);assert.equal(x.app.getState().version,3);assert.equal(x.store.get('tnc-original-v3'),raw);assert.equal(x.writes.includes('tnc-original-v3'),false);
  const backups=[...x.store.keys()].filter(k=>k.startsWith('tnc-original-backup-'));assert.equal(backups.length,1);assert.equal(x.store.get(backups[0]),raw);
  x.app.startNewGameAfterBackup();assert.notEqual(x.store.get('tnc-original-v3'),raw);assert.equal(x.store.get(backups[0]),raw);assert.equal(x.writes.includes('tnc-original-v3'),true);
 }
});
test('A storage quota error shows a warning without losing the in-memory game state',()=>{
 const source=fs.readFileSync(require('node:path').join(__dirname,'..','game-ui.js'),'utf8'),elements=new Map();
 const makeElement=()=>({innerHTML:'',textContent:'',value:'',className:'',style:{},checked:false,disabled:false,appendChild(){},setAttribute(){},click(){}});
 const document={getElementById(id){if(!elements.has(id))elements.set(id,makeElement());return elements.get(id)},createElement(){return makeElement()}};
 const localStorage={getItem:()=>null,setItem:(k)=>{if(k==='tnc-original-v3')throw Error('quota exceeded')}};
 const fakeMath=Object.create(Math);fakeMath.random=()=>0.31;
 const app=new Function('window','document','localStorage','confirm','alert','Math',source+';return {getState:()=>state};')({NightCageEngine:E},document,localStorage,()=>true,()=>{},fakeMath);
 assert.equal(app.getState().version,3);assert.equal(document.getElementById('bootError').style.display,'block');assert.match(document.getElementById('bootError').textContent,/quota exceeded/);
});

test('Manual draw preview rotation is UI-only and pending draws block unrelated turn controls',()=>{
 const source=fs.readFileSync(require('node:path').join(__dirname,'..','game-ui.js'),'utf8'),elements=new Map();
 const makeElement=()=>({innerHTML:'',textContent:'',value:'',className:'',style:{},checked:false,disabled:false,appendChild(){},setAttribute(){},click(){}});
 const document={getElementById(id){if(!elements.has(id))elements.set(id,makeElement());return elements.get(id)},createElement(){return makeElement()}};
 const store=new Map(),localStorage={getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,String(v))},fakeMath=Object.create(Math);fakeMath.random=()=>0.31;
 const app=new Function('window','document','localStorage','confirm','alert','Math',source+';return {pick,rotate,manualDrawTypeChanged,stayTurn,nextTurn,getState:()=>state,getUndos:()=>undos};')({NightCageEngine:E},document,localStorage,()=>true,()=>{},fakeMath);
 const s=app.getState();s.phase='play';s.board[7]=tile('cross','A');s.players[0]=7;s.pendingManualDraw={who:0,index:8,dir:1,options:[{index:8,dir:1},{index:13,dir:2}]};
 app.pick(8);document.getElementById('manualDrawType').value='straight';app.manualDrawTypeChanged();
 const boardBefore=E.clone(s.board);for(let i=0;i<4;i++)app.rotate();assert.deepEqual(s.board,boardBefore);
 const stateBefore=E.clone(s),undoCount=app.getUndos().length;app.stayTurn();app.nextTurn();assert.deepEqual(s,stateBefore);assert.equal(app.getUndos().length,undoCount);
});

test('Pit Jump existing-tile fallback excludes Pits and occupied non-Gate tiles',()=>{
 const s=playState();s.pendingFall={prisoner:0,pitIndex:6,axis:'row',line:1,readyTurnSerial:0};s.pendingFalls=[s.pendingFall];s.players[0]=null;
 s.board[6]=tile('cross','A');s.board[7]=tile('cross','B');s.board[8]=tile('pit','P');s.board[9]=tile('gate','G');s.board[10]=tile('cross','C');s.board[11]=tile('cross','D');s.players[1]=7;s.players[2]=9;
 assert.deepEqual(E.landingSpaces(s),[6,9,10,11]);
});

test('Rulebook threat preview: Wax Eater uses connected rays and wraps board',()=>{
 const s=playState();s.board[0]=tile('wax','W');s.board[1]=tile('cross','A');s.board[5]=tile('cross','B');s.players[0]=1;
 const t=E.monsterThreat(s,0);assert.equal(t.type,'wax');assert.ok(t.range.has(1));assert.ok(t.range.has(5));assert.deepEqual(t.affectedPrisoners,[0]);assert.equal(t.penalty,3);
});
test('Rulebook threat preview: Keeper attacks three facing directions and leaves rear safe',()=>{
 const s=playState();s.board[14]=tile('keeper','K',0);for(const i of [8,13,15,20])s.board[i]=tile('cross','C'+i);
 const t=E.monsterThreat(s,14);assert.ok(t.range.has(8));assert.ok(t.range.has(13));assert.ok(t.range.has(15));assert.ok(!t.range.has(20));assert.equal(t.safeSide,2);assert.equal(t.rangedPenalty,1);assert.equal(t.contactPenalty,3);
});
test('Rulebook threat preview: Pathless crosses full row and column through gaps',()=>{
 const s=playState();s.board[14]=tile('pathless','P');s.players[0]=2;
 const t=E.monsterThreat(s,14);assert.equal(t.range.size,10);assert.ok(t.range.has(2));assert.ok(t.range.has(12));assert.ok(t.range.has(26));assert.ok(!t.range.has(14));assert.deepEqual(t.affectedPrisoners,[0]);assert.equal(t.blockable,false);
});
test('Rulebook threat preview: Pit Fiend marks diagonal rays through empty spaces without wrapping',()=>{
 const s=playState();s.board[14]=tile('pitfiend','F');s.players[0]=0;s.players[1]=7;
 const t=E.monsterThreat(s,14);assert.ok(t.pitCells.has(14));assert.ok(t.pitCells.has(7));assert.ok(t.pitCells.has(0));assert.ok(t.pitCells.has(21));assert.ok(!t.pitCells.has(35));assert.deepEqual(t.affectedPrisoners,[0,1]);assert.equal(t.wraps,false);
});
test('Rulebook threat preview: Dirge footprint is a 3 by 3 area and reports board-edge overflow',()=>{
 const s=playState();s.board[14]=tile('dirge','D');s.players[0]=7;s.players[1]=35;
 const t=E.monsterThreat(s,14);assert.equal(t.footprint.size,9);assert.ok(t.footprint.has(7));assert.ok(t.footprint.has(21));assert.deepEqual(t.affectedPrisoners,[0]);assert.equal(t.mustFitBoard,true);
 const edge=E.monsterThreat(Object.assign(s,{board:s.board.map((x,i)=>i===0?tile('dirge','DE'):x)}),0);assert.equal(edge.footprint.size,4);assert.equal(edge.mustFitBoard,false);
});
