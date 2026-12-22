"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useTransition } from "react";
import { X } from "lucide-react";
import type { Facets } from "@/lib/catalog";

interface Props {
  facets: Facets;
  total: number;
  categoryLabels: Record<string, string>;
}

export function CollectionFilters({ facets, total, categoryLabels }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, startTransition] = useTransition();

  const department = params.get("department") ?? "";
  const category = params.get("category") ?? "";
  const size = params.get("size") ?? "";
  const sort = params.get("sort") ?? "newest";
  const hasFilters = Boolean(department || category || size || (sort && sort !== "newest"));

  function update(key: string, value: string) {
    const next = new URLSearchParams(params.toString());
    if (value) next.set(key, value);
    else next.delete(key);
    const query = next.toString();
    startTransition(() => {
      router.push(query ? `${pathname}?${query}` : pathname, { scroll: false });
    });
  }

  return (
    <div className="filter-bar" role="search" aria-label="Filter the archive">
      <div className="container filter-bar__inner">
        <div className="chip-group" role="group" aria-label="Department">
          <button type="button" className="chip" aria-pressed={department === ""} onClick={() => update("department", "")}>
            All
          </button>
          {facets.departments.map((dept) => (
            <button
              key={dept.id}
              type="button"
              className="chip"
              aria-pressed={department === dept.id}
              onClick={() => update("department", department === dept.id ? "" : dept.id)}
            >
              {dept.label}
              <span className="chip__count">{dept.count}</span>
            </button>
          ))}
        </div>

        <span className="filter-divider" aria-hidden="true" />

        <label className="sr-only" htmlFor="filter-category">
          Category
        </label>
        <select id="filter-category" className="select select--compact" value={category} onChange={(event) => update("category", event.target.value)}>
          <option value="">All categories</option>
          {facets.categories.map((cat) => (
            <option key={cat.id} value={cat.id}>
              {categoryLabels[cat.id] ?? cat.id} ({cat.count})
            </option>
          ))}
        </select>

        <label className="sr-only" htmlFor="filter-size">
          Size
        </label>
        <select id="filter-size" className="select select--compact" value={size} onChange={(event) => update("size", event.target.value)}>
          <option value="">Any size</option>
          {facets.sizes.map((option) => (
            <option key={option} value={option}>
              Size {option}
            </option>
          ))}
        </select>

        <label className="sr-only" htmlFor="filter-sort">
          Sort
        </label>
        <select id="filter-sort" className="select select--compact" value={sort} onChange={(event) => update("sort", event.target.value === "newest" ? "" : event.target.value)}>
          <option value="newest">Newest first</option>
          <option value="price-asc">Price: low to high</option>
          <option value="price-desc">Price: high to low</option>
          <option value="brand">Brand A to Z</option>
        </select>

        <div className="filter-meta">
          <span aria-live="polite">
            {pending ? "Updating…" : `${total} ${total === 1 ? "piece" : "pieces"}`}
          </span>
          {hasFilters ? (
            <button
              type="button"
              className="text-link"
              style={{ fontSize: 14, borderBottom: 0, padding: 0 }}
              onClick={() => startTransition(() => router.push(pathname, { scroll: false }))}
            >
              <X size={14} strokeWidth={1.5} aria-hidden="true" />
              Clear filters
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
