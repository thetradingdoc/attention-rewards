import test from "node:test";
import assert from "node:assert/strict";
import {planCatalog} from "./planning.server.js";
import {summarizeEarnings} from "./analytics.server.js";
const offer=(id,rewardCents,durationSeconds,extra={})=>({id,rewardCents,durationSeconds,type:"video",tags:["music"],launchReady:true,purchase:{required:false},...extra});
test("optimal plan is not greedy",()=>{
 const p=planCatalog([offer("a",10,360),offer("b",9,300),offer("c",9,300)],{minutes:10});
 assert.equal(p.estimatedCents,18);assert.equal(p.seconds,600);
});
test("unknown duration and preview remain distinct",()=>{
 const p=planCatalog([offer("a",10,null),offer("b",100,30,{launchReady:false}),offer("c",100,30,{purchase:{required:null}})],{minutes:10});
 assert.equal(p.estimatedCents,0);assert.equal(p.untimed.length,1);
});
test("explicit interests and activity filters",()=>{
 const p=planCatalog([offer("a",10,60),offer("b",20,60,{type:"survey"}),offer("c",30,60,{tags:["tech"]})],{minutes:10,interests:["music"],videosOnly:true});
 assert.deepEqual(p.selected.map(x=>x.id),["a"]);
});
const row=(id,cents,status,extra={})=>({id,cents,status,mode:"live",userId:"a",provider:"example",evidenceVerified:true,...extra});
test("analytics excludes pending and unknown time from observed rate",()=>{
 const s=summarizeEarnings([row("a",10,"cleared",{observedSeconds:60}),row("b",30,"cleared"),row("c",50,"pending"),row("d",20,"reversed")],{mode:"live",userId:"a"});
 assert.equal(s.clearedCents,40);assert.equal(s.clearedCentsPerMinute,10);assert.equal(s.reversedCents,20);
});
test("analytics rejects duplicate, mixed account, and unverified evidence",()=>{
 for(const rows of [[row("a",1,"cleared"),row("a",1,"cleared")],[row("a",1,"cleared",{userId:"b"})],[row("a",1,"cleared",{evidenceVerified:false})]])assert.throws(()=>summarizeEarnings(rows,{mode:"live",userId:"a"}));
});
