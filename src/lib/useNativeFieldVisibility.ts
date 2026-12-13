import { useEffect, useState } from "react";
import { supabase } from "./supabase";

type Surface="visible_in_form"|"visible_in_table"|"included_in_import"|"included_in_export";
export function useNativeFieldVisibility(companyId:string,moduleKey:string){
 const [config,setConfig]=useState<Record<string,Partial<Record<Surface,boolean>>>>({});
 useEffect(()=>{let active=true;(async()=>{if(!supabase||!companyId||!moduleKey){setConfig({});return;}const {data,error}=await supabase.from("company_module_settings").select("settings").eq("company_id",companyId).eq("module_key",moduleKey).maybeSingle();if(!active)return;setConfig(error?{}:(data?.settings?.nativeFields||{}));})();return()=>{active=false};},[companyId,moduleKey]);
 const isVisible=(fieldKey:string,surface:Surface="visible_in_form")=>surface==="visible_in_form"&&(required[moduleKey]||[]).includes(fieldKey)?true:config[fieldKey]?.[surface]!==false;
 return {config,isVisible};
}
