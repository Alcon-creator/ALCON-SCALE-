"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const CreateUserSchema = z.object({
  email: z.email({ error: "Email inválido" }),
  full_name: z
    .string()
    .trim()
    .min(2, { error: "Nombre obligatorio (mín 2 caracteres)" }),
  role: z.enum(["admin", "vendedor"], { error: "Rol inválido" }),
  password: z
    .string()
    .min(6, { error: "La contraseña debe tener al menos 6 caracteres" }),
});

export type CreateUserState = { error?: string } | null;

export async function createUserAction(
  _prev: CreateUserState,
  formData: FormData
): Promise<CreateUserState> {
  const parsed = CreateUserSchema.safeParse({
    email: formData.get("email"),
    full_name: formData.get("full_name"),
    role: formData.get("role"),
    password: formData.get("password"),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Datos inválidos" };
  }

  const supabase = await createClient();
  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (!session) return { error: "Sesión expirada" };

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!supabaseUrl || !anonKey) {
    return { error: "Configuración de servidor incompleta" };
  }

  // El gateway de Supabase exige AMBOS headers: Authorization (JWT del usuario)
  // y apikey (anon key). Sin apikey → 401 antes de llegar a la función.
  const response = await fetch(`${supabaseUrl}/functions/v1/create-user`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${session.access_token}`,
      apikey: anonKey,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(parsed.data),
  });

  if (!response.ok) {
    const text = await response.text();
    let errMessage = `No se pudo crear el usuario (${response.status})`;
    try {
      const parsedBody = JSON.parse(text) as {
        error?: string;
        message?: string;
        msg?: string;
      };
      errMessage =
        parsedBody.error ??
        parsedBody.message ??
        parsedBody.msg ??
        (text.length > 0 ? text : errMessage);
    } catch {
      if (text.length > 0) errMessage = text;
    }
    return { error: errMessage };
  }

  revalidatePath("/admin/usuarios");
  redirect("/admin/usuarios");
}

export async function setUserActiveAction(userId: string, active: boolean) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Sesión expirada");
  if (user.id === userId) {
    throw new Error("No podés desactivar tu propia cuenta");
  }

  const { error } = await supabase
    .from("profiles")
    .update({ active })
    .eq("user_id", userId);
  if (error) throw new Error(error.message);
  revalidatePath("/admin/usuarios");
}
