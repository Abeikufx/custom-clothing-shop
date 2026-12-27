"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useMemo, useState } from "react";
import { loadCatalogProducts, searchCatalog, type CatalogProduct } from "@/lib/catalog";
import { DisplayPrice } from "@/app/components/display-price";

export function LiveSearch({ compact = false }: { compact?: boolean }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [products, setProducts] = useState<CatalogProduct[]>([]);

  useEffect(() => {
    let active = true;
    void loadCatalogProducts({ limit: 80 }).then((rows) => {
      if (active) setProducts(rows);
    });
    return () => {
      active = false;
    };
  }, []);

  const suggestions = useMemo(
    () => searchCatalog(products, query).slice(0, 6),
    [products, query]
  );

  function submit(event: FormEvent) {
    event.preventDefault();
    const trimmed = query.trim();
    setOpen(false);
    router.push(trimmed ? `/collection?q=${encodeURIComponent(trimmed)}` : "/collection");
  }

  return (
    <form onSubmit={submit} className={`relative ${compact ? "w-full" : "ml-auto hidden w-40 shrink-0 md:flex lg:w-44"}`}>
      <div className="flex w-full items-center rounded-full border border-[#0d6e8a]/20 bg-white py-0.5 pl-4 pr-1 focus-within:border-[#0d6e8a]">
        <input
          type="search"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => window.setTimeout(() => setOpen(false), 150)}
          placeholder="Search pieces…"
          aria-label="Search products"
          className="w-full min-w-0 bg-transparent py-1.5 text-sm outline-none placeholder:text-[#4d6a78]"
        />
        <button
          type="submit"
          aria-label="Submit search"
          className="flex h-8 w-9 shrink-0 items-center justify-center rounded-full text-[#062033] hover:bg-[#d7eef4]"
        >
          ⌕
        </button>
      </div>
      {open && query.trim() && (
        <div className="absolute left-0 right-0 top-full z-50 mt-2 overflow-hidden rounded-2xl border border-[#0d6e8a]/15 bg-white shadow-lg">
          {suggestions.length === 0 ? (
            <p className="px-4 py-3 text-sm text-[#4d6a78]">No matching pieces.</p>
          ) : (
            <ul>
              {suggestions.map((product) => (
                <li key={product.id}>
                  <Link
                    href={`/products/${product.id}`}
                    className="flex items-center gap-3 px-3 py-2 hover:bg-[#eef6f9]"
                  >
                    <img
                      src={product.image_url || "/logo.jpeg"}
                      alt=""
                      className="h-10 w-10 rounded-lg object-cover"
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm">{product.name}</span>
                      <span className="text-xs text-[#4d6a78]">
                        {product.category} · <DisplayPrice amount={Number(product.price)} />
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </form>
  );
}
