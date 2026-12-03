import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const COMPANY_ID = "496c6d2b-df22-4859-af96-48196b0a39c3";
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-engineering-timestamp, x-engineering-nonce, x-engineering-signature",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json",
};

function response(status: number, body: Record<string, unknown>) {
  return new Response(JSON.stringify(body), { status, headers: cors });
}

function toBase64(bytes: Uint8Array) {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

async function verifySignature(secret: string, timestamp: string, nonce: string, rawBody: string, signature: string) {
  const key = await crypto.subtle.importKey(
    "raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]
  );
  const signed = new TextEncoder().encode(timestamp + "." + nonce + "." + rawBody);
  const expected = toBase64(new Uint8Array(await crypto.subtle.sign("HMAC", key, signed)))
    .replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
  if (expected.length !== signature.length) return false;
  let diff = 0;
  for (let i = 0; i < expected.length; i++) diff |= expected.charCodeAt(i) ^ signature.charCodeAt(i);
  return diff === 0;
}

function normalizeUnit(value: string) {
  return value.trim().toUpperCase().replace(/-/g, "/").replace(/\s+/g, "");
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return response(405, { error: "Method not allowed" });

  const secret = Deno.env.get("ENGINEERING_SSO_SHARED_SECRET") || "";
  const url = Deno.env.get("SUPABASE_URL") || "";
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
  if (secret.length < 32 || !url || !serviceKey) return response(503, { error: "Sync service is not configured" });

  const timestamp = req.headers.get("x-engineering-timestamp") || "";
  const nonce = req.headers.get("x-engineering-nonce") || "";
  const signature = req.headers.get("x-engineering-signature") || "";
  const seconds = Number(timestamp);
  if (!Number.isFinite(seconds) || Math.abs(Date.now() / 1000 - seconds) > 300 ||
      !/^[A-Za-z0-9_-]{20,100}$/.test(nonce) || !signature) {
    return response(401, { error: "Invalid or expired sync signature" });
  }

  const rawBody = await req.text();
  if (rawBody.length > 2_000_000) return response(413, { error: "Equipment sync payload is too large" });
  if (!await verifySignature(secret, timestamp, nonce, rawBody, signature)) {
    return response(401, { error: "Invalid sync signature" });
  }

  let payload: any;
  try { payload = JSON.parse(rawBody); } catch { return response(400, { error: "Invalid JSON payload" }); }
  if (payload?.company_id !== COMPANY_ID || !Array.isArray(payload?.machines) ||
      payload.machines.length > 1000) return response(400, { error: "Invalid company or equipment payload" });

  const supabase = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const nonceInsert = await supabase.from("engineering_equipment_sync_nonces").insert({
    company_id: COMPANY_ID, nonce, expires_at: new Date((seconds + 600) * 1000).toISOString()
  });
  if (nonceInsert.error) {
    if (nonceInsert.error.code === "23505") return response(409, { error: "Sync request already processed" });
    return response(500, { error: "Could not register sync request" });
  }

  await supabase.from("engineering_equipment_sync_nonces").delete().lt("expires_at", new Date().toISOString());

  const { data: existingUnits, error: unitReadError } = await supabase
    .from("org_units").select("id,code,site_id,service_id")
    .eq("company_id", COMPANY_ID);
  if (unitReadError) return response(500, { error: "Could not load organization units" });

  const unitMap = new Map((existingUnits || []).map((u: any) => [normalizeUnit(u.code), u]));
  const { data: sites, error: siteReadError } = await supabase
    .from("org_sites").select("id,code").eq("company_id", COMPANY_ID);
  if (siteReadError) return response(500, { error: "Could not load organization sites" });
  const siteMap = new Map((sites || []).map((s: any) => [s.code, s.id]));

  const output: any[] = [];
  const errors: string[] = [];
  for (const machine of payload.machines) {
    const tag = String(machine?.tag || "").trim();
    const sourceUuid = String(machine?.uuid || "").trim();
    const name = String(machine?.designation || "").trim();
    const sourceUnit = String(machine?.unite || "").trim();
    const sourceSite = String(machine?.site || "").trim();
    if (!tag || !sourceUuid || !name || !sourceUnit || !/^[A-Za-z0-9._/-]{1,100}$/.test(tag)) {
      errors.push(tag || "missing-tag");
      continue;
    }

    let unit = unitMap.get(normalizeUnit(sourceUnit));
    if (!unit) {
      const siteCode = /S02$/i.test(sourceUnit) || /SITE\s*0?2/i.test(sourceSite) ? "ENG-S2" : "ENG-S1";
      let siteId = siteMap.get(siteCode);
      if (!siteId) {
        const siteInsert = await supabase.from("org_sites").insert({
          company_id: COMPANY_ID, code: siteCode,
          name: siteCode === "ENG-S2" ? "Engineering — Site 02" : "Engineering — Site 01",
          is_active: true
        }).select("id").single();
        if (siteInsert.error || !siteInsert.data) { errors.push(tag); continue; }
        siteId = siteInsert.data.id;
        siteMap.set(siteCode, siteId);
      }
      const unitInsert = await supabase.from("org_units").insert({
        company_id: COMPANY_ID, site_id: siteId, code: sourceUnit,
        name: sourceUnit.replace(/__/g, " — ").replace(/_/g, " "), is_active: true
      }).select("id,code,site_id,service_id").single();
      if (unitInsert.error || !unitInsert.data) { errors.push(tag); continue; }
      unit = unitInsert.data;
      unitMap.set(normalizeUnit(unit.code), unit);
    }

    const record = {
      company_id: COMPANY_ID,
      site_id: unit.site_id,
      unit_id: unit.id,
      service_id: unit.service_id || null,
      equipment_tag: tag,
      name,
      manufacturer: machine.marque || null,
      model: machine.modele || null,
      serial_number: machine.numero_serie || null,
      location: machine.zone || null,
      status: Number(machine.actif) === 1 ? "active" : "inactive",
      is_active: Number(machine.actif) === 1,
      notes: machine.commentaire || null,
      source_system: "engineering",
      source_equipment_uuid: sourceUuid,
      source_site: sourceSite || null,
      source_unit: sourceUnit,
      source_group: machine.groupe || null,
      source_zone: machine.zone || null,
      commissioned_at: machine.date_mise_service || null,
      source_updated_at: machine.date_modification || null,
      updated_at: new Date().toISOString()
    };
    const saved = await supabase.from("org_equipment")
      .upsert(record, { onConflict: "company_id,equipment_tag" })
      .select("id,equipment_tag")
      .single();
    if (saved.error || !saved.data) { errors.push(tag); continue; }
    output.push(saved.data);
  }

  return response(errors.length ? 207 : 200, {
    ok: errors.length === 0,
    received: payload.machines.length,
    synced: output.length,
    failed: errors.length,
    failed_tags: errors.slice(0, 50),
    company_id: COMPANY_ID
  });
});
