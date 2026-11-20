"use server";

import { redirect } from "next/navigation";

import { requireStaff } from "@/lib/admin/guard";
import { revalidateAdmin } from "@/lib/admin/revalidate";
import { RENTAL_STATUSES, type RentalStatus } from "@/types/domain";

const NEXT_STATUS: Record<RentalStatus, RentalStatus[]> = {
  pending: ["confirmed", "cancelled"],
  confirmed: ["in_progress", "cancelled"],
  in_progress: ["completed", "cancelled"],
  completed: [],
  cancelled: [],
};

export async function setRentalStatus(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const status = String(formData.get("status") ?? "");
  const access = await requireStaff();

  const destination = safeReturn(String(formData.get("returnTo") ?? ""), id);

  if (!access.ok || !isUuid(id) || !isRentalStatus(status)) {
    redirect(withNotice(destination, "forbidden"));
  }

  const { data: current, error: readError } = await access.supabase
    .from("rental_requests")
    .select("id, vehicle_id, start_date, end_date, status")
    .eq("id", id)
    .maybeSingle();

  if (readError || !current || !NEXT_STATUS[current.status].includes(status)) {
    redirect(withNotice(destination, "failed"));
  }

  if (status === "confirmed" || status === "in_progress") {
    const { data: conflicts, error: conflictError } = await access.supabase
      .from("rental_requests")
      .select("id")
      .eq("vehicle_id", current.vehicle_id)
      .in("status", ["confirmed", "in_progress"])
      .neq("id", current.id)
      .lte("start_date", current.end_date)
      .gte("end_date", current.start_date);

    if (conflictError) {
      redirect(withNotice(destination, "failed"));
    }

    if (conflicts && conflicts.length > 0) {
      redirect(withNotice(destination, "conflict"));
    }
  }

  const { error } = await access.supabase.from("rental_requests").update({ status }).eq("id", current.id);

  if (error) {
    redirect(withNotice(destination, error.code === "23P01" ? "conflict" : "failed"));
  }

  revalidateAdmin("/admin/locations");
  revalidateAdmin("/admin/reservations");
  revalidateAdmin(`/admin/reservations/${current.id}`);
  redirect(withNotice(destination, "saved"));
}

function safeReturn(value: string, id: string) {
  const [path, search = ""] = value.split("?");
  const allowed = path === "/admin/locations" || path === "/admin/reservations" || path === `/admin/reservations/${id}`;

  if (!allowed) {
    return "/admin/locations";
  }

  const incoming = new URLSearchParams(search);
  const kept = new URLSearchParams();
  const view = incoming.get("view");

  if (view === "table" || view === "calendar") {
    kept.set("view", view);
  }

  const month = incoming.get("month");

  if (month && /^\d{4}-(0[1-9]|1[0-2])$/.test(month)) {
    kept.set("month", month);
  }

  const status = incoming.get("status");

  if (status && isRentalStatus(status)) {
    kept.set("status", status);
  }

  for (const key of ["from", "to"] as const) {
    const date = incoming.get(key);

    if (date && /^\d{4}-\d{2}-\d{2}$/.test(date)) {
      kept.set(key, date);
    }
  }

  const query = incoming.get("q")?.trim() ?? "";

  if (query && query.length <= 60 && !/[\r\n]/.test(query)) {
    kept.set("q", query);
  }

  const next = kept.toString();

  return next ? `${path}?${next}` : path;
}

function withNotice(destination: string, notice: string) {
  const [path, search = ""] = destination.split("?");
  const params = new URLSearchParams(search);
  params.set("notice", notice);
  const query = params.toString();

  return query ? `${path}?${query}` : path;
}

function isRentalStatus(value: string): value is RentalStatus {
  return RENTAL_STATUSES.some((status) => status === value);
}

function isUuid(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}
