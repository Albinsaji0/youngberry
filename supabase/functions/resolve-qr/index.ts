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

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const body = await req.json().catch(() => ({}));
    const codeRaw = (body as any)?.code ?? "";
    const code = String(codeRaw).trim().toUpperCase();

    if (!code || code.length < 5) return json({ error: "Invalid code" }, 400);

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

    if (!supabaseUrl || !serviceRoleKey) {
      return json({ error: "Missing env vars" }, 500);
    }

    const sb = createClient(supabaseUrl, serviceRoleKey);

    const { data: row, error } = await sb
      .from("business_qr_codes")
      .select(
        "code,active,business:business_id(id,name,address,postcode_area,city,latitude,longitude,main_image_url,gallery_image_urls,phone_number,is_verified)"
      )
      .eq("code", code)
      .maybeSingle();

    if (error) return json({ error: error.message }, 500);
    if (!row) return json({ error: "Code not found" }, 404);
    if (!row.active) return json({ error: "Code inactive" }, 403);

    return json({ business: row.business, code: row.code }, 200);
  } catch (e: any) {
    return json({ error: e?.message ?? "Unknown error" }, 500);
  }
});
