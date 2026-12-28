"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { FilterChips } from "@/components/ui/FilterChips";
import type { PublicReview } from "@/lib/queries";
import { PillSelect } from "./PillSelect";
import { ReviewCard } from "./ReviewCard";

const PAGE = 12;

export function ReviewsBrowser({ reviews }: { reviews: readonly PublicReview[] }) {
  const [filter, setFilter] = useState("all");
  const [region, setRegion] = useState("");
  const [sort, setSort] = useState("newest");
  const [shown, setShown] = useState(PAGE);
  const regions = [...new Set(reviews.map((r) => r.region).filter((r): r is string => Boolean(r)))];
  const found = reviews.filter((r) => (filter === "all" || (filter === "photos" ? r.photo : r.stars === 5)) && (!region || r.region === region));
  if (sort !== "newest") found.sort((a, b) => (sort === "high" ? b.stars - a.stars : a.stars - b.stars));
  return (
    <section aria-label="Reviews" className="mt-14">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <FilterChips
          label="Filter reviews"
          mode="single"
          value={[filter]}
          onChange={(next) => setFilter(next[0] ?? "all")}
          options={[
            { value: "all", label: "All" },
            { value: "photos", label: "With photos" },
            { value: "five", label: "5 stars" },
          ]}
        />
        <div className="flex flex-wrap gap-3">
          <PillSelect label="Region" value={region} onChange={setRegion} options={[{ value: "", label: "All regions" }, ...regions.map((r) => ({ value: r, label: r }))]} />
          <PillSelect
            label="Order"
            value={sort}
            onChange={setSort}
            options={[
              { value: "newest", label: "Newest first" },
              { value: "high", label: "Highest first" },
              { value: "low", label: "Lowest first" },
            ]}
          />
        </div>
      </div>
      {found.length === 0 ? <p className="text-ink-2">No reviews match these filters.</p> : null}
      <div className="gap-6 md:columns-2 lg:columns-3">
        {found.slice(0, shown).map((r) => (
          <div key={r.id} className="mb-6 break-inside-avoid">
            <ReviewCard review={r} />
          </div>
        ))}
      </div>
      {found.length > shown ? (
        <div className="mt-6 text-center">
          <Button variant="outline" onClick={() => setShown(shown + PAGE)}>
            Load more reviews
          </Button>
        </div>
      ) : null}
    </section>
  );
}
