"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const MaterialInputSchema = z.object({
  id: z.string().uuid().nullish(),
  name: z.string().trim().min(1, { error: "El nombre es obligatorio" }),
  supplier: z
    .string()
    .trim()
    .nullish()
    .transform((v) => (v && v.length > 0 ? v : null)),
  avg_minutes_per_hoja: z.coerce
    .number({ error: "Minutos por HOJA inválido" })
    .positive({ error: "Debe ser mayor a 0" }),
});

export type MaterialFormState = { error?: string } | null;

function parseFormData(formData: FormData) {
  return MaterialInputSchema.safeParse({
    id: formData.get("id") || undefined,
    name: formData.get("name"),
    supplier: formData.get("supplier"),
    avg_minutes_per_hoja: formData.get("avg_minutes_per_hoja"),
  });
}

export async function upsertMaterialAction(
  _prev: MaterialFormState,
  formData: FormData
): Promise<MaterialFormState> {
  const parsed = parseFormData(formData);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Datos inválidos" };
  }

  const { id, name, supplier, avg_minutes_per_hoja } = parsed.data;
  const supabase = await createClient();

  if (id) {
    const { error } = await supabase
      .from("materials")
      .update({ name, supplier, avg_minutes_per_hoja })
      .eq("id", id);
    if (error) return { error: error.message };
    revalidatePath("/admin/materiales");
    revalidatePath(`/admin/materiales/${id}`);
  } else {
    const { error } = await supabase
      .from("materials")
      .insert({ name, supplier, avg_minutes_per_hoja });
    if (error) return { error: error.message };
    revalidatePath("/admin/materiales");
  }

  redirect("/admin/materiales");
}

export async function setMaterialActiveAction(id: string, active: boolean) {
  const supabase = await createClient();
  const { error } = await supabase
    .from("materials")
    .update({ active })
    .eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/admin/materiales");
  revalidatePath(`/admin/materiales/${id}`);
}
