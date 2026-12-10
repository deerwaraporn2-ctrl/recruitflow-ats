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
  password?: unknown;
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
      console.error(
        `Could not verify caller profile role: ${JSON.stringify({
          code: callerProfileError.code,
          message: callerProfileError.message,
          details: callerProfileError.details,
          hint: callerProfileError.hint,
        })}`,
      );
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
    const password = typeof payload.password === "string" ? payload.password : "";

    if (fullName.length < 2 || fullName.length > 120) return respond({ error: "Enter a name between 2 and 120 characters." }, 400);
    if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return respond({ error: "Enter a valid email address." }, 400);
    if (password.length < 8 || password.length > 72) return respond({ error: "The temporary password must be 8–72 characters." }, 400);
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

    // Create the user directly with a temporary password (no email is sent, so no email rate limits).
    const { data: created, error: createError } = await adminClient.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { full_name: fullName },
    });
    if (createError) {
      console.error(`createUser failed: ${JSON.stringify({ status: createError.status, code: createError.code, message: createError.message })}`);
      const alreadyExists = createError.code === "email_exists" || /already (been )?registered/i.test(createError.message);
      if (alreadyExists) return respond({ error: "An account with this email already exists." }, 409);
      return respond({ error: createError.message }, createError.status && createError.status < 500 ? createError.status : 500);
    }
    if (!created.user) return respond({ error: "Auth did not return the new user." }, 500);
    const newUserId = created.user.id;

    // Upsert (not insert) so this also works if a database trigger already created a profile row.
    const { error: profileError } = await adminClient.from("profiles").upsert({
      id: newUserId,
      full_name: fullName,
      email,
      role,
      company_id: role === "customer" ? companyId : null,
    }, { onConflict: "id" });

    if (profileError) {
      console.error(
        `Could not save new user's profile: ${JSON.stringify({
          code: profileError.code,
          message: profileError.message,
          details: profileError.details,
          hint: profileError.hint,
        })}`,
      );
      const { error: cleanupError } = await adminClient.auth.admin.deleteUser(newUserId);
      if (cleanupError) console.error(`Cleanup failed, orphan auth user ${newUserId}: ${cleanupError.message}`);
      return respond({ error: `The profile could not be saved: ${profileError.message}` }, 500);
    }

    return respond({
      account: {
        id: newUserId,
        name: fullName,
        email,
        role: role === "platform_admin" ? "Platform Admin" : "Customer Admin",
        companyId: role === "customer" ? companyId : null,
        lastActive: "Never",
      },
    }, 201);
  } catch (unexpected) {
    console.error("admin-create-user unexpected error:", unexpected);
    return respond({ error: "Account creation failed unexpectedly." }, 500);
  }
});
