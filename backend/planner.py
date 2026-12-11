"""Bounded exact 0/1 time-budget optimization; never estimates unknown duration."""
def plan_offers(offers, budget_seconds, goal="earnings"):
    # For relevance, use order as a tie-break after maximum reward.
    # For relevance-first, score the rank as primary and reward as secondary.
    if type(budget_seconds) is not int or not 0<=budget_seconds<=7200: raise ValueError("Invalid time budget")
    known=[o for o in offers if type(o.get("seconds")) is int and 0<o["seconds"]<=budget_seconds
           and type(o.get("cents")) is int and o["cents"]>0]
    # Sparse reachable budgets; each item at most once, bounded by 7201 states.
    dp={0:(0,0,())}
    for i,o in enumerate(known):
        sec=o["seconds"]; rank=len(known)-i
        for elapsed,(pay,priority,ids) in list(dp.items()):
            t=elapsed+sec
            if t>budget_seconds: continue
            nxt=(pay+o["cents"],priority+rank,ids+(i,))
            old=dp.get(t)
            def score(v): return (v[0],v[1]) if goal=="earnings" else (v[1],v[0])
            if old is None or score(nxt)>score(old): dp[t]=nxt
    elapsed,best=max(dp.items(),key=lambda x:((x[1][0],x[1][1]) if goal=="earnings" else (x[1][1],x[1][0]),-x[0]))
    return [known[i] for i in best[2]],elapsed
