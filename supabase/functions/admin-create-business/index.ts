import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface Payload {
  owner_email: string;
  owner_password: string;
  business_name: string;
  address?: string | null;
  city?: string | null;
  postcode?: string | null;
  postcode_area?: string | null;
  category?: string | null;
  phone_number?: string | null;
  website_url?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  lead_id?: string | null; // Optional: link to merchant_lead after creation
}

Deno.serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceRole = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    // Verify the caller is an admin
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Missing authorization header" }), { 
        status: 401, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      });
    }

    const anonClient = createClient(supabaseUrl, Deno.env.get("SUPABASE_ANON_KEY")!, {
      auth: { persistSession: false },
      global: { headers: { Authorization: authHeader } }
    });

    const { data: { user }, error: authError } = await anonClient.auth.getUser();
    if (authError || !user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), { 
        status: 401, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      });
    }

    // Check if user has admin role
    const { data: roleData } = await anonClient
      .from('user_roles')
      .select('role')
      .eq('user_id', user.id)
      .eq('role', 'admin')
      .single();

    if (!roleData) {
      return new Response(JSON.stringify({ error: "Forbidden: Admin access required" }), { 
        status: 403, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      });
    }

    // Now use service role for privileged operations
    const admin = createClient(supabaseUrl, serviceRole, {
      auth: { persistSession: false },
    });

    const body = (await req.json()) as Payload;

    if (!body.owner_email || !body.owner_password || !body.business_name) {
      return new Response(JSON.stringify({ error: "Missing required fields: owner_email, owner_password, business_name" }), { 
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    // 1) Create auth user
    const { data: created, error: createErr } = await admin.auth.admin.createUser({
      email: body.owner_email.trim().toLowerCase(),
      password: body.owner_password,
      email_confirm: true,
    });

    if (createErr || !created.user) {
      return new Response(JSON.stringify({ error: createErr?.message ?? "Failed to create user" }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    const ownerUserId = created.user.id;

    // 2) Insert business role
    const { error: roleErr } = await admin.from("user_roles").insert({
      user_id: ownerUserId,
      role: "business",
    });

    if (roleErr) {
      // Cleanup if role insert fails
      await admin.auth.admin.deleteUser(ownerUserId);
      return new Response(JSON.stringify({ error: roleErr.message }), { 
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    // 3) Create business record
    const { data: biz, error: bizErr } = await admin
      .from("business")
      .insert({
        owner_user_id: ownerUserId,
        name: body.business_name,
        address: body.address ?? null,
        city: body.city ?? null,
        postcode: body.postcode ?? null,
        postcode_area: body.postcode_area ?? null,
        category: body.category ?? "other",
        phone_number: body.phone_number ?? null,
        website_url: body.website_url ?? null,
        latitude: body.latitude ?? null,
        longitude: body.longitude ?? null,
      })
      .select("id, owner_user_id, name")
      .single();

    if (bizErr || !biz) {
      // Cleanup if business insert fails
      await admin.from("user_roles").delete().eq("user_id", ownerUserId).eq("role", "business");
      await admin.auth.admin.deleteUser(ownerUserId);
      return new Response(JSON.stringify({ error: bizErr?.message ?? "Failed to create business" }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    // 4) If lead_id provided, link the business to the lead and mark as onboarded
    if (body.lead_id) {
      const { error: linkErr } = await admin
        .from("merchant_lead")
        .update({ 
          linked_business_id: biz.id,
          stage: 'onboarded'
        })
        .eq("id", body.lead_id);

      if (linkErr) {
        console.warn("Failed to link lead to business:", linkErr.message);
        // Don't fail the whole operation, just log it
      }

      // Log activity for the lead
      await admin.from("merchant_lead_activity").insert({
        lead_id: body.lead_id,
        activity_type: 'status_change',
        note: `Business created and linked: ${biz.name}`,
        metadata: { 
          business_id: biz.id, 
          owner_user_id: ownerUserId,
          from: 'accepted',
          to: 'onboarded'
        },
        created_by: user.id,
      });
    }

    // 5) Log to audit_log
    await admin.from("audit_log").insert({
      admin_user_id: user.id,
      action_type: 'create_business',
      entity_type: 'business',
      entity_id: biz.id,
      metadata: {
        business_name: biz.name,
        owner_email: body.owner_email,
        lead_id: body.lead_id ?? null,
      },
    });

    return new Response(
      JSON.stringify({
        business_id: biz.id,
        owner_user_id: biz.owner_user_id,
        business_name: biz.name,
      }),
      { 
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : "Unknown error";
    return new Response(JSON.stringify({ error: message }), { 
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }
});
