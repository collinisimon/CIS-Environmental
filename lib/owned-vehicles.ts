import { supabase } from "@/lib/supabase";

export type Vehicle = {
  vehicle_id: number;
  make: string;
  model: string;
  year: number;
  vin: string;
  purchase_date: string | null;
  nickname: string | null;
};

export function getVehicleTitle(vehicle: Pick<Vehicle, "nickname" | "make" | "model" | "year">) {
  return vehicle.nickname?.trim() || `${vehicle.make} ${vehicle.model} ${vehicle.year}`;
}

export async function getOwnedVehicles() {
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return null;

  const { data: profile, error: profileError } = await supabase
    .from("users")
    .select("user_id")
    .eq("auth_user_id", user.id)
    .single();

  if (profileError || !profile) {
    throw new Error("Could not find your user profile.");
  }

  const { data, error } = await supabase
    .from("vehicles")
    .select("vehicle_id, make, model, year, vin, purchase_date, nickname")
    .eq("user_id", profile.user_id)
    .order("vehicle_id", { ascending: false });

  if (error) throw new Error(error.message);
  return (data ?? []) as Vehicle[];
}
