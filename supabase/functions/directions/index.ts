// supabase/functions/directions/index.ts
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const body = await req.json();
    const { origin, destination, mode } = body as {
      origin: { lat: number; lng: number };
      destination: { lat: number; lng: number };
      mode?: "walking" | "driving";
    };

    if (!origin?.lat || !origin?.lng || !destination?.lat || !destination?.lng) {
      return new Response(JSON.stringify({ error: "Missing origin/destination" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const key = Deno.env.get("GOOGLE_MAPS_SERVER_KEY");
    if (!key) {
      return new Response(JSON.stringify({ error: "Missing GOOGLE_MAPS_SERVER_KEY" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const travelMode = mode === "driving" ? "driving" : "walking";

    const url =
      "https://maps.googleapis.com/maps/api/directions/json" +
      `?origin=${origin.lat},${origin.lng}` +
      `&destination=${destination.lat},${destination.lng}` +
      `&mode=${travelMode}` +
      `&key=${key}`;

    const res = await fetch(url);
    const json = await res.json();

    return new Response(JSON.stringify(json), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    return new Response(JSON.stringify({ error: String(e) }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
