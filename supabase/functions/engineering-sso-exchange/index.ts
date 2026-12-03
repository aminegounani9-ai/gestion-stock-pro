import "jsr:@supabase/functions-js/edge-runtime.d.ts";
const COMPANY_ID = "496c6d2b-df22-4859-af96-48196b0a39c3";
const ACTIONS = ["can_view","can_create","can_edit","can_delete","can_approve","can_issue","can_receive","can_transfer","can_inventory"];
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const enc = new TextEncoder();
function json(data: unknown, status = 200) { return new Response(JSON.stringify(data), {status,headers:{"content-type":"application/json","cache-control":"no-store",pragma:"no-cache"}}); }
function b64url(s:string):Uint8Array { const x=s.replace(/-/g,"+").replace(/_/g,"/"); const raw=atob(x+"=".repeat((4-x.length%4)%4)); return Uint8Array.from(raw,c=>c.charCodeAt(0)); }
async function hash(s:string) { const d=await crypto.subtle.digest("SHA-256",enc.encode(s)); return Array.from(new Uint8Array(d)).map(x=>x.toString(16).padStart(2,"0")).join(""); }
async function verify(token:string,secret:string) {
 const parts=token.split("."); if(parts.length!==3) throw new Error("invalid_ticket");
 const [h,p,s]=parts; const header=JSON.parse(new TextDecoder().decode(b64url(h))); const claims=JSON.parse(new TextDecoder().decode(b64url(p)));
 if(header.alg!=="HS256"||header.typ!=="JWT") throw new Error("invalid_ticket");
 const key=await crypto.subtle.importKey("raw",enc.encode(secret),{name:"HMAC",hash:"SHA-256"},false,["verify"]);
 if(!await crypto.subtle.verify("HMAC",key,b64url(s),enc.encode(h+"."+p))) throw new Error("invalid_ticket");
 const now=Math.floor(Date.now()/1000);
 if(claims.iss!=="engineering"||claims.aud!=="gestion-stock-pro-sophal-sso"||claims.company_id!==COMPANY_ID||
    typeof claims.sub!=="string"||!claims.sub||
    typeof claims.nonce!=="string"||claims.nonce.length<24||typeof claims.exp!=="number"||claims.exp<=now||claims.exp>now+90||
    typeof claims.iat!=="number"||claims.iat>now+10||claims.iat<now-120||
    !claims.permissions||typeof claims.permissions!=="object"||Array.isArray(claims.permissions)||(claims.warehouse_ids!==undefined&&!Array.isArray(claims.warehouse_ids))||!Array.isArray(claims.equipment_tags)||claims.equipment_tags.length>1000) throw new Error("invalid_ticket");
 return claims;
}
async function api(path:string,key:string,init:RequestInit={}) {
 const response=await fetch(Deno.env.get("SUPABASE_URL")!+path,{...init,headers:{apikey:key,authorization:"Bearer "+key,"content-type":"application/json",...(init.headers||{})}});
 const body=await response.text(); if(!response.ok) throw new Error("upstream_"+response.status+":"+body.slice(0,200)); return body?JSON.parse(body):null;
}
Deno.serve(async req=>{
 if(req.method!=="POST") return json({error:"method_not_allowed"},405);
 const secret=Deno.env.get("ENGINEERING_SSO_SHARED_SECRET"), service=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
 if(!secret||secret.length<32||!service||!Deno.env.get("SUPABASE_URL")) return json({error:"sso_not_configured"},503);
 try {
  const raw=await req.text();
  if(new TextEncoder().encode(raw).byteLength>32768) return json({error:"invalid_request"},400);
  let input: any;
  try { input=JSON.parse(raw); } catch { return json({error:"invalid_request"},400); }
  // Allow larger, but still tightly bounded, signed tickets for legitimate permission/warehouse scopes.
  if(typeof input?.ticket!=="string"||input.ticket.length>16384) return json({error:"invalid_request"},400);
  const c=await verify(input.ticket,secret);
  const consumed=await api("/rest/v1/rpc/consume_engineering_sso_nonce",service,{method:"POST",body:JSON.stringify({p_nonce_hash:await hash(c.nonce),p_expires_at:new Date(c.exp*1000).toISOString()})});
  if(consumed!==true) return json({error:"ticket_already_used"},409);
  if(c.action==="admin_list"||c.action==="admin_link") {
    if(c.role!=="admin") return json({error:"admin_required"},403);
    if(c.action==="admin_list") {
      const [stockUsers,mappings]=await Promise.all([
        api("/rest/v1/rpc/admin_list_sophal_sso_users",service,{method:"POST",body:"{}"}),
        api("/rest/v1/rpc/admin_list_engineering_sso_identities",service,{method:"POST",body:"{}"})
      ]);
      return json({ok:true,stock_users:stockUsers||[],mappings:mappings||[]});
    }
    const targetId=String(c.target_engineering_user_id||"").trim();
    const targetUsername=String(c.target_engineering_username||"").trim();
    const stockId=String(c.stock_auth_user_id||"").trim();
    if(!targetId||targetId.length>128||!targetUsername||targetUsername.length>128||!UUID_RE.test(stockId)) return json({error:"invalid_identity_mapping"},400);
    const member=await api("/rest/v1/company_members?select=user_id&company_id=eq."+COMPANY_ID+"&user_id=eq."+encodeURIComponent(stockId)+"&is_active=eq.true&limit=1",service);
    if(!member?.length) return json({error:"stock_user_not_active_in_sophal"},403);
    const saved=await api("/rest/v1/rpc/admin_set_engineering_sso_identity",service,{method:"POST",body:JSON.stringify({p_engineering_user_id:targetId,p_engineering_username:targetUsername,p_stock_auth_user_id:stockId,p_is_active:true})});
    return json({ok:saved===true});
  }
  const linked=await api("/rest/v1/rpc/resolve_engineering_sso_identity",service,{method:"POST",body:JSON.stringify({p_engineering_user_id:c.sub})});
  const identity=linked?.[0];
  if(!identity||identity.company_id!==COMPANY_ID||!UUID_RE.test(identity.stock_auth_user_id||"")) return json({error:"identity_not_linked_or_changed"},403);
  const userId=identity.stock_auth_user_id;
  const members=await api("/rest/v1/company_members?select=user_id&company_id=eq."+COMPANY_ID+"&user_id=eq."+encodeURIComponent(userId)+"&is_active=eq.true&limit=1",service);
  if(!members?.length) return json({error:"sophal_membership_inactive"},403);
  const stockPerms=await api("/rest/v1/user_module_permissions?select=module_key,"+ACTIONS.join(",")+"&company_id=eq."+COMPANY_ID+"&user_id=eq."+encodeURIComponent(userId),service);
  const effective=[];
  for(const row of stockPerms||[]) {
    const requested=c.permissions[row.module_key]; if(!requested||typeof requested!=="object"||Array.isArray(requested)) continue;
    const p={module_key:row.module_key};
    for(const action of ACTIONS) p[action]=row[action]===true&&requested[action]===true;
    if(ACTIONS.some(a=>p[a]===true)) effective.push(p);
  }
  if(!effective.some(p=>p.can_view===true)) return json({error:"no_intersection_of_module_permissions"},403);
  const requestedWarehouses=[...new Set((c.warehouse_ids||[]).filter((x:unknown)=>typeof x==="string"&&UUID_RE.test(x)))];
  const warehouseFilter=requestedWarehouses.length?"&warehouse_id=in.("+requestedWarehouses.join(",")+")":"";
  const warehouseRows=await api("/rest/v1/warehouse_user_access?select=warehouse_id,can_view,can_issue&company_id=eq."+COMPANY_ID+"&user_id=eq."+encodeURIComponent(userId)+"&can_view=eq.true"+warehouseFilter,service);
  const allowedWarehouses=(warehouseRows||[]).map((r:Record<string,unknown>)=>r.warehouse_id).filter((x:unknown)=>typeof x==="string");
  const issueableWarehouses=new Set((warehouseRows||[]).filter((r:Record<string,unknown>)=>r.can_issue===true).map((r:Record<string,unknown>)=>r.warehouse_id));
  if(!allowedWarehouses.length) return json({error:"no_intersection_of_warehouse_permissions"},403);
  // Module-level issue rights are effective only when at least one visible, assigned
  // warehouse also grants can_issue. Stock Pro still enforces the selected warehouse
  // on every audited issue RPC.
  if(!issueableWarehouses.size) for(const permission of effective) permission.can_issue=false;
  const authUser=await api("/auth/v1/admin/users/"+encodeURIComponent(userId),service);
  if(!authUser?.email||(authUser.banned_until&&new Date(authUser.banned_until).getTime()>Date.now())) return json({error:"existing_auth_user_unavailable"},403);
  const link=await api("/auth/v1/admin/generate_link",service,{method:"POST",body:JSON.stringify({type:"magiclink",email:authUser.email})});
  const tokenHash=link?.hashed_token??link?.properties?.hashed_token; if(!tokenHash) { console.error("SSO magic-link response missing hashed_token", {hasTopLevelHash:typeof link?.hashed_token==="string",hasProperties:!!link?.properties}); return json({error:"session_exchange_failed"},502); }
  return json({ok:true,verification_type:"magiclink",token_hash:tokenHash,expires_in:300,company_id:COMPANY_ID,permissions:effective,warehouse_ids:allowedWarehouses,equipment_tags:c.equipment_tags});
 } catch(e) {
  const m=e instanceof Error?e.message:"exchange_failed";
  if(m==="invalid_ticket") return json({error:"invalid_or_expired_ticket"},401);
  return json({error:"sso_exchange_failed"},500);
 }
});