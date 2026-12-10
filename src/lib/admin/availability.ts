import type { createSupabaseServerClient } from "@/lib/supabase/server";
import type { VehicleAvailability } from "@/types/domain";

type StaffClient = Awaited<ReturnType<typeof createSupabaseServerClient>>;

export async function updateVehicleAvailability(
  supabase: StaffClient,
  vehicleId: string,
  availability: VehicleAvailability,
) {
  const direct = await supabase.from("vehicles").update({ availability }).eq("id", vehicleId).select("id");

  if (!direct.error && (direct.data?.length ?? 0) > 0) {
    return "updated" as const;
  }

  const delegated = await supabase.rpc("set_vehicle_availability", {
    target: vehicleId,
    next_status: availability,
  });

  return delegated.error ? ("failed" as const) : ("updated" as const);
}
