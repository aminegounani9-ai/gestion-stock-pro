import { useEffect, useMemo, useState } from "react";
import { Plus, Save, Trash2, Settings2, Layers3, Ruler, SlidersHorizontal, GripVertical, Pencil } from "lucide-react";
import { supabase } from "./lib/supabase";
import { validateSafeFormula } from "./lib/safeFormula.mjs";

type Lang = "fr" | "en" | "ar";
type FieldType = "text" | "number" | "date" | "select" | "multi" | "boolean" | "formula";
type CustomField = {
  id: string;
  module_key: string;
  field_key: string;
  label: Record<string,string>;
  field_type: FieldType;
  options: string[];
  formula: string | null;
  required: boolean;
  visible_in_form: boolean;
  visible_in_table: boolean;
  included_in_import: boolean;
  included_in_export: boolean;
  sort_order: number;
  is_active: boolean;
};
type ModuleSettings = { id?:string; module_key:string; settings:Record<string,any> };
const modules = [
  ["global","Paramètres généraux","General settings","الإعدادات العامة"],["settings","Paramètres","Settings","الإعدادات"],["controlCenter","Centre de contrôle","Control center","مركز التحكم"],
  ["products","Articles","Products","المنتجات"],["categories","Catégories","Categories","الفئات"],
  ["stock","Mouvements de stock","Stock movements","حركات المخزون"],["warehouses","Entrepôts","Warehouses","المخازن"],
  ["suppliers","Fournisseurs","Suppliers","الموردون"],["customers","Clients","Customers","العملاء"],
  ["purchases","Achats","Purchases","المشتريات"],["sales","Ventes","Sales","المبيعات"],
  ["transfers","Transferts","Transfers","التحويلات"],["inventory","Inventaires","Inventory","الجرد"],
  ["locations","Emplacements","Locations","المواقع"],["lots","Lots & péremption","Lots & expiry","الدفعات والصلاحية"],
  ["spareParts","Pièces de rechange","Spare parts","قطع الغيار"],["requests","Demandes de pièces","Part requests","طلبات القطع"],
  ["returns","Retours","Returns","المرتجعات"],["expenses","Dépenses","Expenses","المصاريف"],
  ["payments","Paiements","Payments","المدفوعات"],["reports","Rapports","Reports","التقارير"],
  ["projects","Projets","Projects","المشاريع"],["equipment","Équipements","Equipment","المعدات"],
  ["organization","Organisation","Organization","التنظيم"],["users","Utilisateurs","Users","المستخدمون"],
  ["warehouseMap","Cartographie des magasins","Warehouse map","خريطة المخازن"],
  ["mobileAssistant","Assistant magasin mobile","Mobile warehouse assistant","مساعد المخزن للهاتف"]
] as const;
const nativeFieldCatalog:Record<string,{key:string;label:string}[]> = {
 products:["sku","name","barcode","description","category_id","unit","purchase_price","sale_price","min_stock","max_stock","reorder_quantity","lead_time_days","track_lots","track_serial_numbers","weight","volume","is_active"].map(key=>({key,label:key.replace(/_/g," ")})),
 categories:["name","description","parent_id"].map(key=>({key,label:key.replace(/_/g," ")})),
 stock:["product_id","warehouse_id","movement_type","quantity","unit_cost","reference","date","note"].map(key=>({key,label:key.replace(/_/g," ")})),
 warehouses:["code","name","address","site_id","unit_id","service_id","equipment_id","is_default","is_active"].map(key=>({key,label:key.replace(/_/g," ")})),
 suppliers:["name","contact_name","phone","email","tax_number","address","notes"].map(key=>({key,label:key.replace(/_/g," ")})),
 customers:["name","phone","email","tax_number","address","notes"].map(key=>({key,label:key.replace(/_/g," ")})),
 purchases:["supplier_id","order_number","order_date","expected_date","warehouse_id","status","subtotal","total","tax_amount","discount","notes"].map(key=>({key,label:key.replace(/_/g," ")})),
 sales:["customer_id","invoice_number","sale_date","warehouse_id","status","subtotal","tax_amount","discount","total","notes"].map(key=>({key,label:key.replace(/_/g," ")})),
 transfers:["number","source","dest","product_id","quantity","unit_price","note"].map(key=>({key,label:key.replace(/_/g," ")})),
 inventory:["number","warehouse","product_id","quantity","note"].map(key=>({key,label:key.replace(/_/g," ")})),
 locations:["warehouse","code","name","location_type","parent","capacity","capacity_unit","note"].map(key=>({key,label:key.replace(/_/g," ")})),
 lots:["product_id","warehouse","location","lot","quantity","unit_cost","manufacture","expiry","supplier_id","note"].map(key=>({key,label:key.replace(/_/g," ")})),
 spareParts:["sku","name","unit","category_name","purchase_price","manufacturer","part_number","criticality","site_code","unit_codes","service_code","equipment_tag","warehouse_code","location_code","initial_quantity","min_stock"].map(key=>({key,label:key.replace(/_/g," ")})),
 requests:["request_number","requester_id","equipment_id","work_order_reference","priority","required_date","justification","status","notes"].map(key=>({key,label:key.replace(/_/g," ")})),
 returns:["number","type","warehouse","partner","reason","product_id","quantity","unit_price","note"].map(key=>({key,label:key.replace(/_/g," ")})),
 expenses:["number","category","description","amount","date","method","note"].map(key=>({key,label:key.replace(/_/g," ")})),
 payments:["type","document_id","amount","method","date","reference","note"].map(key=>({key,label:key.replace(/_/g," ")})),
 reports:["date_from","date_to","warehouse_id","category_id"].map(key=>({key,label:key.replace(/_/g," ")})),
 projects:["project_code","name","project_type","priority","status","management_id","site_id","service_id","unit_id","equipment_id","project_manager_id","responsible_user_id","start_date","target_end_date","budget","actual_cost","risk_level","description","objectives","scope","success_criteria","notes","task_title","task_status","assigned_to","due_date","estimated_hours","actual_hours","progress"].map(key=>({key,label:key.replace(/_/g," ")})),
 equipment:["equipment_tag","name","site_id","unit_id","service_id","manufacturer","model","serial_number","location","status","notes"].map(key=>({key,label:key.replace(/_/g," ")})),
 organization:["code","name","description","address","site_id","unit_id","service_id","equipment_tag","manufacturer","model","serial_number","location"].map(key=>({key,label:key.replace(/_/g," ")})),
 controlCenter:[],settings:[],users:[],warehouseMap:[],mobileAssistant:[]
};
const requiredNativeFields:Record<string,string[]> = {products:["sku","name"],categories:["name"],warehouses:["code","name"],suppliers:["name"],customers:["name"],purchases:["supplier_id","warehouse_id"],sales:["customer_id","warehouse_id"],transfers:["source","dest"],inventory:["warehouse"],locations:["warehouse","code","name"],lots:["product_id","warehouse","lot","quantity"],expenses:["category","description","amount"],payments:["type","document_id","amount"],returns:["warehouse"],projects:["project_code","name","management_id"],equipment:["equipment_tag","name","site_id"],organization:["code","name"]};
const defaultUnits: string[] = [];
const typeNames:Record<Lang,Record<FieldType,string>> = {
  fr:{text:"Texte libre",number:"Nombre / décimal",date:"Date",select:"Liste déroulante",multi:"Sélection multiple",boolean:"Oui / Non",formula:"Formule calculée"},
  en:{text:"Free text",number:"Number / decimal",date:"Date",select:"Dropdown",multi:"Multiple choice",boolean:"Yes / No",formula:"Calculated formula"},
  ar:{text:"نص حر",number:"رقم / عشري",date:"تاريخ",select:"قائمة منسدلة",multi:"اختيار متعدد",boolean:"نعم / لا",formula:"صيغة حسابية"}
};
const copy = {
 fr:{title:"Personnalisation des formulaires",intro:"Configurez les unités, les champs libres et leur présence dans les formulaires, tableaux et fichiers Excel.",module:"Module",units:"Unités et structure",orgUnits:"Unités organisationnelles",enableOrgUnits:"Activer les unités organisationnelles",measureUnits:"Unités de mesure",enableMeasureUnits:"Activer les unités de mesure",unitList:"Unités de mesure disponibles",unitHint:"Saisissez les noms exacts utilisés par votre entreprise (ex. U3/2, m², kg). Séparez-les par une virgule ou une ligne.",nativeFields:"Champs natifs",nativeHint:"Masquez ou affichez les champs existants dans les formulaires, tableaux et modèles Excel.",nativeForm:"Formulaire",nativeTable:"Tableau",nativeImport:"Import Excel",nativeExport:"Export Excel",inherit:"Hériter du réglage général",fields:"Champs personnalisés",add:"Ajouter un champ",edit:"Modifier",formulaInvalid:"Formule invalide. Utilisez uniquement des nombres, des champs et les fonctions autorisées.",key:"Identifiant technique",label:"Libellé",type:"Type de champ",options:"Options (séparées par des virgules)",formula:"Formule",required:"Obligatoire",form:"Formulaire",table:"Tableau",import:"Import Excel",export:"Export Excel",save:"Enregistrer",remove:"Désactiver",loading:"Chargement…",saved:"Paramètres enregistrés.",empty:"Aucun champ personnalisé pour ce module.",hint:"Les champs métier natifs restent inchangés. Les champs calculés ne modifient jamais le stock ou les montants comptables.",error:"Impossible d’enregistrer les paramètres."},
 en:{title:"Form customization",intro:"Configure units, free fields and their visibility in forms, tables and Excel files.",module:"Module",units:"Units and structure",orgUnits:"Organizational units",enableOrgUnits:"Enable organizational units",measureUnits:"Measurement units",enableMeasureUnits:"Enable measurement units",unitList:"Available measurement units",unitHint:"Enter the exact unit names used by your company (e.g. U3/2, m², kg). Separate them with commas or new lines.",nativeFields:"Native fields",nativeHint:"Show or hide existing fields in forms, tables and Excel templates.",nativeForm:"Form",nativeTable:"Table",nativeImport:"Excel import",nativeExport:"Excel export",inherit:"Inherit general setting",fields:"Custom fields",add:"Add field",edit:"Edit",formulaInvalid:"Invalid formula. Use only numbers, fields and supported functions.",key:"Technical key",label:"Label",type:"Field type",options:"Options (comma-separated)",formula:"Formula",required:"Required",form:"Form",table:"Table",import:"Excel import",export:"Excel export",save:"Save",remove:"Disable",loading:"Loading…",saved:"Settings saved.",empty:"No custom fields for this module.",hint:"Native business fields remain unchanged. Calculated fields never alter stock or accounting amounts.",error:"Could not save settings."},
 ar:{title:"تخصيص النماذج",intro:"تحكم في الوحدات والحقول الحرة ومكان ظهورها في النماذج والجداول وملفات Excel.",module:"الموديول",units:"الوحدات والهيكل التنظيمي",orgUnits:"الوحدات التنظيمية",enableOrgUnits:"تفعيل الوحدات التنظيمية",measureUnits:"وحدات القياس",enableMeasureUnits:"تفعيل وحدات القياس",unitList:"وحدات القياس المتاحة",unitHint:"اكتب اسم الوحدة كما تستعمله مؤسستك (مثلاً U3/2 أو m² أو kg)، وافصل بينها بفاصلة أو سطر جديد.",nativeFields:"الحقول الأصلية",nativeHint:"أظهر أو أخفِ الحقول الموجودة في النماذج والجداول وقوالب Excel.",nativeForm:"النموذج",nativeTable:"الجدول",nativeImport:"استيراد Excel",nativeExport:"تصدير Excel",inherit:"اتباع الإعداد العام",fields:"الحقول المخصصة",add:"إضافة حقل",edit:"تعديل",formulaInvalid:"الصيغة غير صالحة. استعمل الأرقام والحقول والدوال المسموح بها فقط.",key:"المعرّف التقني",label:"اسم الحقل",type:"نوع الحقل",options:"الخيارات (افصل بينها بفواصل)",formula:"الصيغة",required:"إجباري",form:"الفورم",table:"الجدول",import:"استيراد Excel",export:"تصدير Excel",save:"حفظ",remove:"تعطيل",loading:"جار التحميل…",saved:"تم حفظ الإعدادات.",empty:"لا توجد حقول مخصصة في هذا الموديول.",hint:"الحقول الأصلية لا تتغير. الحقول المحسوبة لا تعدّل المخزون أو المبالغ المحاسبية.",error:"تعذر حفظ الإعدادات."}
};
export default function CompanyCustomizationCenter({companyId,lang,canManage,userId,onSettingsSaved}:{companyId:string;lang:Lang;canManage:boolean;userId:string;onSettingsSaved?:()=>void}){
 const t=copy[lang],rtl=lang==="ar";
 const [selected,setSelected]=useState("global"),[settings,setSettings]=useState<ModuleSettings[]>([]),[fields,setFields]=useState<CustomField[]>([]);
 const [loading,setLoading]=useState(true),[busy,setBusy]=useState(false),[notice,setNotice]=useState("");
 const [draft,setDraft]=useState({field_key:"",label:"",field_type:"text" as FieldType,options:"",formula:"",required:false,visible_in_form:true,visible_in_table:true,included_in_import:true,included_in_export:true});
 const [editingFieldId,setEditingFieldId]=useState<string|null>(null);
 const currentSettings=settings.find(x=>x.module_key===selected)?.settings||{};
 const globalSettings=settings.find(x=>x.module_key==="global")?.settings||{};
 const orgUnitConfig=currentSettings.organizationalUnits||{};
 const measureUnitConfig=currentSettings.measurementUnits||{};
 const inheritedOrgUnits=selected!=="global"&&(orgUnitConfig.enabled===null||orgUnitConfig.enabled===undefined);
 const inheritedMeasureUnits=selected!=="global"&&(measureUnitConfig.enabled===null||measureUnitConfig.enabled===undefined);
 const orgUnitsEnabled=selected==="global"?(orgUnitConfig.enabled??true):(inheritedOrgUnits?(globalSettings.organizationalUnits?.enabled??true):orgUnitConfig.enabled);
 const measureUnitsEnabled=selected==="global"?(measureUnitConfig.enabled??true):(inheritedMeasureUnits?(globalSettings.measurementUnits?.enabled??true):measureUnitConfig.enabled);
 const unitValues=selected==="global"?(measureUnitConfig.values||defaultUnits):(measureUnitConfig.values||globalSettings.measurementUnits?.values||defaultUnits);
 const moduleFields=useMemo(()=>fields.filter(f=>f.module_key===selected&&f.is_active).sort((a,b)=>a.sort_order-b.sort_order),[fields,selected]);
 useEffect(()=>{let active=true;(async()=>{setLoading(true);const [s,f]=await Promise.all([
   supabase!.from("company_module_settings").select("id,module_key,settings").eq("company_id",companyId),
   supabase!.from("company_custom_fields").select("*").eq("company_id",companyId).order("sort_order")
  ]);if(!active)return;if(!s.error)setSettings((s.data||[]) as ModuleSettings[]);if(!f.error)setFields((f.data||[]) as CustomField[]);if(s.error||f.error)setNotice(t.error);setLoading(false);})();return()=>{active=false};},[companyId]);
 const patchSettings=(patch:Record<string,any>)=>setSettings(old=>{const found=old.find(x=>x.module_key===selected);const next={...(found?.settings||{}),...patch};return found?old.map(x=>x.module_key===selected?{...x,settings:next}:x):[...old,{module_key:selected,settings:next}];});
 const saveSettings=async()=>{if(!canManage||!supabase)return;setBusy(true);setNotice("");try{const row=settings.find(x=>x.module_key===selected);const payload={company_id:companyId,module_key:selected,settings:row?.settings||{},updated_by:userId,updated_at:new Date().toISOString()};const {error}=await supabase.from("company_module_settings").upsert(payload,{onConflict:"company_id,module_key"});if(error)throw error;setNotice(t.saved);onSettingsSaved?.();}catch(e){setNotice(t.error);}finally{setBusy(false);}};
 const saveField=async()=>{if(!canManage||!supabase)return;const key=draft.field_key.trim().toLowerCase().replace(/[^a-z0-9_]+/g,"_").replace(/^[^a-z]+/,"");if(!key||!draft.label.trim())return;if(draft.field_type==="formula"){try{const identifiers=[...draft.formula.matchAll(/[a-zA-Z_][a-zA-Z0-9_]*/g)].map(x=>x[0]).filter(x=>!["abs","ceil","floor","round","sqrt","min","max"].includes(x));validateSafeFormula(draft.formula,identifiers);}catch{setNotice(t.formulaInvalid);return;}}setBusy(true);setNotice("");try{const existing=editingFieldId?fields.find(f=>f.id===editingFieldId):fields.find(f=>f.module_key===selected&&f.field_key===key);const payload={company_id:companyId,module_key:selected,field_key:key,label:{fr:draft.label.trim(),en:draft.label.trim(),ar:draft.label.trim()},field_type:draft.field_type,options:["select","multi"].includes(draft.field_type)?draft.options.split(",").map(x=>x.trim()).filter(Boolean):[],formula:draft.field_type==="formula"?draft.formula.trim():null,required:draft.required,visible_in_form:draft.visible_in_form,visible_in_table:draft.visible_in_table,included_in_import:draft.included_in_import,included_in_export:draft.included_in_export,sort_order:existing?.sort_order??moduleFields.length,is_active:true,created_by:userId,updated_at:new Date().toISOString()};const result=existing?await supabase.from("company_custom_fields").update(payload).eq("id",existing.id).eq("company_id",companyId).select("*").single():await supabase.from("company_custom_fields").insert(payload).select("*").single();if(result.error)throw result.error;setFields(old=>existing?old.map(x=>x.id===existing.id?result.data as CustomField:x):[...old,result.data as CustomField]);setDraft({field_key:"",label:"",field_type:"text",options:"",formula:"",required:false,visible_in_form:true,visible_in_table:true,included_in_import:true,included_in_export:true});setEditingFieldId(null);setNotice(t.saved);}catch(e){setNotice(t.error);}finally{setBusy(false);}};
 const disableField=async(field:CustomField)=>{if(!canManage||!supabase)return;if(editingFieldId===field.id)setEditingFieldId(null);const {error}=await supabase.from("company_custom_fields").update({is_active:false,updated_at:new Date().toISOString()}).eq("id",field.id).eq("company_id",companyId);if(error){setNotice(t.error);return;}setFields(old=>old.map(x=>x.id===field.id?{...x,is_active:false}:x));};
 if(loading)return <section className="panel gsp-customization"><p>{t.loading}</p></section>;
 return <section className="panel gsp-customization" dir={rtl?"rtl":"ltr"}>
  <div className="panel-head"><div><span className="eyebrow"><Settings2 size={14}/> {lang==="ar"?"إعدادات المؤسسة":lang==="en"?"COMPANY WORKSPACE":"ESPACE ENTREPRISE"}</span><h3>{t.title}</h3><p>{t.intro}</p></div><Layers3 size={22}/></div>
  <div className="gsp-customization-layout">
   <aside className="gsp-customization-modules"><label>{t.module}</label>{modules.map(([key,fr,en,ar])=><button type="button" key={key} className={selected===key?"active":""} onClick={()=>{setSelected(key);setNotice("");}}>{lang==="ar"?ar:lang==="en"?en:fr}</button>)}</aside>
   <div className="gsp-customization-content">
    <section className="gsp-customization-section"><div className="gsp-customization-section-head"><div><Ruler size={17}/><h4>{t.units}</h4></div><button type="button" className="secondary-btn" onClick={saveSettings} disabled={!canManage||busy}><Save size={15}/>{t.save}</button></div>
     {selected!=="global"&&<label className="gsp-inherit"><input type="checkbox" checked={inheritedOrgUnits} disabled={!canManage} onChange={e=>patchSettings({organizationalUnits:{...orgUnitConfig,enabled:e.target.checked?null:true}})}/>{t.orgUnits} · {t.inherit}</label>}
     <label className="gsp-customization-switch"><span>{t.enableOrgUnits}</span><input type="checkbox" checked={!!orgUnitsEnabled} disabled={!canManage||inheritedOrgUnits} onChange={e=>patchSettings({organizationalUnits:{...orgUnitConfig,enabled:e.target.checked}})}/></label>
     {selected!=="global"&&<label className="gsp-inherit"><input type="checkbox" checked={inheritedMeasureUnits} disabled={!canManage} onChange={e=>patchSettings({measurementUnits:{...measureUnitConfig,enabled:e.target.checked?null:true}})}/>{t.measureUnits} · {t.inherit}</label>}
     <label className="gsp-customization-switch"><span>{t.enableMeasureUnits}</span><input type="checkbox" checked={!!measureUnitsEnabled} disabled={!canManage||inheritedMeasureUnits} onChange={e=>patchSettings({measurementUnits:{...measureUnitConfig,enabled:e.target.checked}})}/></label>
     <label className="gsp-customization-label">{t.unitList}<textarea rows={2} value={unitValues.join(", ")} disabled={!canManage||!measureUnitsEnabled} onChange={e=>patchSettings({measurementUnits:{...measureUnitConfig,enabled:selected==="global"?measureUnitsEnabled:(measureUnitConfig.enabled??null),values:Array.from(new Set(e.target.value.split(/[\\n,;]+/).map(x=>x.trim()).filter(Boolean)))}})}/><small>{t.unitHint}</small></label>
    </section>
    <section className="gsp-customization-section"><div className="gsp-customization-section-head"><div><SlidersHorizontal size={17}/><h4>{t.fields}</h4></div></div>
     {moduleFields.length===0?<p className="gsp-customization-empty">{t.empty}</p>:<div className="gsp-custom-field-list">{moduleFields.map(field=><article className="gsp-custom-field-row" key={field.id}><GripVertical size={16}/><div className="gsp-custom-field-main"><b>{field.label?.[lang]||field.label?.fr||field.field_key}</b><small>{field.field_key} · {typeNames[lang][field.field_type]}{field.required?" · *":""}</small><div className="gsp-custom-field-flags">{field.visible_in_form&&<span>{t.form}</span>}{field.visible_in_table&&<span>{t.table}</span>}{field.included_in_import&&<span>{t.import}</span>}{field.included_in_export&&<span>{t.export}</span>}</div></div>{canManage&&<><button type="button" className="ops-icon-btn" title={t.edit} onClick={()=>{setEditingFieldId(field.id);setDraft({field_key:field.field_key,label:field.label?.[lang]||field.label?.fr||field.field_key,field_type:field.field_type,options:(field.options||[]).join(", "),formula:field.formula||"",required:field.required,visible_in_form:field.visible_in_form,visible_in_table:field.visible_in_table,included_in_import:field.included_in_import,included_in_export:field.included_in_export});}}><Pencil size={15}/></button><button type="button" className="ops-icon-btn" title={t.remove} onClick={()=>void disableField(field)}><Trash2 size={15}/></button></>}</article>)}</div>}
     <div className="gsp-custom-field-builder"><div className="gsp-custom-field-grid">
      <label>{t.key}<input value={draft.field_key} disabled={!canManage||!!editingFieldId} onChange={e=>setDraft(x=>({...x,field_key:e.target.value}))} placeholder="custom_reference"/></label>
      <label>{t.label}<input value={draft.label} disabled={!canManage} onChange={e=>setDraft(x=>({...x,label:e.target.value}))}/></label>
      <label>{t.type}<select value={draft.field_type} disabled={!canManage} onChange={e=>setDraft(x=>({...x,field_type:e.target.value as FieldType}))}>{(["text","number","date","select","multi","boolean","formula"] as FieldType[]).map(type=><option key={type} value={type}>{typeNames[lang][type]}</option>)}</select></label>
      {["select","multi"].includes(draft.field_type)&&<label className="span-2">{t.options}<input value={draft.options} disabled={!canManage} onChange={e=>setDraft(x=>({...x,options:e.target.value}))}/></label>}
      {draft.field_type==="formula"&&<label className="span-2">{t.formula}<input value={draft.formula} disabled={!canManage} onChange={e=>setDraft(x=>({...x,formula:e.target.value}))} placeholder="quantity * unit_price"/></label>}
     </div>
     <div className="gsp-custom-field-toggles">
      {([[ "required",t.required],["visible_in_form",t.form],["visible_in_table",t.table],["included_in_import",t.import],["included_in_export",t.export]] as const).map(([key,label])=><label key={key}><input type="checkbox" checked={draft[key]} disabled={!canManage} onChange={e=>setDraft(x=>({...x,[key]:e.target.checked}))}/>{label}</label>)}
     </div>
     <div className="gsp-custom-field-builder-actions"><button type="button" className="primary-btn" onClick={()=>void saveField()} disabled={!canManage||busy||!draft.field_key.trim()||!draft.label.trim()}><Plus size={16}/>{editingFieldId?t.edit:t.add}</button>{editingFieldId&&<button type="button" className="secondary-btn" onClick={()=>{setEditingFieldId(null);setDraft({field_key:"",label:"",field_type:"text",options:"",formula:"",required:false,visible_in_form:true,visible_in_table:true,included_in_import:true,included_in_export:true});}}>{lang==="ar"?"إلغاء التعديل":lang==="en"?"Cancel edit":"Annuler la modification"}</button>}</div></div>
    </section>
    <section className="gsp-customization-section"><div className="gsp-customization-section-head"><div><SlidersHorizontal size={17}/><h4>{t.nativeFields}</h4></div><button type="button" className="secondary-btn" onClick={saveSettings} disabled={!canManage||busy}><Save size={15}/>{t.save}</button></div><p className="gsp-customization-hint">{t.nativeHint}</p>
     {(nativeFieldCatalog[selected]||[]).length===0?<p className="gsp-customization-empty">{t.empty}</p>:<div className="gsp-custom-field-list">{(nativeFieldCatalog[selected]||[]).map(field=>{const nativeConfig=(settings.find(x=>x.module_key===selected)?.settings?.nativeFields||{})[field.key]||{};return <article className="gsp-custom-field-row" key={field.key}><div className="gsp-custom-field-main"><b>{field.label}</b><small>{field.key}</small><div className="gsp-custom-field-toggles">{([[ "visible_in_form",t.nativeForm],["visible_in_table",t.nativeTable],["included_in_import",t.nativeImport],["included_in_export",t.nativeExport]] as const).map(([surface,label])=><label key={surface}><input type="checkbox" checked={surface==="visible_in_form"&&(requiredNativeFields[selected]||[]).includes(field.key)?true:nativeConfig[surface]!==false} disabled={!canManage||(surface==="visible_in_form"&&(requiredNativeFields[selected]||[]).includes(field.key))} onChange={e=>patchSettings({nativeFields:{...(settings.find(x=>x.module_key===selected)?.settings?.nativeFields||{}),[field.key]:{...nativeConfig,[surface]:e.target.checked}}})}/>{label}</label>)}</div></div></article>})}</div>}
    </section>
    <p className="gsp-customization-hint">{t.hint}</p>
    {notice&&<p className="gsp-customization-notice" role="status">{notice}</p>}
   </div>
  </div>
 </section>;
}
