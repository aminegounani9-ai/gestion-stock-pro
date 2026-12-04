import "jsr:@supabase/functions-js/edge-runtime.d.ts";
const COMPANY_ID = "496c6d2b-df22-4859-af96-48196b0a39c3";
const ACTIONS = ["can_view","can_create","can_edit","can_delete","can_approve","can_issue","can_receive","can_transfer","can_inventory"];
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const enc = new TextEncoder();
function json(data: unknown, status = 200) { return new Response(JSON.stringify(data), {status,headers:{"content-type":"application/json","cache-control":"no-store",pragma:"no-cache"}}); }
function b64url(s:string):Uint8Array { const x=s.replace(/-/g,"+").replace(/_/g,"/"); const raw=atob(x+"=".repeat((4-x.length%4)%4)); return Uint8Array.from(raw,c=>c.charCodeAt(0)); }
async function hash(s:string) { const d=await crypto.subtle.digest("SHA-256",enc.encode(s)); return Array.from(new Uint8Array(d)).map(x=>x.toString(16).padStart(2,"0")).join(""); }
async function verify(token:string,secret:string) {
 const parts=token.split("."); if(parts.length!==3) throw new Error("diag_malformed_token");
 const [h,p,s]=parts; let header:any, claims:any;
 try { header=JSON.parse(new TextDecoder().decode(b64url(h))); claims=JSON.parse(new TextDecoder().decode(b64url(p))); } catch { throw new Error("diag_malformed_payload"); }
 if(header.alg!=="HS256"||header.typ!=="JWT") throw new Error("diag_invalid_header");
 const key=await crypto.subtle.importKey("raw",enc.encode(secret),{name:"HMAC",hash:"SHA-256"},false,["verify"]);
 if(!await crypto.subtle.verify("HMAC",key,b64url(s),enc.encode(h+"."+p))) throw new Error("diag_signature_mismatch");
 const now=Math.floor(Date.now()/1000);
 if(claims.iss!=="engineering"||claims.aud!=="gestion-stock-pro-sophal-sso"||claims.company_id!==COMPANY_ID||
    typeof claims.sub!=="string"||!claims.sub||typeof claims.nonce!=="string"||claims.nonce.length<24||
    typeof claims.exp!=="number"||claims.exp<=now||claims.exp>now+90||typeof claims.iat!=="number"||
    claims.iat>now+10||claims.iat<now-120||!claims.permissions||typeof claims.permissions!=="object"||
    Array.isArray(claims.permissions)||(claims.warehouse_ids!==undefined&&!Array.isArray(claims.warehouse_ids))||
    !Array.isArray(claims.equipment_tags)||claims.equipment_tags.length>3000) throw new Error("diag_claims_invalid");
 return claims;
}
async function api(path:string,key:string,init:RequestInit={}) {
 const response=await fetch(Deno.env.get("SUPABASE_URL")!+path,{...init,headers:{apikey:key,authorization:"Bearer "+key,"content-type":"application/json",...(init.headers||{})}});
 const body=await response.text(); if(!response.ok) throw new Error("upstream_"+response.status+":"+body.slice(0,200)); return body?JSON.parse(body):null;
}
function randomPassword(){const bytes=crypto.getRandomValues(new Uint8Array(48));return Array.from(bytes,b=>b.toString(16).padStart(2,"0")).join("")+"aA1!";}
async function writeAudit(actorId:string,action:string,entityId:string,description:string,metadata:Record<string,unknown>={}){
 if(!UUID_RE.test(actorId)) return;
 try{
  await api("/rest/v1/platform_audit_logs",Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,{method:"POST",headers:{Prefer:"return=minimal"},body:JSON.stringify({
   company_id:COMPANY_ID,actor_user_id:actorId,event_type:"integration_sync",action,module:"engineering_sso",
   entity_id:entityId,description,severity:"info",source:"engineering_sso_exchange",metadata
  })});
 }catch(e){console.warn("[SSO_AUDIT_WRITE_FAILED]",String(e).slice(0,160));}
}
async function provisionOne(u:any,service:string,actorId:string){
 const engineeringId=String(u?.engineering_user_id||"").trim();
 const username=String(u?.engineering_username||"").trim();
 const email=String(u?.email||"").trim().toLowerCase();
 const fullName=String(u?.full_name||"").trim().replace(/\s+/g," ");
 if(!UUID_RE.test(engineeringId)||!username||username.length>128||!/^[-a-z0-9._]+@sophal\.net$/.test(email)||!fullName||fullName.length>160)
  return {engineering_user_id:engineeringId,status:"invalid_input"};
 const existing=await api("/rest/v1/rpc/admin_list_engineering_sso_identities",service,{method:"POST",body:"{}"});
 const mapped=(existing||[]).find((x:any)=>x.engineering_user_id===engineeringId);
 const memberRole=String(u?.engineering_role||"").toLowerCase()==="admin"?"admin":/superviseur|supervisor/i.test(String(u?.engineering_role||""))?"supervisor":"technician";
 let stockId=String(mapped?.stock_auth_user_id||"");
 if(mapped?.is_active&&stockId&&UUID_RE.test(stockId)){
  try{
   await api("/auth/v1/admin/users/"+encodeURIComponent(stockId),service,{method:"PUT",body:JSON.stringify({
    email,email_confirm:true,user_metadata:{full_name:fullName,name:fullName,source:"engineering_sso",engineering_username:username,engineering_role:String(u?.engineering_role||"technicien"),function:String(u?.function||""),department:String(u?.department||"")}
   })});
   await api("/rest/v1/company_members?company_id=eq."+COMPANY_ID+"&user_id=eq."+encodeURIComponent(stockId),service,{method:"PATCH",headers:{Prefer:"return=minimal"},body:JSON.stringify({role:memberRole,is_active:true})});
   const saved=await api("/rest/v1/rpc/admin_set_engineering_sso_identity",service,{method:"POST",body:JSON.stringify({p_engineering_user_id:engineeringId,p_engineering_username:username,p_stock_auth_user_id:stockId,p_is_active:true})});
   if(saved!==true)throw new Error("identity_mapping_failed");
   await writeAudit(actorId,"updated",stockId,"Engineering identity profile synchronized",{engineering_user_id:engineeringId,username,email,member_role:memberRole});
   return {engineering_user_id:engineeringId,status:"updated_and_linked"};
  }catch(e){throw e;}
 }
 let created=false;
 if(stockId&&UUID_RE.test(stockId)){
  try{await api("/auth/v1/admin/users/"+encodeURIComponent(stockId),service);}
  catch{stockId="";}
 }
 if(!stockId){
  let authUser:any;
  try{
   authUser=await api("/auth/v1/admin/users",service,{method:"POST",body:JSON.stringify({
    email,password:randomPassword(),email_confirm:true,
    user_metadata:{full_name:fullName,name:fullName,source:"engineering_sso",engineering_username:username,engineering_role:String(u?.engineering_role||"technicien"),function:String(u?.function||""),department:String(u?.department||"")}
   })});
  }catch(e){
   const msg=String(e);
   if(msg.includes("422")||msg.toLowerCase().includes("already")||msg.toLowerCase().includes("registered"))
    return {engineering_user_id:engineeringId,status:"email_already_registered"};
   throw e;
  }
  stockId=String(authUser?.id||""); created=true;
 }
 if(!UUID_RE.test(stockId)) throw new Error("auth_user_creation_returned_invalid_id");
 if(!created){
  await api("/auth/v1/admin/users/"+encodeURIComponent(stockId),service,{method:"PUT",body:JSON.stringify({
   email,email_confirm:true,user_metadata:{full_name:fullName,name:fullName,source:"engineering_sso",engineering_username:username,engineering_role:String(u?.engineering_role||"technicien"),function:String(u?.function||""),department:String(u?.department||"")}
  })});
 }
 try{
  await api("/rest/v1/company_members?on_conflict=company_id,user_id",service,{method:"POST",headers:{Prefer:"resolution=merge-duplicates,return=minimal"},body:JSON.stringify({company_id:COMPANY_ID,user_id:stockId,role:memberRole,is_active:true,created_by:null})});
  const saved=await api("/rest/v1/rpc/admin_set_engineering_sso_identity",service,{method:"POST",body:JSON.stringify({
   p_engineering_user_id:engineeringId,p_engineering_username:username,p_stock_auth_user_id:stockId,p_is_active:true
  })});
  if(saved!==true) throw new Error("identity_mapping_failed");
  await writeAudit(actorId,created?"created":"reactivated",stockId,created?"Engineering SSO account created":"Engineering SSO account reactivated",{engineering_user_id:engineeringId,username,email});
  return {engineering_user_id:engineeringId,status:created?"created_and_linked":"reactivated_and_linked"};
 }catch(e){
  if(created){try{await api("/auth/v1/admin/users/"+encodeURIComponent(stockId),service,{method:"DELETE"});}catch{}}
  throw e;
 }
}
async function deactivateOne(u:any,service:string,actorId:string){
 const engineeringId=String(u?.engineering_user_id||"").trim();
 if(!UUID_RE.test(engineeringId)) return {engineering_user_id:engineeringId,status:"invalid_input"};
 const existing=await api("/rest/v1/rpc/admin_list_engineering_sso_identities",service,{method:"POST",body:"{}"});
 const mapped=(existing||[]).find((x:any)=>x.engineering_user_id===engineeringId);
 if(!mapped?.stock_auth_user_id) return {engineering_user_id:engineeringId,status:"not_linked"};
 const stockId=String(mapped.stock_auth_user_id);
 await api("/rest/v1/company_members?company_id=eq."+COMPANY_ID+"&user_id=eq."+encodeURIComponent(stockId),service,{method:"PATCH",headers:{Prefer:"return=minimal"},body:JSON.stringify({is_active:false})});
 const saved=await api("/rest/v1/rpc/admin_set_engineering_sso_identity",service,{method:"POST",body:JSON.stringify({
  p_engineering_user_id:engineeringId,p_engineering_username:String(u?.engineering_username||mapped.engineering_username||"inactive"),
  p_stock_auth_user_id:stockId,p_is_active:false
 })});
 if(saved!==true) throw new Error("identity_deactivation_failed");
 await writeAudit(actorId,"deactivated",stockId,"Engineering account deactivated in Stock Pro",{engineering_user_id:engineeringId});
 return {engineering_user_id:engineeringId,status:"deactivated"};
}
Deno.serve(async req=>{
 if(req.method!=="POST") return json({error:"method_not_allowed"},405);
 const secret=Deno.env.get("ENGINEERING_SSO_SHARED_SECRET"), service=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
 if(!secret||secret.length<32||!service||!Deno.env.get("SUPABASE_URL")) return json({error:"sso_not_configured"},503);
 try {
  const raw=await req.text(); if(new TextEncoder().encode(raw).byteLength>32768) return json({error:"invalid_request"},400);
  let input:any; try {input=JSON.parse(raw);} catch {return json({error:"invalid_request"},400);}
  if(typeof input?.ticket!=="string"||input.ticket.length>16384) return json({error:"invalid_request"},400);
  const c=await verify(input.ticket,secret);
  const consumed=await api("/rest/v1/rpc/consume_engineering_sso_nonce",service,{method:"POST",body:JSON.stringify({p_nonce_hash:await hash(c.nonce),p_expires_at:new Date(c.exp*1000).toISOString()})});
  if(consumed!==true) return json({error:"ticket_already_used"},409);
  if(c.action==="admin_list"||c.action==="admin_link"||c.action==="admin_warehouse_access"||c.action==="admin_provision"||c.action==="admin_sync"||c.action==="admin_dashboard") {
    if(c.role!=="admin") return json({error:"admin_required"},403);
    if(c.action==="admin_list") {
      const [stockUsers,mappings,warehouses,warehouseAccess]=await Promise.all([
        api("/rest/v1/rpc/admin_list_sophal_sso_users",service,{method:"POST",body:"{}"}),
        api("/rest/v1/rpc/admin_list_engineering_sso_identities",service,{method:"POST",body:"{}"}),
        api("/rest/v1/warehouses?select=id,code,name&company_id=eq."+COMPANY_ID+"&is_active=eq.true&order=name.asc",service),
        api("/rest/v1/warehouse_user_access?select=user_id,warehouse_id,can_view,can_issue&company_id=eq."+COMPANY_ID,service)
      ]);
      return json({ok:true,stock_users:stockUsers||[],mappings:mappings||[],warehouses:warehouses||[],warehouse_access:warehouseAccess||[]});
    }
    if(c.action==="admin_provision"||c.action==="admin_sync") {
      const users=Array.isArray(c.users)?c.users:[];
      const inactiveUsers=Array.isArray(c.inactive_users)?c.inactive_users:[];
      if(users.length>12||inactiveUsers.length>12||(c.action==="admin_provision"&&(!users.length||inactiveUsers.length))) return json({error:"invalid_provision_batch"},400);
      const actorId=String(c.sub||"");
      if(!UUID_RE.test(actorId)) return json({error:"invalid_admin_identity"},400);
      const runLimited=async(items:any[],worker:(item:any)=>Promise<any>)=>{
        const output:any[]=[];
        for(let i=0;i<items.length;i+=3){
          const group=await Promise.all(items.slice(i,i+3).map(async item=>{
            try{return await worker(item);}
            catch(e){return {engineering_user_id:String(item?.engineering_user_id||""),status:"failed",error:String(e).slice(0,180)};}
          }));
          output.push(...group);
        }
        return output;
      };
      const [activeResults,inactiveResults]=await Promise.all([
        runLimited(users,u=>provisionOne(u,service,actorId)),
        runLimited(inactiveUsers,u=>deactivateOne(u,service,actorId))
      ]);
      return json({ok:true,results:[...activeResults,...inactiveResults]});
    }
    if(c.action==="admin_dashboard") {
      const [requests,audit]=await Promise.all([
        api("/rest/v1/spare_part_requests?select=id,request_number,status,priority,created_at,updated_at,equipment_tag,work_order_reference,requested_by&company_id=eq."+COMPANY_ID+"&order=updated_at.desc&limit=250",service),
        api("/rest/v1/platform_audit_logs?select=id,actor_user_id,event_type,action,module,entity_id,description,severity,source,created_at,metadata&company_id=eq."+COMPANY_ID+"&order=created_at.desc&limit=30",service)
      ]);
      const rows=Array.isArray(requests)?requests:[];
      const status_counts:Record<string,number>={};
      const priority_counts:Record<string,number>={};
      for(const row of rows){const s=String(row.status||"unknown");status_counts[s]=(status_counts[s]||0)+1;const p=String(row.priority||"normal");priority_counts[p]=(priority_counts[p]||0)+1;}
      return json({ok:true,requests:rows.slice(0,30),audit:Array.isArray(audit)?audit:[],summary:{total_recent:rows.length,status_counts,priority_counts}});
    }
    if(c.action==="admin_warehouse_access") {
      const engineeringId=String(c.target_engineering_user_id||"").trim();
      const rawIds=Array.isArray(c.warehouse_ids)?c.warehouse_ids:[];
      const warehouseIds=[...new Set(rawIds.filter((x:unknown)=>typeof x==="string"&&UUID_RE.test(x)))];
      if(!engineeringId||engineeringId.length>128||warehouseIds.length>50||warehouseIds.length!==rawIds.length) return json({error:"invalid_warehouse_assignment"},400);
      const saved=await api("/rest/v1/rpc/admin_set_engineering_warehouse_access",service,{method:"POST",body:JSON.stringify({p_engineering_user_id:engineeringId,p_warehouse_ids:warehouseIds,p_can_issue:c.can_issue===true})});
      return json({ok:saved===true});
    }
    const targetId=String(c.target_engineering_user_id||"").trim(), targetUsername=String(c.target_engineering_username||"").trim(), stockId=String(c.stock_auth_user_id||"").trim();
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
    const p={module_key:row.module_key}; for(const action of ACTIONS) p[action]=row[action]===true&&requested[action]===true;
    if(ACTIONS.some(a=>p[a]===true)) effective.push(p);
  }
  if(!effective.some(p=>p.can_view===true)) return json({error:"no_intersection_of_module_permissions"},403);
  const requestedWarehouses=[...new Set((c.warehouse_ids||[]).filter((x:unknown)=>typeof x==="string"&&UUID_RE.test(x)))];
  const warehouseFilter=requestedWarehouses.length?"&warehouse_id=in.("+requestedWarehouses.join(",")+")":"";
  const warehouseRows=await api("/rest/v1/warehouse_user_access?select=warehouse_id,can_view,can_issue&company_id=eq."+COMPANY_ID+"&user_id=eq."+encodeURIComponent(userId)+"&can_view=eq.true"+warehouseFilter,service);
  const allowedWarehouses=(warehouseRows||[]).map((r:Record<string,unknown>)=>r.warehouse_id).filter((x:unknown)=>typeof x==="string");
  const issueableWarehouses=new Set((warehouseRows||[]).filter((r:Record<string,unknown>)=>r.can_issue===true).map((r:Record<string,unknown>)=>r.warehouse_id));
  if(!allowedWarehouses.length) return json({error:"no_intersection_of_warehouse_permissions"},403);
  if(!issueableWarehouses.size) for(const permission of effective) permission.can_issue=false;
  const authUser=await api("/auth/v1/admin/users/"+encodeURIComponent(userId),service);
  if(!authUser?.email||(authUser.banned_until&&new Date(authUser.banned_until).getTime()>Date.now())) return json({error:"existing_auth_user_unavailable"},403);
  const link=await api("/auth/v1/admin/generate_link",service,{method:"POST",body:JSON.stringify({type:"magiclink",email:authUser.email})});
  const tokenHash=link?.hashed_token??link?.properties?.hashed_token; if(!tokenHash) return json({error:"session_exchange_failed"},502);
  return json({ok:true,verification_type:"magiclink",token_hash:tokenHash,expires_in:300,company_id:COMPANY_ID,permissions:effective,warehouse_ids:allowedWarehouses,equipment_tags:c.equipment_tags});
 } catch(e) {
  const m=e instanceof Error?e.message:"exchange_failed";
  if(m.startsWith("diag_")) {console.warn("[SSO_DIAGNOSTIC]",m);return json({error:"invalid_or_expired_ticket",diagnostic:m},401);}
  if(m==="invalid_ticket") return json({error:"invalid_or_expired_ticket"},401);
  console.error("[SSO_EXCHANGE]",m);
  return json({error:"sso_exchange_failed"},500);
 }
});