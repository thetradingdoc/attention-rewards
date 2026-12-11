// Server-observed, independently reconciled activity facts only.
// Do not feed browser timers or synthetic ad interactions into this function.
export function summarizeEarnings(rows,{mode,userId}){
  if(!["sandbox","live"].includes(mode)||typeof userId!=="string"||!Array.isArray(rows)||rows.length>10000)throw new Error("invalid analytics scope");
  const seen=new Set(), providers=new Map();
  let confirmed=0,cleared=0,reversed=0,seconds=0,timedCleared=0;
  for(const r of rows){
    if(!r||r.mode!==mode||r.userId!==userId||r.evidenceVerified!==true||typeof r.id!=="string"||typeof r.provider!=="string"||!Number.isSafeInteger(r.cents)||r.cents<=0||r.cents>100000000||!["pending","cleared","reversed"].includes(r.status))throw new Error("invalid evidence");
    if(seen.has(r.id))throw new Error("duplicate evidence");seen.add(r.id);
    const p=providers.get(r.provider)??{provider:r.provider,confirmedCents:0,clearedCents:0,reversedCents:0,observedSeconds:0,timedClearedCents:0,transactions:0};
    p.transactions++;p.confirmedCents+=r.cents;confirmed+=r.cents;
    if(r.status==="reversed"){p.reversedCents+=r.cents;reversed+=r.cents;}
    if(r.status==="cleared"){
      p.clearedCents+=r.cents;cleared+=r.cents;
      if(Number.isSafeInteger(r.observedSeconds)&&r.observedSeconds>0&&r.observedSeconds<=86400){
        p.observedSeconds+=r.observedSeconds;p.timedClearedCents+=r.cents;seconds+=r.observedSeconds;timedCleared+=r.cents;
      }
    }
    providers.set(r.provider,p);
  }
  const rate=(c,s)=>s?Math.round(c*6000/s)/100:null;
  return {mode,currency:"USD",confirmedCents:confirmed,clearedCents:cleared,reversedCents:reversed,observedSeconds:seconds,clearedCentsPerMinute:rate(timedCleared,seconds),providers:[...providers.values()].map(p=>({...p,clearedCentsPerMinute:rate(p.timedClearedCents,p.observedSeconds)}))};
}
