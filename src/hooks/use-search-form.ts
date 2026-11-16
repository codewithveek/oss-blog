"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

/** Query state for a search field that submits to the search page. */
export function useSearchForm() {
  const router = useRouter();
  const [query, setQuery] = useState("");

  function submit() {
    const value = query.trim();
    if (value) router.push(`/search?q=${encodeURIComponent(value)}`);
  }

  return { query, setQuery, submit };
}
