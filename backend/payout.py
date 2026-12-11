"""Tremendous testflight ONLY. Never send a production payout."""
import os,uuid,hashlib
from decimal import Decimal
from urllib.parse import quote
from .catalog import request_json

BASE="https://testflight.tremendous.com/api/v2/orders"
def external_id(user,pid):
    uuid.UUID(pid)
    return "attention-demo-"+hashlib.sha256((user+":"+pid).encode()).hexdigest()[:40]

def headers():
    return {"Authorization":"Bearer "+os.environ["TREMENDOUS_SANDBOX_API_KEY"]}

def create_sandbox_order(user,pid,cents):
    if os.getenv("TREMENDOUS_SANDBOX_ENABLED")!="yes": raise RuntimeError("Sandbox disabled")
    if type(cents) is not int or not 1<=cents<=100000: raise ValueError("Invalid amount")
    body=dict(external_id=external_id(user,pid),payment={"funding_source_id":os.environ["TREMENDOUS_FUNDING_SOURCE_ID"]},
      reward={"value":{"denomination":cents/100,"currency_code":"USD"},"products":[os.environ["TREMENDOUS_PRODUCT_ID"]],
        "recipient":{"name":"Attention Rewards Sandbox"},"delivery":{"method":"LINK"}})
    return summarize(request_json(BASE,body,headers()),user,pid,cents)

def lookup_sandbox_order(user,pid,cents):
    if os.getenv("TREMENDOUS_SANDBOX_ENABLED")!="yes": raise RuntimeError("Sandbox disabled")
    return summarize(request_json(BASE+"/"+quote(external_id(user,pid),safe=""),headers=headers()),user,pid,cents)

def summarize(response,user,pid,cents):
    order=response.get("order",response)
    if not isinstance(order,dict) or not order.get("id") or order.get("external_id")!=external_id(user,pid):
        raise RuntimeError("Unrecognized order")
    rewards=order.get("rewards",[])
    if len(rewards)!=1: raise RuntimeError("Unexpected reward")
    val=rewards[0].get("value",{})
    if val.get("currency_code")!="USD" or Decimal(str(val.get("denomination")))*100!=cents:
        raise RuntimeError("Order amount mismatch")
    # Order creation does not prove redemption or receipt of cash.
    return dict(mode="sandbox",order_id=order["id"],external_id=order["external_id"],
      reward_id=rewards[0].get("id"),provider_status=str(order.get("status","unknown")),
      note="Test order only; not cash or redemption proof.")
