import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.3";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface CreateBusinessRequest {
  email: string;
  password: string;
  businessName: string;
  category?: string;
  address?: string;
  city?: string;
  postcode?: string;
  postcodeArea?: string;
  latitude?: number;
  longitude?: number;
  phoneNumber?: string;
  websiteUrl?: string;
  leadId?: string; // Optional: link to merchant_lead after creation
}

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Get authorization header
    const authHeader = req.headers.get('Authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Create client with user's token to verify admin role
    const supabaseUser = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      {
        global: {
          headers: { Authorization: authHeader },
        },
      }
    );

    // Verify caller is authenticated
    const { data: userData, error: userError } = await supabaseUser.auth.getUser();
    if (userError || !userData?.user) {
      return new Response(
        JSON.stringify({ error: 'Invalid token' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const adminUserId = userData.user.id;

    // Verify user has admin role
    const { data: roleData, error: roleError } = await supabaseUser
      .from('user_roles')
      .select('role')
      .eq('user_id', adminUserId)
      .eq('role', 'admin')
      .single();

    if (roleError || !roleData) {
      return new Response(
        JSON.stringify({ error: 'Forbidden: Admin role required' }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Parse request body
    const body: CreateBusinessRequest = await req.json();

    // Validate required fields
    if (!body.email || !body.password || !body.businessName) {
      return new Response(
        JSON.stringify({ error: 'Missing required fields: email, password, businessName' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Use service role client for admin operations
    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
      {
        auth: {
          autoRefreshToken: false,
          persistSession: false,
        },
      }
    );

    // Step 1: Create user account
    const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
      email: body.email,
      password: body.password,
      email_confirm: true, // Auto-confirm the email
    });

    if (authError) {
      console.error('Auth error:', authError);
      return new Response(
        JSON.stringify({ error: `Failed to create user: ${authError.message}` }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (!authData.user) {
      return new Response(
        JSON.stringify({ error: 'Failed to create user account' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const newUserId = authData.user.id;

    // Step 2: Assign business role
    const { error: roleInsertError } = await supabaseAdmin
      .from('user_roles')
      .insert({
        user_id: newUserId,
        role: 'business',
      });

    if (roleInsertError) {
      console.error('Role insert error:', roleInsertError);
      // Cleanup: delete the created user
      await supabaseAdmin.auth.admin.deleteUser(newUserId);
      return new Response(
        JSON.stringify({ error: `Failed to assign role: ${roleInsertError.message}` }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Step 3: Create business record
    const { data: businessData, error: businessError } = await supabaseAdmin
      .from('business')
      .insert({
        owner_user_id: newUserId,
        name: body.businessName,
        category: body.category || 'other',
        address: body.address || null,
        city: body.city || null,
        postcode: body.postcode || null,
        postcode_area: body.postcodeArea || null,
        latitude: body.latitude || null,
        longitude: body.longitude || null,
        phone_number: body.phoneNumber || null,
        website_url: body.websiteUrl || null,
      })
      .select()
      .single();

    if (businessError) {
      console.error('Business insert error:', businessError);
      // Cleanup: delete role and user
      await supabaseAdmin.from('user_roles').delete().eq('user_id', newUserId);
      await supabaseAdmin.auth.admin.deleteUser(newUserId);
      return new Response(
        JSON.stringify({ error: `Failed to create business: ${businessError.message}` }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Step 4: If leadId provided, link lead to business
    let leadLinked = false;
    if (body.leadId && businessData) {
      const { error: leadError } = await supabaseAdmin
        .from('merchant_lead')
        .update({
          linked_business_id: businessData.id,
          stage: 'onboarded',
        })
        .eq('id', body.leadId);

      if (!leadError) {
        leadLinked = true;
        // Log activity
        await supabaseAdmin
          .from('merchant_lead_activity')
          .insert({
            lead_id: body.leadId,
            activity_type: 'status_change',
            note: `Business created and linked: ${body.businessName}`,
            metadata: { linked_business_id: businessData.id, from: null, to: 'onboarded' },
            created_by: adminUserId,
          });
      }
    }

    // Step 5: Log to audit_log
    await supabaseAdmin
      .from('audit_log')
      .insert({
        admin_user_id: adminUserId,
        action_type: 'create_business',
        entity_type: 'business',
        entity_id: businessData.id,
        metadata: {
          business_name: body.businessName,
          owner_email: body.email,
          lead_id: body.leadId || null,
          lead_linked: leadLinked,
        },
      });

    return new Response(
      JSON.stringify({
        success: true,
        business: businessData,
        userId: newUserId,
        leadLinked,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error in admin-create-business:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
