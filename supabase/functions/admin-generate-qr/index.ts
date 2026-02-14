const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function makeCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let s = "MRC-";
  for (let i = 0; i < 5; i++) s += chars[Math.floor(Math.random() * chars.length)];
  return s;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const body = await req.json().catch(() => ({}));
    const businessId = String((body as any)?.businessId ?? "").trim();
    if (!businessId) return json({ error: "Missing businessId" }, 400);

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!supabaseUrl || !serviceRoleKey) return json({ error: "Missing env" }, 500);

    const sb = createClient(supabaseUrl, serviceRoleKey);

    const { data: existing, error: existingErr } = await sb
      .from("business_qr_codes")
      .select("code,active")
      .eq("business_id", businessId)
      .maybeSingle();

    if (existingErr) return json({ error: existingErr.message }, 500);
    if (existing?.code) return json({ code: existing.code, active: existing.active }, 200);

    for (let attempt = 0; attempt < 12; attempt++) {
      const code = makeCode();

      const { error: insertErr } = await sb.from("business_qr_codes").insert({
        business_id: businessId,
        code,
        active: true,
      });

      if (!insertErr) return json({ code, active: true }, 201);

      const msg = String(insertErr.message || "");
      if (msg.toLowerCase().includes("duplicate") || msg.toLowerCase().includes("unique")) continue;

      return json({ error: insertErr.message }, 500);
    }

    return json({ error: "Failed to generate unique code" }, 500);
  } catch (e: any) {
    return json({ error: e?.message ?? "Unknown error" }, 500);
  }
});
