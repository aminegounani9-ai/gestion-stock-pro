import { useEffect, useState } from "react";
import { supabase } from "./supabase";

type Surface="visible_in_form"|"visible_in_table"|"included_in_import"|"included_in_export";
const required:Record<string,string[]>={products:["sku","name"],categories:["name"],warehouses:["code","name"],suppliers:["name"],customers:["name"],purchases:["supplier_id","warehouse_id"],sales:["customer_id","warehouse_id"],transfers:["source","dest"],inventory:["warehouse"],locations:["warehouse","code","name"],lots:["product_id","warehouse","lot","quantity"],expenses:["category","description","amount"],payments:["type","document_id","amount"],returns:["warehouse"],projects:["project_code","name","management_id"],equipment:["equipment_tag","name","site_id"],organization:["code","name"]};
export function useNativeFieldVisibility(companyId:string,moduleKey:string){
 const [config,setConfig]=useState<Record<string,Partial<Record<Surface,boolean>>>>({});
 useEffect(()=>{let active=true;(async()=>{if(!supabase||!companyId||!moduleKey){setConfig({});return;}const {data,error}=await supabase.from("company_module_settings").select("settings").eq("company_id",companyId).eq("module_key",moduleKey).maybeSingle();if(!active)return;setConfig(error?{}:(data?.settings?.nativeFields||{}));})();return()=>{active=false};},[companyId,moduleKey]);
 const isVisible=(fieldKey:string,surface:Surface="visible_in_form")=>surface==="visible_in_form"&&(required[moduleKey]||[]).includes(fieldKey)?true:config[fieldKey]?.[surface]!==false;
 return {config,isVisible};
}
