import assert from 'node:assert/strict';
import {elapsedMs,pauseTimer,parseTimer,reconcile} from '../src/lib/reader-timer.ts';
const d={id:'session',bookId:'book',cycle:1,from:10,elapsed:1000,runningSince:10000,page:'10',note:''};
assert.equal(elapsedMs(d,15000),6000);
assert.equal(elapsedMs(d,9000),1000);
const paused=pauseTimer(d,15000);assert.equal(elapsedMs(paused,90000),6000);
assert.equal(parseTimer(JSON.stringify(d),'book',2),null);
assert.equal(parseTimer('{broken','book',1),null);
assert.equal(parseTimer(JSON.stringify({...d,elapsed:-1}),'book',1),null);
assert.equal(parseTimer(JSON.stringify(d),'book',1).id,'session');
assert.equal(elapsedMs({...d,elapsed:86400000},15000),86400000);
// Entre equipos: manda la cuenta, salvo lo que este equipo aún no pudo guardar.
const cloud={id:'session',book_id:'book',cycle:1,from_page:10,elapsed_ms:60000,running:true};
const synced={...d,synced:true,page:'42',note:'borrador'};
const adopted=reconcile(synced,cloud,20000);
assert.equal(elapsedMs(adopted.draft,21000),61000);
assert.equal(adopted.draft.page,'42');assert.equal(adopted.draft.note,'borrador');assert.equal(adopted.push,false);
assert.equal(reconcile(null,cloud,20000).draft.id,'session');
assert.equal(reconcile(synced,null).draft,null); // Se cerró en otro equipo.
assert.deepEqual(reconcile(d,null),{draft:d,push:true}); // Temporizador de antes de guardarse en la cuenta.
const offline={...paused,dirty:true};
assert.deepEqual(reconcile(offline,cloud),{draft:offline,push:true});
assert.equal(reconcile({...offline,id:'other'},cloud).draft.id,'session'); // Gana la más larga.
const idle={...d,elapsed:0,runningSince:null};
assert.deepEqual(reconcile(idle,null),{draft:idle,push:false});
console.log('18 timer assertions passed');
