"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const CustomerSchema = z.object({
  id: z.string().uuid().nullish(),
  name: z.string().trim().min(1, { error: "El nombre es obligatorio" }),
  phone: z
    .string()
    .trim()
    .nullish()
    .transform((v) => (v && v.length > 0 ? v : null)),
  notes: z
    .string()
    .trim()
    .nullish()
    .transform((v) => (v && v.length > 0 ? v : null)),
});

export type CustomerFormState = { error?: string } | null;

export async function upsertCustomerAction(
  _prev: CustomerFormState,
  formData: FormData
): Promise<CustomerFormState> {
  const parsed = CustomerSchema.safeParse({
    id: formData.get("id") || undefined,
    name: formData.get("name"),
    phone: formData.get("phone"),
    notes: formData.get("notes"),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Datos inválidos" };
  }

  const { id, name, phone, notes } = parsed.data;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Sesión expirada" };

  if (id) {
    const { error } = await supabase
      .from("customers")
      .update({ name, phone, notes })
      .eq("id", id);
    if (error) return { error: error.message };
    revalidatePath("/clientes");
    revalidatePath(`/clientes/${id}`);
  } else {
    const { error } = await supabase
      .from("customers")
      .insert({ name, phone, notes, created_by: user.id });
    if (error) return { error: error.message };
    revalidatePath("/clientes");
  }

  redirect("/clientes");
}
