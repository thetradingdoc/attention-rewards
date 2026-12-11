// Advisory statistics only. Inputs must originate in trusted, reconciled server records.
// No activity execution, wallet mutation or inferred completion from browser events.
const MODES=new Set(["sandbox","live"]);
const validId=v=>typeof v==="string"&&v.length>0&&v.length<=160;
export function learnOutcomes(rows,{userId,mode,nowMs=Date.now(),windowDays=30}){
  if(!validId(userId)||!MODES.has(mode)||!Number.isFinite(nowMs)||!Number.isInteger(windowDays)||windowDays<1||windowDays>90||!Array.isArray(rows)||rows.length>10000)throw new Error("invalid scope");
  const seen=new Set(), groups=new Map();
  const cutoff=nowMs-windowDays*86400000;
  for(const r of rows){
    if(!r||r.userId!==userId||r.mode!==mode||r.evidenceVerified!==true||!validId(r.id)||!validId(r.provider)||!validId(r.type)||!["cleared","closed_unrewarded","reversed","pending"].includes(r.outcome)||!Number.isSafeInteger(r.cents)||r.cents<0||r.cents>100000000)throw new Error("invalid outcome");
    if(seen.has(r.id))throw new Error("duplicate outcome");seen.add(r.id);
    const at=Date.parse(r.observedAt);
    if(!Number.isFinite(at)||at>nowMs)throw new Error("invalid timestamp");
    if(at<cutoff||r.outcome==="pending")continue;
    if(r.outcome==="cleared"&&r.cents===0||r.outcome==="closed_unrewarded"&&r.cents!==0)throw new Error("invalid reward");
    const key=JSON.stringify([r.provider,r.type]);
    const g=groups.get(key)??{provider:r.provider,type:r.type,resolved:0,cleared:0,timed:0,timedCents:0,seconds:0};
    g.resolved++;if(r.outcome==="cleared")g.cleared++;
    // Include reliable elapsed time for unsuccessful outcomes too.
    if(Number.isSafeInteger(r.observedSeconds)&&r.observedSeconds>0&&r.observedSeconds<=86400){
      g.timed++;g.seconds+=r.observedSeconds;
      if(r.outcome==="cleared")g.timedCents+=r.cents;
    }
    groups.set(key,g);
  }
  return [...groups.values()].sort((a,b)=>JSON.stringify([a.provider,a.type]).localeCompare(JSON.stringify([b.provider,b.type]))).map(g=>({
    ...g, observedSuccessRate:g.resolved>=5?g.cleared/g.resolved:null,
    observedCentsPerMinute:g.timed>=5?Math.round(g.timedCents*6000/g.seconds)/100:null,
    confidence:g.resolved>=20?"more_observations":g.resolved>=5?"limited":"insufficient"
  }));
}
export function compareOpportunities(offers,stats){
  if(!Array.isArray(offers)||offers.length>500||!Array.isArray(stats))throw new Error("invalid comparison");
  const by=new Map(stats.map(s=>[JSON.stringify([s.provider,s.type]),s]));
  return offers.map(o=>{
    if(!o||!validId(o.id)||!validId(o.provider)||!validId(o.type)||!Number.isSafeInteger(o.rewardCents)||o.rewardCents<=0||o.rewardCents>100000000)throw new Error("invalid offer");
    const s=by.get(JSON.stringify([o.provider,o.type]));
    const observed=s&&s.resolved>=5?s.observedSuccessRate:null;
    const estimate=Number.isSafeInteger(o.durationSeconds)&&o.durationSeconds>0?Math.round(o.rewardCents*6000/o.durationSeconds)/100:null;
    return {id:o.id,listedRewardCents:o.rewardCents,listedCentsPerMinute:estimate,
      historicalSuccessRate:observed??null,historicalCentsPerMinute:s?.observedCentsPerMinute??null,
      observations:s?.resolved??0,confidence:s?.confidence??"insufficient",
      note:"Historical outcomes are descriptive, not a payout prediction."};
  });
}
export function goalProgress({targetCents,clearedCents,plannedCents}){
  if(![targetCents,clearedCents,plannedCents].every(n=>Number.isSafeInteger(n)&&n>=0&&n<=100000000)||targetCents===0)throw new Error("invalid goal");
  return {targetCents,clearedCents,plannedCents,remainingCents:Math.max(0,targetCents-clearedCents),
    percent:Math.min(100,Math.round(clearedCents*100/targetCents)),
    conditionalGapCents:Math.max(0,targetCents-clearedCents-plannedCents),
    achieved:clearedCents>=targetCents};
}
