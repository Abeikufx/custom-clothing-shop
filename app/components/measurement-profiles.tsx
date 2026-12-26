"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { isMissingRelationError } from "@/lib/schema-fallback";

export type MeasurementProfile = {
  id: string;
  name: string;
  unit: "cm" | "in";
  measurements: Record<string, string>;
};

const LOCAL_KEY = "mars-measurement-profiles";

function readLocal(): MeasurementProfile[] {
  try {
    const stored = JSON.parse(window.localStorage.getItem(LOCAL_KEY) || "[]");
    return Array.isArray(stored) ? stored : [];
  } catch {
    return [];
  }
}

function writeLocal(profiles: MeasurementProfile[]) {
  window.localStorage.setItem(LOCAL_KEY, JSON.stringify(profiles.slice(0, 8)));
}

export function MeasurementProfiles({
  unit,
  measurements,
  onLoad,
}: {
  unit: "cm" | "in";
  measurements: Record<string, string>;
  onLoad: (profile: MeasurementProfile) => void;
}) {
  const [profiles, setProfiles] = useState<MeasurementProfile[]>([]);
  const [name, setName] = useState("My Standard Fit");
  const [message, setMessage] = useState("");

  async function load() {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      setProfiles(readLocal());
      return;
    }
    const { data, error } = await supabase
      .from("measurement_profiles")
      .select("id, name, unit, measurements")
      .eq("user_id", user.id)
      .order("updated_at", { ascending: false });
    if (error) {
      setProfiles(readLocal());
      if (!isMissingRelationError(error)) setMessage("Could not load saved fits.");
      return;
    }
    setProfiles((data ?? []) as MeasurementProfile[]);
  }

  useEffect(() => {
    let cancelled = false;
    async function loadProfiles() {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (cancelled) return;
      if (!user) {
        setProfiles(readLocal());
        return;
      }
      const { data, error } = await supabase
        .from("measurement_profiles")
        .select("id, name, unit, measurements")
        .eq("user_id", user.id)
        .order("updated_at", { ascending: false });
      if (cancelled) return;
      if (error) {
        setProfiles(readLocal());
        if (!isMissingRelationError(error)) setMessage("Could not load saved fits.");
        return;
      }
      setProfiles((data ?? []) as MeasurementProfile[]);
    }
    void loadProfiles();
    return () => {
      cancelled = true;
    };
  }, []);

  async function saveProfile() {
    const trimmed = name.trim();
    if (!trimmed) {
      setMessage("Name this fit first.");
      return;
    }
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      const next = [{ id: `local-${Date.now()}`, name: trimmed, unit, measurements }, ...readLocal()];
      writeLocal(next);
      setProfiles(next);
      setMessage("Saved on this device. Sign in to keep fits in your account.");
      return;
    }
    const { error } = await supabase.from("measurement_profiles").upsert(
      {
        user_id: user.id,
        name: trimmed,
        unit,
        measurements,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "user_id,name" }
    );
    if (error) {
      const next = [{ id: `local-${Date.now()}`, name: trimmed, unit, measurements }, ...readLocal()];
      writeLocal(next);
      setProfiles(next);
      setMessage(
        isMissingRelationError(error)
          ? "Saved locally until measurement profiles are migrated."
          : "Could not save that profile."
      );
      return;
    }
    setMessage("Measurement profile saved.");
    await load();
  }

  return (
    <div className="rounded-2xl bg-white p-4 text-sm">
      <p className="font-medium">Saved measurement profiles</p>
      <div className="mt-2 flex flex-wrap gap-2">
        <input value={name} onChange={(event) => setName(event.target.value)} className="rounded-xl border px-3 py-2" />
        <button type="button" onClick={() => void saveProfile()} className="rounded-full bg-[#0d5ea8] px-4 py-2 text-white">
          Save fit
        </button>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {profiles.map((profile) => (
          <button
            key={profile.id}
            type="button"
            onClick={() => onLoad(profile)}
            className="rounded-full bg-[#e8f4fc] px-3 py-1.5 text-xs"
          >
            {profile.name}
          </button>
        ))}
      </div>
      {message && <p className="mt-2 text-xs">{message}</p>}
    </div>
  );
}
