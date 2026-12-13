import { useEffect, useState } from "react";
import { supabase } from "./supabase";

type CustomColumn={field_key:string;label:Record<string,string>;field_type:string;sort_order:number};
export function useCustomFieldTable(companyId:string,moduleKey:string,recordIds:string[],lang:"fr"|"en"|"ar"){
 const [fields,setFields]=useState<CustomColumn[]>([]);
 const [values,setValues]=useState<Record<string,Record<string,any>>>({});
 const idsKey=recordIds.filter(Boolean).join("|");
 useEffect(()=>{let active=true;(async()=>{
  if(!supabase||!companyId||!moduleKey){setFields([]);setValues({});return;}
  const [f,v]=await Promise.all([
   supabase.from("company_custom_fields").select("field_key,label,field_type,sort_order").eq("company_id",companyId).eq("module_key",moduleKey).eq("is_active",true).eq("visible_in_table",true).order("sort_order"),
   idsKey?supabase.from("company_custom_field_values").select("record_key,values").eq("company_id",companyId).eq("module_key",moduleKey).in("record_key",idsKey.split("|")):Promise.resolve({data:[],error:null} as any)
  ]);
  if(!active)return;
  setFields(f.error?[]:(f.data||[]) as CustomColumn[]);
  setValues(v.error?{}:Object.fromEntries((v.data||[]).map((x:any)=>[String(x.record_key),x.values||{}])));
 })();return()=>{active=false};},[companyId,moduleKey,idsKey]);
 const label=(field:CustomColumn)=>field.label?.[lang]||field.label?.fr||field.field_key;
 const display=(recordId:string,field:CustomColumn)=>{const value=values[recordId]?.[field.field_key];if(value===null||value===undefined||value==="")return "—";if(typeof value==="boolean")return value?(lang==="ar"?"نعم":lang==="en"?"Yes":"Oui"):(lang==="ar"?"لا":lang==="en"?"No":"Non");return Array.isArray(value)?value.join(", "):String(value);};
 return {fields,label,display};
}
