import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

type CreateUserRequest = {
  fullName?: unknown;
  email?: unknown;
  role?: unknown;
  companyId?: unknown;
};

function respond(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (request.method !== "POST") return respond({ error: "Method not allowed." }, 405);

  const authorization = request.headers.get("Authorization");
  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

  if (!authorization?.startsWith("Bearer ")) return respond({ error: "Authentication required." }, 401);
  if (!supabaseUrl || !anonKey || !serviceRoleKey) return respond({ error: "Server configuration is incomplete." }, 500);

  try {
    const token = authorization.slice("Bearer ".length);
    const authClient = createClient(supabaseUrl, anonKey, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data: { user: caller }, error: authError } = await authClient.auth.getUser(token);
    if (authError || !caller) return respond({ error: "Your session is invalid or expired." }, 401);

    const adminClient = createClient(supabaseUrl, serviceRoleKey, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data: callerProfile, error: callerProfileError } = await adminClient
      .from("profiles")
      .select("role")
      .eq("id", caller.id)
      .maybeSingle();

    if (callerProfileError) {
      console.error("Could not verify caller profile role:", {
        code: callerProfileError.code,
        message: callerProfileError.message,
        details: callerProfileError.details,
        hint: callerProfileError.hint,
      });
      return respond({ error: "Could not verify the caller's role." }, 500);
    }
    if (callerProfile?.role !== "platform_admin") return respond({ error: "Only platform admins can create accounts." }, 403);

    let payload: CreateUserRequest;
    try {
      payload = await request.json() as CreateUserRequest;
    } catch {
      return respond({ error: "Request body must be valid JSON." }, 400);
    }

    const fullName = typeof payload.fullName === "string" ? payload.fullName.trim() : "";
    const email = typeof payload.email === "string" ? payload.email.trim().toLowerCase() : "";
    const role = payload.role;
    const companyId = typeof payload.companyId === "string" ? payload.companyId : null;

    if (fullName.length < 2 || fullName.length > 120) return respond({ error: "Enter a name between 2 and 120 characters." }, 400);
    if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return respond({ error: "Enter a valid email address." }, 400);
    if (role !== "platform_admin" && role !== "customer") return respond({ error: "Choose a supported account role." }, 400);
    if (role === "customer" && !companyId) return respond({ error: "Customer accounts must be linked to a company." }, 400);
    if (role === "platform_admin" && companyId) return respond({ error: "Platform admin accounts cannot be linked to a customer company." }, 400);

    if (role === "customer") {
      const { data: company, error: companyError } = await adminClient
        .from("companies")
        .select("id")
        .eq("id", companyId)
        .maybeSingle();
      if (companyError) return respond({ error: "Could not verify the selected company." }, 500);
      if (!company) return respond({ error: "The selected company was not found." }, 400);
    }

    const { data: inviteData, error: inviteError } = await adminClient.auth.admin.inviteUserByEmail(email, {
      data: { full_name: fullName },
    });
    if (inviteError) return respond({ error: inviteError.message }, 400);
    if (!inviteData.user) return respond({ error: "Auth did not return the invited user." }, 500);

    const { error: profileError } = await adminClient.from("profiles").insert({
      id: inviteData.user.id,
      role,
      company_id: role === "customer" ? companyId : null,
    });

    if (profileError) {
      await adminClient.auth.admin.deleteUser(inviteData.user.id);
      return respond({ error: "The invitation was created, but the profile could not be saved." }, 500);
    }

    return respond({
      account: {
        id: inviteData.user.id,
        name: fullName,
        email,
        role: role === "platform_admin" ? "Platform Admin" : "Customer Admin",
        companyId: role === "customer" ? companyId : null,
        lastActive: "Never",
      },
    }, 201);
  } catch {
    return respond({ error: "Account creation failed unexpectedly." }, 500);
  }
});
