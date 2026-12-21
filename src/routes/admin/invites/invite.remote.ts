import { form } from "$app/server";
import * as v from "valibot";
import { supabaseAdmin } from "$lib/db/admin";
import { ok, fail } from "$lib/responses";
import type { Result } from "$lib/responses";
import { requireRole } from "$lib/auth/requireRole";

export const invite = form(
  v.object({
    email: v.pipe(v.string(), v.trim(), v.email(), v.toLowerCase()),
    role: v.pipe(v.string(), v.trim(), v.nonEmpty(), v.toLowerCase()),
  }),
  async ({ email, role }): Promise<Result<null>> => {
    const auth = requireRole("invites");
    if (!auth.ok) {
      return auth;
    }

    const { data: profileData, error: profileError } = await supabaseAdmin
      .from("profiles")
      .select("*")
      .eq("email", email)
      .maybeSingle();
    if (profileError) {
      return fail(profileError.message);
    }
    if (profileData) {
      return fail("User already exists");
    }

    const { error: inviteError } =
      await supabaseAdmin.auth.admin.inviteUserByEmail(email);
    if (inviteError) {
      return fail(inviteError.message);
    }

    const { data: insertData, error: insertError } = await supabaseAdmin
      .from("pending_invites")
      .upsert({ email, role, invited_by: auth.data.id });
    if (insertError) {
      return fail(insertError.message);
    }

    return ok(null);
  },
);
