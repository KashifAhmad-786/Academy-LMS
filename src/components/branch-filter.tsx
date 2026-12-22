"use client";

import { useRouter, usePathname, useSearchParams } from "next/navigation";
import type { BranchRow } from "@/types/database";

interface BranchFilterProps {
  branches: Pick<BranchRow, "id" | "name" | "code">[];
  selectedBranchId?: string;
}

export function BranchFilter({ branches, selectedBranchId }: BranchFilterProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const onChange = (value: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (value) {
      params.set("branch", value);
    } else {
      params.delete("branch");
    }
    const qs = params.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname);
  };

  return (
    <div className="flex items-center gap-2">
      <label
        htmlFor="branch-filter"
        className="text-xs font-medium uppercase tracking-wide text-stone-500"
      >
        Branch
      </label>
      <select
        id="branch-filter"
        value={selectedBranchId ?? ""}
        onChange={(e) => onChange(e.target.value)}
        className="rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-sm text-stone-800 shadow-sm focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
      >
        <option value="">All branches</option>
        {branches.map((branch) => (
          <option key={branch.id} value={branch.id}>
            {branch.name} ({branch.code})
          </option>
        ))}
      </select>
    </div>
  );
}
