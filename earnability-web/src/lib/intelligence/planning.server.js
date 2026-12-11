// Pure recommendation planning; only caller-supplied, eligible inventory.
// No prediction of income from unverified engagement. Unknown duration stays unknown.
const validInt = (n,min,max) => Number.isSafeInteger(n) && n>=min && n<=max;
export function planCatalog(offers, {minutes, interests=[], noPurchase=true, videosOnly=false, noSurveys=false, goal="earnings"}){
  if(!Array.isArray(offers)||offers.length>500||!validInt(minutes,1,120)||!["earnings","relevance"].includes(goal)||!Array.isArray(interests)||interests.length>20||!interests.every(t=>typeof t==="string"&&t.length<=60)) throw new Error("invalid plan input");
  const tags=interests.map(t=>t.trim().toLowerCase()).filter(Boolean);
  const seen=new Set(), eligible=[], untimed=[];
  for(const o of offers){
    if(!o||typeof o.id!=="string"||!o.id||seen.has(o.id)||o.launchReady!==true||!validInt(o.rewardCents,1,100000000))continue;
    seen.add(o.id);
    if(noPurchase&&o.purchase?.required!==false)continue;
    if(videosOnly&&o.type!=="video"||noSurveys&&o.type==="survey")continue;
    const topics=Array.isArray(o.tags)?o.tags.filter(t=>typeof t==="string").map(t=>t.toLowerCase()):[];
    const matches=tags.filter(t=>topics.includes(t)).length;
    if(tags.length&&!matches)continue;
    const entry={id:o.id,rewardCents:o.rewardCents,durationSeconds:o.durationSeconds??null,matches};
    if(entry.durationSeconds===null){untimed.push(entry);continue;}
    if(validInt(entry.durationSeconds,1,minutes*60))eligible.push(entry);
  }
  const budget=minutes*60;
  // 0/1 knapsack; bounded to 500 x 7200, immutable linked choices.
  const dp=Array(budget+1).fill(null);dp[0]={cents:0,match:0,node:null};
  const better=(a,b)=>!b||(goal==="earnings"?(a.cents>b.cents||a.cents===b.cents&&a.match>b.match):(a.match>b.match||a.match===b.match&&a.cents>b.cents));
  for(const o of eligible)for(let t=budget;t>=o.durationSeconds;t--){
    const prev=dp[t-o.durationSeconds];if(!prev)continue;
    const next={cents:prev.cents+o.rewardCents,match:prev.match+o.matches,node:{offer:o,prev:prev.node}};
    if(better(next,dp[t]))dp[t]=next;
  }
  let best=dp[0],elapsed=0;
  for(let t=1;t<=budget;t++)if(dp[t]&&better(dp[t],best)){best=dp[t];elapsed=t;}
  const selected=[];for(let n=best.node;n;n=n.prev)selected.push(n.offer);
  selected.reverse();
  return {selected,untimed,estimatedCents:best.cents,seconds:elapsed,eligibleCount:eligible.length+untimed.length,note:"Conditional listed rewards, not verified earnings."};
}
