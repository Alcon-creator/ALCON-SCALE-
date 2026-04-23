"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const ScheduleSchema = z.object({
  order_id: z.string().uuid(),
  start_iso: z.string().min(1),
  end_iso: z.string().min(1),
});

export type ScheduleActionState = { error?: string } | null;

export async function scheduleOrderAction(
  _prev: ScheduleActionState,
  formData: FormData
): Promise<ScheduleActionState> {
  const parsed = ScheduleSchema.safeParse({
    order_id: formData.get("order_id"),
    start_iso: formData.get("start_iso"),
    end_iso: formData.get("end_iso"),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Datos inválidos" };
  }

  const { order_id, start_iso, end_iso } = parsed.data;
  const startDate = new Date(start_iso);
  const endDate = new Date(end_iso);
  if (
    !Number.isFinite(startDate.getTime()) ||
    !Number.isFinite(endDate.getTime()) ||
    startDate >= endDate
  ) {
    return { error: "Rango horario inválido" };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Sesión expirada" };

  // Máquina hardcodeada: usamos la primera activa (MVP = 1 sola)
  const { data: machine } = await supabase
    .from("machines")
    .select("id")
    .eq("active", true)
    .limit(1)
    .single();
  if (!machine) return { error: "No hay máquinas activas configuradas" };

  // ¿Ya tiene asignación? — entonces es reprogramación.
  const { data: existing } = await supabase
    .from("schedule_assignments")
    .select("id")
    .eq("order_id", order_id)
    .maybeSingle();

  // Validar no solapamiento vía RPC server-side
  const { data: isFree, error: rpcError } = await supabase.rpc(
    "check_schedule_overlap",
    {
      p_machine_id: machine.id,
      p_start: start_iso,
      p_end: end_iso,
      p_exclude_assignment_id: existing?.id ?? undefined,
    }
  );
  if (rpcError) return { error: `Error validando slot: ${rpcError.message}` };
  if (isFree === false) {
    return {
      error: "Ese horario ya está ocupado. Elegí otro slot.",
    };
  }

  if (existing) {
    // Reprogramar: actualiza el assignment existente
    const { error } = await supabase
      .from("schedule_assignments")
      .update({
        start_datetime: start_iso,
        end_datetime: end_iso,
        machine_id: machine.id,
      })
      .eq("id", existing.id);
    if (error) return { error: error.message };
  } else {
    // Nueva asignación + pasar a 'programado'
    const { error: insertError } = await supabase
      .from("schedule_assignments")
      .insert({
        order_id,
        machine_id: machine.id,
        start_datetime: start_iso,
        end_datetime: end_iso,
        created_by: user.id,
      });
    if (insertError) return { error: insertError.message };

    const { error: statusError } = await supabase
      .from("orders")
      .update({ status: "programado" })
      .eq("id", order_id);
    if (statusError) return { error: statusError.message };
  }

  revalidatePath("/agenda");
  revalidatePath("/pendientes");
  revalidatePath("/pedidos");
  revalidatePath(`/pedidos/${order_id}`);

  // Redirigir a la agenda del día programado
  const dateParam = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/La_Paz",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(startDate);
  redirect(`/agenda?date=${dateParam}`);
}
