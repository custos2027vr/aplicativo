import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) return json({ error: "Não autenticado." }, 401);

    const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY") ?? "";
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";

    const callerClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const adminClient = createClient(supabaseUrl, serviceRoleKey);

    const { data: authData, error: authErr } = await callerClient.auth.getUser();
    if (authErr || !authData.user) {
      return json({ error: "Sessão inválida." }, 401);
    }

    const { data: callerProfile, error: profileErr } = await adminClient
      .from("users")
      .select("id, tenant_id, role, is_active")
      .eq("auth_user_id", authData.user.id)
      .eq("is_active", true)
      .maybeSingle();

    if (profileErr || !callerProfile) {
      return json({ error: "Perfil de usuário não encontrado." }, 403);
    }

    if (!["administrador", "diretor"].includes(callerProfile.role)) {
      return json({ error: "Apenas administrador ou diretor podem gerenciar logins." }, 403);
    }

    const body = await req.json();
    const action = String(body.action ?? "");

    if (action === "create") {
      const email = String(body.email ?? "").trim();
      const password = String(body.password ?? "");
      const fullName = String(body.full_name ?? "").trim();
      const badgeCode = String(body.badge_code ?? "").trim();
      const sectorName = String(body.sector_name ?? "Geral").trim();
      const role = String(body.role ?? "operador");
      const pin = String(body.pin ?? "").trim();
      const monthlySalary = Number(body.monthly_base_salary ?? 0);
      const hourlyCost = Number(body.hourly_cost ?? 0);

      if (!fullName || !badgeCode) {
        return json({ error: "Nome e matrícula são obrigatórios." }, 400);
      }

      let createdAuthUserId: string | null = null;
      if (email && password) {
        if (password.length < 6) {
          return json({ error: "A senha deve ter pelo menos 6 caracteres." }, 400);
        }
        const { data: createdAuth, error: createAuthErr } =
          await adminClient.auth.admin.createUser({
            email,
            password,
            email_confirm: true,
          });
        if (createAuthErr) {
          return json({ error: createAuthErr.message }, 400);
        }
        createdAuthUserId = createdAuth.user?.id ?? null;
      }

      const { data: insertedUser, error: insertErr } = await adminClient
        .from("users")
        .insert({
          tenant_id: callerProfile.tenant_id,
          auth_user_id: createdAuthUserId,
          full_name: fullName,
          badge_code: badgeCode,
          pin_or_password_hash: pin ? `pin:${pin}` : "no_pin",
          role,
          sector_name: sectorName,
          is_active: true,
        })
        .select()
        .single();

      if (insertErr) {
        if (createdAuthUserId) {
          await adminClient.auth.admin.deleteUser(createdAuthUserId);
        }
        return json({ error: insertErr.message }, 400);
      }

      if (pin.length >= 4 && insertedUser?.id) {
        await callerClient.rpc("set_user_pin", {
          p_user_id: insertedUser.id,
          p_pin: pin,
        });
      }

      if (monthlySalary > 0 && insertedUser?.id) {
        const finalHourly = hourlyCost > 0 ? hourlyCost : Number(((monthlySalary * 12 * 1.584 + 15200) / 1950).toFixed(2));
        await adminClient.from("employee_cost_rates").insert({
          tenant_id: callerProfile.tenant_id,
          user_id: insertedUser.id,
          monthly_base_salary: monthlySalary,
          annual_total_cost: Number((finalHourly * 1950).toFixed(2)),
          annual_available_hours: 1950,
          hourly_cost: finalHourly,
          valid_from: new Date().toISOString().slice(0, 10),
        });
      }

      return json({ ok: true, user: insertedUser });
    }

    if (action === "delete") {
      const targetUserId = String(body.user_id ?? "");
      if (!targetUserId) return json({ error: "ID do usuário ausente." }, 400);
      if (targetUserId === callerProfile.id) {
        return json({ error: "Você não pode excluir o seu próprio usuário logado." }, 400);
      }

      const { data: target, error: findErr } = await adminClient
        .from("users")
        .select("id, tenant_id, auth_user_id")
        .eq("id", targetUserId)
        .eq("tenant_id", callerProfile.tenant_id)
        .maybeSingle();

      if (findErr || !target) {
        return json({ error: "Usuário não encontrado nesta empresa." }, 404);
      }

      const { error: delErr } = await adminClient
        .from("users")
        .delete()
        .eq("id", target.id)
        .eq("tenant_id", callerProfile.tenant_id);

      if (delErr) return json({ error: delErr.message }, 400);

      if (target.auth_user_id) {
        await adminClient.auth.admin.deleteUser(target.auth_user_id);
      }

      return json({ ok: true });
    }

    return json({ error: "Ação inválida." }, 400);
  } catch (err) {
    return json({ error: err instanceof Error ? err.message : "Erro interno." }, 500);
  }
});
