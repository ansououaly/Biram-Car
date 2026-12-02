"use client";

import { useState } from "react";

import { controlClass, fieldClass, labelClass } from "@/components/admin/controls";
import {
  ACCESS_LABELS,
  FUNCTION_ACCESS,
  FUNCTION_LABELS,
  LEVEL_LABELS,
  STAFF_FUNCTIONS,
  type StaffFunction,
} from "@/lib/auth/access";
import { ACCESS_LEVELS, ACCESS_MODULES, type AccessLevel, type AccessModule, type StaffAccess } from "@/types/domain";

export function StaffAccessFields({
  fonction,
  access,
}: {
  fonction: StaffFunction;
  access: StaffAccess;
}) {
  const [duty, setDuty] = useState(fonction);
  const [rights, setRights] = useState<StaffAccess>(access);

  function chooseDuty(next: StaffFunction) {
    setDuty(next);
    setRights(FUNCTION_ACCESS[next].access);
  }

  function chooseLevel(module: AccessModule, level: AccessLevel) {
    setRights((current) => ({ ...current, [module]: level }));
  }

  return (
    <div className="grid gap-4">
      <label className={`${fieldClass} max-w-sm`}>
        <span className={labelClass}>Fonction</span>
        <select name="fonction" value={duty} className={controlClass} onChange={(event) => chooseDuty(event.target.value as StaffFunction)}>
          {STAFF_FUNCTIONS.map((item) => (
            <option key={item} value={item}>
              {FUNCTION_LABELS[item]}
            </option>
          ))}
        </select>
      </label>
      {duty === "responsable" ? (
        <p className="text-sm text-muted-foreground">Le responsable a déjà tous les accès.</p>
      ) : (
        <fieldset className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <legend className="mb-1 text-sm font-medium text-foreground">
            Accès de départ, puis une partie de plus si besoin
          </legend>
          {ACCESS_MODULES.map((module) => (
            <label key={module} className={fieldClass}>
              <span className={labelClass}>{ACCESS_LABELS[module]}</span>
              <select
                name={module}
                value={rights[module]}
                className={controlClass}
                onChange={(event) => chooseLevel(module, event.target.value as AccessLevel)}
              >
                {ACCESS_LEVELS.map((level) => (
                  <option key={level} value={level}>
                    {LEVEL_LABELS[level]}
                  </option>
                ))}
              </select>
            </label>
          ))}
        </fieldset>
      )}
    </div>
  );
}
