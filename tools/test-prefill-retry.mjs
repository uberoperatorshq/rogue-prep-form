// Browser checks for the pre-fill retry, against tools/mock-n8n.mjs. No live calls. About 45s.
// Needs Chrome and playwright-core (not a repo dependency): npm i --no-save playwright-core
//   W=$PWD S=<folder holding a checkout of the previous version in old/, for the control> \
//   node tools/test-prefill-retry.mjs
import { chromium } from "playwright-core";
import { spawn } from "node:child_process";
const W=process.env.W,S=process.env.S,M="http://localhost:8797";
const env={...process.env,PORT:"8797",VITE_SUBMIT_URL:M+"/prep-form",VITE_RESULTS_URL:M+"/prep-results",VITE_PREFILL_URL:M+"/prep-prefill",VITE_TRACK_URL:M+"/prep-track"};
const kids=[spawn("node",["tools/mock-n8n.mjs"],{cwd:W,env}),
 spawn("node",["node_modules/vite/bin/vite.js","--port","5291","--strictPort"],{cwd:W,env}),
 spawn("node",["node_modules/vite/bin/vite.js","--port","5292","--strictPort"],{cwd:S+"/old",env})];
kids.forEach(k=>k.stderr.on("data",d=>console.log("ERR",String(d).slice(0,200))));
const up=async u=>{for(let i=0;i<60;i++){try{await fetch(u);return}catch{await new Promise(r=>setTimeout(r,250))}}throw Error("down "+u)};
const N="http://localhost:5291/prep",O="http://localhost:5292/prep";
let b;const out=[];
const check=(n,c,x="")=>{out.push(c);console.log(c?"PASS":"FAIL",n,x)};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const q="[data-prefill=annualHouseholdIncome]",inc='input[placeholder="e.g. 150000"]',age='input[placeholder="e.g. 42"]';
const next=p=>p.locator("button").filter({hasNotText:/back/i}).last().click();
async function open(base,t,extra=""){const p=await (await b.newContext()).newPage();p.errs=[];p.on("pageerror",e=>p.errs.push(String(e)));await p.goto(`${base}?name=Test+Person&email=test@test.com&closer=TEST${t?"&t="+t:""}${extra}`);p.t0=Date.now();
 await p.locator("button").last().waitFor();return p}
async function step1(p){const sel=p.locator("select").first();if(!(await sel.inputValue()))await sel.selectOption("Ohio");await p.locator("button").last().click();await p.locator(inc).waitFor()}
const wait=async(p,ms)=>{try{await p.waitForFunction(s=>document.querySelector(s)?.value==="120000",inc,{timeout:ms});return true}catch{return false}};
async function finish(p){ // fills blanks, submits, returns payload
 for(let s=1;s<=4;s++){
  for(const i of await p.locator("input[type=number]").all()) if(!(await i.inputValue())) await i.fill(String(s==1?50:1000));
  if(s==4){for(const x of await p.locator("select").all()) if(!(await x.inputValue())) await x.selectOption({index:1});
   for(const i of await p.locator("input").all()) {const ty=await i.getAttribute("type"); if(ty!=="radio"&&ty!=="checkbox"&&!(await i.inputValue())) await i.fill(ty==="number"||ty==="range"?"5":"Tense")}}
  const rq=s==4?p.waitForRequest(r=>r.url().endsWith("/prep-form"),{timeout:8000}):null;
  await next(p); if(rq) return (await rq).postDataJSON(); await sleep(250);
 }}
const T={
 async instant(){const p=await open(N,"ok-1");await step1(p);check("instant fill",await wait(p,3000));const d=await finish(p);check("instant: full submit",d.prefill.status==="filled"&&d.prefill.tries===1&&d.creditScore===701&&d.savings===8000&&d.age===44&&d.ageSource==="setter"&&!p.errs.length,JSON.stringify(d.prefill.tries)+" "+d.prefill.ms+"ms "+p.errs)},
 async slow(){const p=await open(N,"slow6000-1");await step1(p);check("6s lookup fills (new)",await wait(p,9000));const d=await finish(p);check("slow: payload",d.prefill.status==="filled"&&d.prefill.ms>=6000,d.prefill.ms+"ms")},
 async slowOld(){const p=await open(O,"slow6000-old");await step1(p);check("CONTROL: 6s lookup stays blank on current live code",!(await wait(p,9000)))},
 async hang(){const p=await open(N,"hang1-1");await step1(p);check("first try hangs, second fills",await wait(p,20000),(Date.now()-p.t0)+"ms")},
 async fail(){const p=await open(N,"fail2-1");await step1(p);check("two 503s then fills",await wait(p,12000),(Date.now()-p.t0)+"ms")},
 async soft(){const p=await open(N,"soft1-1");await step1(p);check("lookup error reply then fills",await wait(p,6000))},
 async never(){const p=await open(N,"fail99-1");await step1(p);await p.locator(inc).fill("77000");check("down: can type",await p.locator(inc).inputValue()==="77000");await sleep(40000);const d=await finish(p);check("gives up after 5 tries, form still submits",d.prefill.reason==="error"&&d.prefill.tries===5&&d.annualHouseholdIncome===77000,JSON.stringify(d.prefill))},
 async expired(){const p=await open(N,"expired-1");await step1(p);await sleep(3500);const d=await finish(p);check("expired: one try only",d.prefill.reason==="expired"&&d.prefill.tries===1)},
 async typed(){const p=await open(N,"slow5000-typed");await step1(p);await p.locator(inc).fill("95000");await p.locator(age).fill("51");await sleep(6500);check("typed income kept",await p.locator(inc).inputValue()==="95000");check("no 'from your call' line under typed income",await p.getByText(/From your call/).count()===0);const d=await finish(p);check("typed: later empty boxes filled, setter value sent for comparison",d.annualHouseholdIncome===95000&&d.age===51&&d.ageSetter===44&&d.creditScore===701&&d.prefill.values.annualHouseholdIncome===120000)},
 async cursor(){const p=await open(N,"slow5000-cursor");await step1(p);await p.locator(inc).click();await sleep(6500);check("box with cursor left alone",await p.locator(inc).inputValue()==="");await p.keyboard.type("83000");check("typed digits not mixed",await p.locator(inc).inputValue()==="83000");check("other box still filled",await p.locator(age).inputValue()==="44")},
 async early(){const p=await open(N,"slow9000-early");await step1(p);const d=await finish(p);check("submitted before reply: own answers, marked timeout",d.prefill.status==="none"&&d.prefill.reason==="timeout"&&d.annualHouseholdIncome===50,JSON.stringify(d.prefill.reason));await sleep(9000);check("late reply after submit: no errors",!p.errs.length)},
 async setterLink(){const p=await open(N,"","&s=11111111-1111-4111-8111-111111111111");await step1(p);check("setter link fills",await wait(p,3000));const d=await finish(p);check("setter link: submit has the setter's numbers",d.prefill.status==="filled"&&d.creditScore===701&&d.age===44&&!p.errs.length)},
 async setterOld(){const p=await open(O,"","&s=11111111-1111-4111-8111-111111111112");await step1(p);check("CONTROL: setter link stays blank on old code",!(await wait(p,3000)))},
 async none(){const p=await open(N,"");await step1(p);const d=await finish(p);check("no token: unchanged",d.prefill.reason==="no_token")},
};
try{await Promise.all([up(M+"/prep-track/log"),up(N),up(O)]);b=await chromium.launch({channel:"chrome",headless:true});
 {const w=await open(N,"");await w.close();const w2=await open(O,"");await w2.close()}
 await Promise.all(Object.entries(T).map(([k,f])=>f().catch(e=>check(k+" crashed",false,String(e).slice(0,300)))));
}finally{await b?.close();kids.forEach(k=>k.kill())}
console.log(out.filter(Boolean).length+"/"+out.length+" passed");
