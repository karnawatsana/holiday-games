// Six phones, one host and one big screen, all driven by a real browser against a running site.
// Run it on the deployed site to check live updates over a real network:
//   BASE_URL=https://your-site.vercel.app HOST_PIN=1234 node scripts/six-phones.cjs
// It needs Playwright:  npm i -D playwright && npx playwright install chromium
// It refuses to run if the event already has scores, because it ends by resetting the event.
const { chromium } = require('playwright');
const B=(process.env.BASE_URL||'http://localhost:3000').replace(/\/$/,''); const PIN=process.env.HOST_PIN;
const S=require('os').tmpdir();
if(!PIN){console.error('Set HOST_PIN (and BASE_URL).');process.exit(1);}
const ok=(n,c)=>console.log((c?'PASS ':'FAIL ')+n);
const T0=Date.now(); const sec=ms=>(ms/1000).toFixed(1)+'s';
(async()=>{
  const b=await chromium.launch({args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']});
  const h=(await b.newContext()).request; const lg=await h.post(B+'/api/host/login',{data:{pin:PIN}}); if(!lg.ok()){console.error('Host login failed. Check HOST_PIN and BASE_URL.');process.exit(1);}
  { // safety: only run on an untouched event
    const g=await (await h.get(B+'/api/host/games')).json(); const ev=await (await h.get(B+'/api/host/event')).json();
    if(ev.phase!=='before'||g.results.length||ev.rehearsal.players){console.error('This event already has scores or practice data. The test ends with a reset, so it will not run here.');process.exit(1);}
  }
  const post=(p,d)=>h.post(B+p,{data:d,timeout:200000}).then(async r=>({s:r.status(),j:await r.json().catch(()=>({}))}));
  const NAMES=['ZZT A1','ZZT A2','ZZT B1','ZZT B2','ZZT C1','ZZT D1']; const TEAM={'ZZT A1':0,'ZZT A2':0,'ZZT B1':1,'ZZT B2':1,'ZZT C1':2,'ZZT D1':3};
  await post('/api/host/action',{type:'addPlayers',names:NAMES});
  const st=await (await h.get(B+'/api/host/state')).json(); const T=st.teams.filter(t=>t.active).sort((a,c)=>a.position-c.position);
  for(const n of NAMES) await post('/api/host/action',{type:'movePlayer',id:st.players.find(p=>p.name===n).id,teamId:T[TEAM[n]].id});
  const PID=n=>st.players.find(p=>p.name===n).id;
  // ---- 6 phones join in parallel; time each from opening /join to seeing the team
  const phones=[];
  const joinTimes=await Promise.all(NAMES.map(async n=>{
    const c=await b.newContext({viewport:{width:360,height:740},isMobile:true,hasTouch:true,permissions:['camera']}); const p=await c.newPage();
    p.on('pageerror',e=>console.log('ERR',n,e.message));
    const t=Date.now(); await p.goto(B+'/join'); await p.fill('#name',n); await p.click('text=Take your selfie'); await p.waitForSelector('text=Take photo'); await p.click('text=Take photo'); await p.click('text=Use this photo'); await p.click('button[type=submit]');
    await p.waitForURL('**/team',{timeout:90000}); await p.waitForFunction(tn=>document.body.innerText.toLowerCase().includes(tn.toLowerCase()),T[TEAM[n]].name,{timeout:90000});
    phones.push({n,p,c,team:TEAM[n]}); return Date.now()-t; }));
  console.log('join times',joinTimes.map(sec).join(' ')); ok('all 6 joined and see their team (max '+sec(Math.max(...joinTimes))+')',true);
  phones.sort((a,c)=>NAMES.indexOf(a.n)-NAMES.indexOf(c.n));
  const bc=await b.newContext({viewport:{width:1920,height:1080}}); const bp=await bc.newPage(); await bp.goto(B+'/board');
  const all=(pred,arg,pages=phones.map(x=>x.p))=>Promise.all(pages.map(async p=>{const t=Date.now();await p.waitForFunction(pred,arg,{timeout:60000});return Date.now()-t;}));
  const lat=async(name,call,pred,arg,withBoard=true)=>{ await call(); const t=Date.now(); const r=await all(pred,arg,[...phones.map(x=>x.p),...(withBoard?[bp]:[])]); console.log(`  ${name}: slowest screen ${sec(Math.max(...r))}`); return Math.max(...r); };
  const has=(s)=>[t=>document.body.innerText.toLowerCase().includes(t.toLowerCase()),s];
  for(const x of phones) await x.p.goto(B+'/play');
  await Promise.all(phones.map(x=>x.p.waitForSelector('text=Next up',{timeout:60000})));
  const games=(await (await h.get(B+'/api/host/games')).json()).games;
  // ---- host change -> every phone and the board
  let m=[];
  m.push(await lat('start game 1',()=>post('/api/host/play',{type:'startGame',id:games[0].id}),...has(games[0].name)));
  m.push(await lat('start timer',()=>post('/api/host/play',{type:'timerStart',seconds:300}),...[()=>!!document.querySelector('[role=timer]')]));
  m.push(await lat('send banner',()=>post('/api/host/play',{type:'announce',message:'Lunch is ready'}),...has('Lunch is ready')));
  await post('/api/host/play',{type:'timerStop'}); await post('/api/host/play',{type:'finishGame',id:games[0].id});
  // ---- results for games 1-6 (live checks on the first), then scoreboard on phones
  const raw={count_then_time:i=>({count:10-i,time:60+i}),time_with_penalty:i=>({time:50+i*3,torn:i%2}),combined_time:i=>({pair1:20+i,pair2:25+i,pair1_miss:false,pair2_miss:false}),points_high:i=>({points:12-i*2}),time_low:i=>({time:40+i*4}),rounds_won:i=>({rounds:4-i})};
  for(const x of phones) await x.p.goto(B+'/scoreboard');
  await Promise.all(phones.map(x=>x.p.waitForSelector('text=games scored',{timeout:60000}).catch(()=>x.p.waitForSelector('text=Everyone starts level',{timeout:60000}))));
  for(let gi=0;gi<6;gi++){ const g=games[gi]; const call=()=>post('/api/host/results',{gameId:g.id,rankMode:'values',entries:T.map((t,i)=>({teamId:t.id,raw:raw[g.scoringType](i)}))});
    if(gi===0) m.push(await lat('results -> scoreboard on phones',call,...has('1 of 8 games scored'))); else await call(); }
  // ---- Naughty or Nice: UI click on one phone, API for the rest
  const vg=games[6]; await post('/api/host/games',{type:'saveGame',id:vg.id,fields:{showToPlayers:true}});
  await post('/api/host/play',{type:'startGame',id:vg.id}); for(const x of phones) await x.p.goto(B+'/play');
  const lemons=[ 'ZZT A2','ZZT B1','ZZT C1','ZZT D1' ];
  for(let ti=0;ti<4;ti++){ const t=T[ti];
    await post('/api/host/vote',{type:'setLemon',teamId:t.id,playerId:PID(lemons[ti])});
    const q=await lat(`open vote round ${ti+1}`,()=>post('/api/host/vote',{type:'open',teamId:t.id}),...has('Who got the lemon'),true).catch(()=>null);
    // every guessing team's first phone guesses the lemon player for odd rounds, someone else otherwise
    for(const x of phones.filter(y=>y.team!==ti)){ const tok=await x.p.evaluate(()=>localStorage.getItem('hg_device')); const round=(await (await b.newContext()).request.get(B+'/api/vote',{headers:{'x-device-token':tok}}).then(r=>r.json())).vote.round;
      const pick=(ti%2===0&&x.team%2===0)||(ti%2===1&&x.team===0)?PID(lemons[ti]):round.candidates.find(c=>c.id!==PID(lemons[ti]))?.id||PID(lemons[ti]);
      await (await b.newContext()).request.post(B+'/api/vote',{headers:{'x-device-token':tok},data:{roundId:round.id,playerId:pick}}); }
    await post('/api/host/vote',{type:'close',teamId:t.id});
    const rv=await lat(`reveal round ${ti+1}`,()=>post('/api/host/vote',{type:'reveal',teamId:t.id}),...has('got the lemon')); m.push(rv); }
  const sc=await (await b.newContext()).request.get(B+'/api/scoreboard').then(r=>r.json()); ok('vote game complete after 4 rounds',sc.games.find(g=>g.id===vg.id).complete===true);
  // ---- Finale: answers typed on a phone, others by API
  const fg=games[7]; await post('/api/host/finale',{type:'start'}); const fin=(await (await h.get(B+'/api/host/finale')).json()); const R=fin.riddles;
  for(const x of phones) await x.p.goto(B+'/play'); await Promise.all(phones.map(x=>x.p.waitForSelector('text=Check answer',{timeout:60000})));
  const ui=phones[0].p; await ui.fill('#a-'+R[0].id,'candy cane'); await ui.click('li:has-text("Shepherds") button:has-text("Check answer")'); await ui.waitForSelector('li:has-text("Shepherds") >> text=Solved',{timeout:60000}); ok('answer typed on a phone solves riddle 1',true);
  const toks={}; for(const x of phones) toks[x.n]=await x.p.evaluate(()=>localStorage.getItem('hg_device'));
  const anon=(await b.newContext()).request; const call=(n,p,d)=>anon.post(B+p,{headers:{'x-device-token':toks[n]},data:d}).then(r=>r.json());
  const A=R.map(r=>r.answers[0]); const order=[['ZZT A1',0],['ZZT B1',1],['ZZT C1',2],['ZZT D1',3]];
  for(const [n] of order) for(let i=0;i<6;i++) if(!(n==='ZZT A1'&&i===0)) await call(n,'/api/finale/answer',{riddleId:R[i].id,answer:A[i]});
  for(const [n] of order){ await call(n,'/api/finale/letters',{letters:'TINSEL'}); const r=await call(n,'/api/finale/final',{word:'tinsel'}); ok(n+' finished (rank '+r.finale.final.rank+')',r.correct===true); }
  const fo=(await (await h.get(B+'/api/host/finale')).json()); await post('/api/host/finale',{type:'confirmOrder',order:fo.order});
  const sc2=await (await b.newContext()).request.get(B+'/api/scoreboard').then(r=>r.json()); ok('all 8 games scored',sc2.games.every(g=>g.complete)); console.log('final standings',JSON.stringify(sc2.teams.map(t=>[t.rank,t.name,t.total])));
  // ---- the ending
  m.push(await lat('finish event -> podium on phones and board',()=>post('/api/host/event',{type:'endEvent'}),...has('winners')));
  const pods=await Promise.all(phones.map(x=>x.p.locator('[aria-label="Final podium"] li').count())); ok('podium on all 6 phones',pods.every(n=>n>=3));
  await phones[0].p.screenshot({path:S+'/s10phone.png'}); await bp.screenshot({path:S+'/s10board.png'});
  console.log('host-change latencies (slowest screen):',m.map(sec).join(' '),' max',sec(Math.max(...m)));
  console.log('total test time',sec(Date.now()-T0));
  await post('/api/host/event',{type:'resetEvent',confirm:'RESET',signOut:false});
  for(const n of NAMES) await post('/api/host/action',{type:'removePlayer',id:PID(n)});
  console.log('test data removed');
  await b.close();
})().catch(e=>{console.error('FAIL',e.message);process.exit(1)});
