import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const GOOGLE_MAPS_SERVER_KEY = Deno.env.get("GOOGLE_MAPS_SERVER_KEY");
    if (!GOOGLE_MAPS_SERVER_KEY) {
      return new Response(
        JSON.stringify({ error: "GOOGLE_MAPS_SERVER_KEY not configured" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const body = await req.json();
    const { address, place_id } = body;

    if (!address && !place_id) {
      return new Response(
        JSON.stringify({ error: "Either 'address' or 'place_id' is required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    let formatted_address: string;
    let lat: number;
    let lng: number;

    if (place_id) {
      // Use Places Details API
      const url = `https://maps.googleapis.com/maps/api/place/details/json?place_id=${encodeURIComponent(place_id)}&fields=formatted_address,geometry&key=${GOOGLE_MAPS_SERVER_KEY}`;
      const response = await fetch(url);
      const data = await response.json();

      if (data.status !== "OK") {
        return new Response(
          JSON.stringify({ error: data.status, message: data.error_message || "Place details lookup failed" }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      formatted_address = data.result.formatted_address;
      lat = data.result.geometry.location.lat;
      lng = data.result.geometry.location.lng;
    } else {
      // Use Geocoding API
      const url = `https://maps.googleapis.com/maps/api/geocode/json?address=${encodeURIComponent(address)}&key=${GOOGLE_MAPS_SERVER_KEY}`;
      const response = await fetch(url);
      const data = await response.json();

      if (data.status !== "OK") {
        return new Response(
          JSON.stringify({ error: data.status, message: data.error_message || "Geocoding failed" }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      const result = data.results[0];
      formatted_address = result.formatted_address;
      lat = result.geometry.location.lat;
      lng = result.geometry.location.lng;
    }

    return new Response(
      JSON.stringify({ formatted_address, lat, lng }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error: unknown) {
    console.error("geocode_business error:", error);
    const message = error instanceof Error ? error.message : "Unknown error";
    return new Response(
      JSON.stringify({ error: "Internal server error", message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
