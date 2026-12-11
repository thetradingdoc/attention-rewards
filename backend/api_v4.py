"""Consumer contract; no provider secret or financial mutation exposed to agent."""
from .personalization import Personalization
from .learning import Learning
from .recommend import recommend,validate_order
from .discovery import public

class APIv4:
    def __init__(self,discovery):
        self.d=discovery; self.p=Personalization(discovery); self.l=Learning(discovery)
    def dispatch(self,route,u,body):
        def exact(required,optional=()):
            if not set(required)<=set(body)<=set(required)|set(optional): raise ValueError("Unexpected or missing fields")
        if route==("POST","/v4/preferences/propose"):
            exact(("text",),("allow_ai",));return self.p.propose(u,body["text"],body.get("allow_ai",False))
        if route==("POST","/v4/preferences/confirm"):
            exact(("proposal_id","confirmed"),("edits",));return {"profile":self.p.confirm(u,body["proposal_id"],body["confirmed"],body.get("edits"))}
        if route==("GET","/v4/preferences"): return {"profile":self.d.get_profile(u)}
        if route==("POST","/v4/preferences"):
            exact(("consent","interests","types","minutes","goal","no_spend"))
            if type(body["consent"]) is not bool: raise ValueError("Consent must be boolean")
            return {"profile":self.d.save_profile(u,body)}
        if route==("POST","/v4/feedback"):
            exact(("mode","offer_id","value"));self.l.record(u,body["mode"],body["offer_id"],body["value"]);return {"ok":True}
        if route==("POST","/v4/learning/reset"):
            exact(("confirmed",))
            if body["confirmed"] is not True: raise ValueError("Confirmation required")
            self.l.reset(u);return {"ok":True}
        if route==("POST","/v4/learning"):
            exact(("mode",));s=self.l.summary(u,body["mode"]);s.pop("exact");return s
        if route==("POST","/v4/recommend"):
            exact(("mode",),("allow_ai",))
            if type(body.get("allow_ai",False)) is not bool: raise ValueError("allow_ai must be boolean")
            mode=body["mode"];p=self.d.get_profile(u)
            if p is None: raise ValueError("Save preferences first")
            rows=self.d.offers(u,mode)
            seen=self.d.wallet.completed(u) if mode=="demo" else self.d.live_seen(u)
            scores=self.l.scores(u,mode,rows)
            def rank(profile,offers,feedback):
                response,mid=self.p.client.ask(u,"rank",{"profile":profile,"catalog":[{k:o[k] for k in ("id","title","tags","kind","seconds","cents")} for o in offers],"learning_scores":feedback})
                ids=validate_order(response["offer_ids"],offers)
                if len(ids)!=len(offers): raise ValueError("Agent must rank all eligible offers")
                return ids,mid
            use=body.get("allow_ai",False) and self.p.client.configured(u)
            result=recommend(p,rows,scores,seen,use,ranker=rank)
            if body.get("allow_ai") and not use: result["warning"]="Oasis not configured; deterministic ranking used"
            for k in ("plan","ranked"): result[k]=[public(o) for o in result[k]]
            return dict(result,mode=mode,offer_count=len(rows),learning_applied=bool(any(scores.values())))
        return None
