"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import type { OrderStatus } from "@/lib/orders/status";
import { roundUpToQuarter } from "@/lib/orders/status";

// ------------------------------------------------------------
// Schemas
// ------------------------------------------------------------
const DimensionsSchema = z
  .object({
    ancho: z.number().positive().optional(),
    largo: z.number().positive().optional(),
    espesor: z.number().positive().optional(),
  })
  .partial();

const ItemSchema = z.object({
  material_id: z.string().uuid({ error: "Material inválido" }),
  hoja_count: z
    .number({ error: "Cantidad de HOJAs inválida" })
    .int({ error: "Debe ser un número entero" })
    .positive({ error: "Debe ser mayor a 0" }),
  dimensions: DimensionsSchema.nullish(),
});

const CreateOrderSchema = z.object({
  customer_id: z.string().uuid({ error: "Cliente obligatorio" }),
  delivery_date: z
    .string()
    .nullish()
    .transform((v) => (v && v.length > 0 ? v : null)),
  notes: z
    .string()
    .trim()
    .nullish()
    .transform((v) => (v && v.length > 0 ? v : null)),
  items: z.array(ItemSchema).min(1, { error: "Agrega al menos un item" }),
});

const UpdateOrderSchema = CreateOrderSchema.extend({
  id: z.string().uuid(),
});

// ------------------------------------------------------------
// Helpers
// ------------------------------------------------------------
function parseItems(raw: FormDataEntryValue | null) {
  if (typeof raw !== "string") return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

async function computeEstimatedDuration(
  items: Array<{ material_id: string; hoja_count: number }>
): Promise<number> {
  const supabase = await createClient();
  const materialIds = [...new Set(items.map((i) => i.material_id))];
  const { data: materials } = await supabase
    .from("materials")
    .select("id, avg_minutes_per_hoja")
    .in("id", materialIds);

  const map = new Map(
    materials?.map((m) => [m.id, parseFloat(String(m.avg_minutes_per_hoja))]) ??
      []
  );
  let total = 0;
  for (const it of items) {
    const mins = map.get(it.material_id);
    if (mins && Number.isFinite(mins)) {
      total += it.hoja_count * mins;
    }
  }
  return roundUpToQuarter(total);
}

// ------------------------------------------------------------
// Create Order
// ------------------------------------------------------------
export type OrderFormState = {
  error?: string;
} | null;

export async function createOrderAction(
  _prev: OrderFormState,
  formData: FormData
): Promise<OrderFormState> {
  const parsed = CreateOrderSchema.safeParse({
    customer_id: formData.get("customer_id"),
    delivery_date: formData.get("delivery_date"),
    notes: formData.get("notes"),
    items: parseItems(formData.get("items")),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Datos inválidos" };
  }

  const { customer_id, delivery_date, notes, items } = parsed.data;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Sesión expirada" };

  // Recalcula duración en server (no confiar en client)
  const estimated_duration_minutes = await computeEstimatedDuration(items);

  const { data: order, error: orderError } = await supabase
    .from("orders")
    .insert({
      customer_id,
      delivery_date,
      notes,
      estimated_duration_minutes:
        estimated_duration_minutes > 0 ? estimated_duration_minutes : null,
      responsible_user_id: user.id,
    })
    .select("id")
    .single();

  if (orderError || !order) {
    return { error: orderError?.message ?? "No se pudo crear el pedido" };
  }

  const itemsPayload = items.map((it) => ({
    order_id: order.id,
    material_id: it.material_id,
    hoja_count: it.hoja_count,
    dimensions: it.dimensions ?? null,
  }));

  const { error: itemsError } = await supabase
    .from("order_items")
    .insert(itemsPayload);

  if (itemsError) {
    // Rollback manual del order si los items fallan
    await supabase.from("orders").delete().eq("id", order.id);
    return { error: `Error al guardar items: ${itemsError.message}` };
  }

  revalidatePath("/pedidos");
  revalidatePath("/pendientes");
  redirect(`/pedidos/${order.id}`);
}

// ------------------------------------------------------------
// Update Order (notes + items)
// ------------------------------------------------------------
export async function updateOrderAction(
  _prev: OrderFormState,
  formData: FormData
): Promise<OrderFormState> {
  const parsed = UpdateOrderSchema.safeParse({
    id: formData.get("id"),
    customer_id: formData.get("customer_id"),
    delivery_date: formData.get("delivery_date"),
    notes: formData.get("notes"),
    items: parseItems(formData.get("items")),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Datos inválidos" };
  }

  const { id, customer_id, delivery_date, notes, items } = parsed.data;
  const supabase = await createClient();

  const estimated_duration_minutes = await computeEstimatedDuration(items);

  const { error: updateError } = await supabase
    .from("orders")
    .update({
      customer_id,
      delivery_date,
      notes,
      estimated_duration_minutes:
        estimated_duration_minutes > 0 ? estimated_duration_minutes : null,
    })
    .eq("id", id);
  if (updateError) return { error: updateError.message };

  // Reemplaza items: borra todos y re-inserta (simple y correcto para MVP)
  const { error: delError } = await supabase
    .from("order_items")
    .delete()
    .eq("order_id", id);
  if (delError) return { error: delError.message };

  const itemsPayload = items.map((it) => ({
    order_id: id,
    material_id: it.material_id,
    hoja_count: it.hoja_count,
    dimensions: it.dimensions ?? null,
  }));
  const { error: insertError } = await supabase
    .from("order_items")
    .insert(itemsPayload);
  if (insertError) return { error: insertError.message };

  revalidatePath("/pedidos");
  revalidatePath(`/pedidos/${id}`);
  revalidatePath("/pendientes");
  redirect(`/pedidos/${id}`);
}

// ------------------------------------------------------------
// Transition status (forward)
// ------------------------------------------------------------
export async function transitionStatusAction(
  id: string,
  newStatus: OrderStatus
) {
  const supabase = await createClient();
  const { error } = await supabase
    .from("orders")
    .update({ status: newStatus })
    .eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/pedidos");
  revalidatePath(`/pedidos/${id}`);
  revalidatePath("/pendientes");
  revalidatePath("/agenda");
}

// ------------------------------------------------------------
// Cancel order with reason
// ------------------------------------------------------------
const CancelSchema = z.object({
  id: z.string().uuid(),
  reason: z.string().trim().min(3, { error: "Motivo obligatorio (mín 3 caracteres)" }),
});

export type CancelState = { error?: string } | null;

export async function cancelOrderAction(
  _prev: CancelState,
  formData: FormData
): Promise<CancelState> {
  const parsed = CancelSchema.safeParse({
    id: formData.get("id"),
    reason: formData.get("reason"),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Datos inválidos" };
  }
  const { id, reason } = parsed.data;

  const supabase = await createClient();
  const { error } = await supabase
    .from("orders")
    .update({ status: "cancelado", cancellation_reason: reason })
    .eq("id", id);
  if (error) return { error: error.message };

  // Borrar asignación de agenda si existía
  await supabase.from("schedule_assignments").delete().eq("order_id", id);

  revalidatePath("/pedidos");
  revalidatePath(`/pedidos/${id}`);
  revalidatePath("/pendientes");
  revalidatePath("/agenda");
  redirect(`/pedidos/${id}`);
}
