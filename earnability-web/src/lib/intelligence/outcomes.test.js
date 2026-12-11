import test from "node:test";
import assert from "node:assert/strict";
import {learnOutcomes,compareOpportunities,goalProgress} from "./outcomes.server.js";
const nowMs=Date.parse("2026-12-11T18:00:00Z");
const scope={userId:"a",mode:"live",nowMs};
const row=(id,extra={})=>({id,userId:"a",mode:"live",evidenceVerified:true,provider:"example",type:"video",outcome:"cleared",cents:10,observedSeconds:60,observedAt:new Date(nowMs).toISOString(),...extra});
test("cold start does not invent success rates",()=>{
 const s=learnOutcomes([row("a")],scope);
 assert.equal(s[0].observedSuccessRate,null);
 assert.equal(s[0].observedCentsPerMinute,null);
});
test("resolved unsuccessful time is included and pending is excluded",()=>{
 const s=learnOutcomes([row("a"),row("b"),row("c"),row("d",{outcome:"closed_unrewarded",cents:0}),row("e",{outcome:"reversed"}),row("f",{outcome:"pending"})],scope)[0];
 assert.equal(s.resolved,5);assert.equal(s.observedSuccessRate,.6);assert.equal(s.observedCentsPerMinute,6);
});
test("stale data and unknown durations do not create rate",()=>{
 const s=learnOutcomes([row("a",{observedAt:"2026-01-01T00:00:00Z"}),...Array.from({length:5},(_,i)=>row("x"+i,{observedSeconds:null}))],scope)[0];
 assert.equal(s.resolved,5);assert.equal(s.observedCentsPerMinute,null);
});
test("isolates accounts and rejects duplicates",()=>{
 for(const rows of [[row("a"),row("a")],[row("a",{mode:"sandbox"})],[row("a",{userId:"b"})],[row("a",{evidenceVerified:false})]])assert.throws(()=>learnOutcomes(rows,scope));
});
test("listed and historical metrics remain separate",()=>{
 const s=learnOutcomes(Array.from({length:5},(_,i)=>row("x"+i)),scope);
 const [o]=compareOpportunities([{id:"offer",provider:"example",type:"video",rewardCents:30,durationSeconds:60}],s);
 assert.equal(o.listedCentsPerMinute,30);assert.equal(o.historicalCentsPerMinute,10);
});
test("goal counts only cleared funds as actual",()=>{
 assert.deepEqual(goalProgress({targetCents:100,clearedCents:25,plannedCents:50}),{targetCents:100,clearedCents:25,plannedCents:50,remainingCents:75,percent:25,conditionalGapCents:25,achieved:false});
 assert.equal(goalProgress({targetCents:100,clearedCents:99,plannedCents:1000}).achieved,false);
});
