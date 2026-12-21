const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
let now=0,position,stored={},nodes={};
const context=vm.createContext({
 document:{querySelector:s=>nodes[s]??={value:'',open:false,showModal(){this.open=true},close(){this.open=false}}},
 window:{localStorage:{getItem:k=>stored[k],setItem:(k,v)=>stored[k]=v}},
 navigator:{geolocation:{watchPosition(cb){position=cb;return 1},clearWatch(){}}},
 location:{protocol:'file:',search:''},URLSearchParams,crypto:require('crypto').webcrypto,
 isSecureContext:true,scrollTo(){},clearTimeout(){},setTimeout(){},setInterval(){},clearInterval(){},
 performance:{now:()=>now},console
});
const check=code=>vm.runInContext(code,context);
check(fs.readFileSync('src/main/resources/static/app.js','utf8'));
(async()=>{
 assert.match(nodes.main.innerHTML,/Hi, Rahul/);
 assert.equal(check('clock(359.9)'),'6:00');
 assert.ok(Math.abs(check('metres([0,0],[0,.001])')-111.195)<.1);
 assert.equal(check('terrain([[0,0,2,0],[0,.001,20,111]],[0,0]).rise'),18);
 assert.equal(check('terrain([[0,0,2,0]],[1,1]).rise'),0);
 check("go('History');go('Goals');go('Record');begin(true)");
 now=5000;check('tick()');assert.equal(check('live.seconds'),100);
 assert.ok(check('live.distance')>250);
 check('pauseRun()');now+=5000;check('tick()');assert.equal(check('live.seconds'),100);
 check('pauseRun()');now+=1000;check('tick()');assert.equal(check('live.seconds'),120);
 check('finish()');assert.match(nodes.dialog.innerHTML,/Finish run/);
 check('end();begin(false)');
 const fix=(n,t,accuracy=5)=>position({coords:{latitude:0,longitude:n,accuracy,altitude:0},timestamp:t});
 fix(0,0);fix(.0001,5000);fix(1,6000);fix(2,7000,60);
 assert.ok(check('live.distance>11 && live.distance<12'));
 check('end()');
 await check("persist({distance:5,duration:28,date:day(),notes:'test'})");
 assert.equal(JSON.parse(stored['demo:runs']).length,12);
 assert.equal(check("validatedRun({route:'bad'}).route"),null);
 console.log('PASS dashboard, navigation, clocks, distance, hills, off-route, simulation, pause/resume, review, GPS filtering, local save and malformed route');
})().catch(e=>{console.error(e);process.exitCode=1});
