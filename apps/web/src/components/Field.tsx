import type { ReactNode } from "react";

export const inputClass =
  "rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900";

export const Field = ({ label, children }: { label: string; children: ReactNode }) => (
  <label className="flex flex-col gap-1 text-sm font-medium text-gray-700">
    <span>{label}</span>
    {children}
  </label>
);
