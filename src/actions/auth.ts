"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireAdmin } from "@/lib/auth";
import { createTeacherSchema, loginSchema } from "@/lib/validators/schemas";

export interface ActionState {
  error?: string;
  success?: string;
}

export async function loginAction(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid credentials." };
  }

  if (
    !process.env.NEXT_PUBLIC_SUPABASE_URL ||
    !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  ) {
    return {
      error:
        "Supabase is not configured yet. Create .env.local with NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY, then restart the dev server.",
    };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });

  if (error || !data.user) {
    if (error?.message && !error.message.toLowerCase().includes("invalid login")) {
      return { error: error.message };
    }
    return { error: "Invalid email or password." };
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, is_active")
    .eq("id", data.user.id)
    .maybeSingle();

  if (!profile || !profile.is_active) {
    await supabase.auth.signOut();
    return {
      error: "Your account is inactive or missing a profile. Contact the admin.",
    };
  }

  redirect(profile.role === "admin" ? "/admin" : "/teacher");
}

export async function logoutAction(): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}

/**
 * Admin-only server action to provision a new teacher account.
 * Uses the server-only Supabase admin client (`SUPABASE_SERVICE_ROLE_KEY`).
 * Public sign-up is strictly disabled.
 */
export async function createTeacherAction(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await requireAdmin();

  const parsed = createTeacherSchema.safeParse({
    full_name: formData.get("full_name"),
    email: formData.get("email"),
    password: formData.get("password"),
    phone: formData.get("phone"),
    branch_id: formData.get("branch_id"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid teacher data." };
  }

  const adminClient = createAdminClient();

  const { data: createdUser, error: authError } =
    await adminClient.auth.admin.createUser({
      email: parsed.data.email,
      password: parsed.data.password,
      email_confirm: true,
      app_metadata: { role: "teacher" },
    });

  if (authError || !createdUser.user) {
    return {
      error: authError?.message ?? "Failed to create teacher auth account.",
    };
  }

  const { error: profileError } = await adminClient.from("profiles").insert({
    id: createdUser.user.id,
    role: "teacher",
    full_name: parsed.data.full_name,
    email: parsed.data.email.toLowerCase(),
    phone: parsed.data.phone || null,
    branch_id: parsed.data.branch_id,
    is_active: true,
  });

  if (profileError) {
    // Clean up orphaned auth user on profile insert failure
    await adminClient.auth.admin.deleteUser(createdUser.user.id);
    return { error: profileError.message };
  }

  revalidatePath("/admin/teachers");
  revalidatePath("/admin");
  return { success: `Teacher account created for ${parsed.data.email}.` };
}
