"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, KeyboardEvent, useEffect, useMemo, useState } from "react";
import { loadCatalogProducts, searchCatalog, type CatalogProduct } from "@/lib/catalog";
import { DisplayPrice } from "@/app/components/display-price";
import { loadArtists, type Artist } from "@/lib/wave2-data";

const RECENT_KEY = "mars-recent-searches";

type Suggestion =
  | { kind: "product"; product: CatalogProduct }
  | { kind: "artist"; artist: Artist }
  | { kind: "recent"; query: string };

function readRecent(): string[] {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(RECENT_KEY) || "[]");
    return Array.isArray(parsed) ? parsed.filter((item) => typeof item === "string").slice(0, 6) : [];
  } catch {
    return [];
  }
}

function saveRecent(query: string) {
  const next = [query, ...readRecent().filter((item) => item.toLowerCase() !== query.toLowerCase())].slice(0, 6);
  window.localStorage.setItem(RECENT_KEY, JSON.stringify(next));
}

export function LiveSearch({ compact = false }: { compact?: boolean }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [products, setProducts] = useState<CatalogProduct[]>([]);
  const [artists, setArtists] = useState<Artist[]>([]);
  const [recent, setRecent] = useState<string[]>([]);
  const [active, setActive] = useState(0);

  useEffect(() => {
    let alive = true;
    void loadCatalogProducts({ limit: 80 }).then((rows) => {
      if (alive) setProducts(rows);
    });
    void loadArtists().then((rows) => {
      if (alive) setArtists(rows);
    });
    return () => {
      alive = false;
    };
  }, []);

  const productHits = useMemo(() => searchCatalog(products, query).slice(0, 6), [products, query]);
  const artistHits = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return artists.filter((artist) => `${artist.name} ${artist.slug} ${artist.bio}`.toLowerCase().includes(q)).slice(0, 3);
  }, [artists, query]);

  const suggestions: Suggestion[] = useMemo(() => {
    if (!query.trim()) {
      return recent.map((item) => ({ kind: "recent" as const, query: item }));
    }
    return [
      ...artistHits.map((artist) => ({ kind: "artist" as const, artist })),
      ...productHits.map((product) => ({ kind: "product" as const, product })),
    ];
  }, [artistHits, productHits, query, recent]);

  function go(href: string, remember?: string) {
    if (remember) {
      saveRecent(remember);
      setRecent(readRecent());
    }
    setOpen(false);
    router.push(href);
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    const trimmed = query.trim();
    if (trimmed) saveRecent(trimmed);
    setOpen(false);
    router.push(trimmed ? `/collection?q=${encodeURIComponent(trimmed)}` : "/collection");
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (!open) return;
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActive((value) => Math.min(suggestions.length - 1, value + 1));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive((value) => Math.max(0, value - 1));
    } else if (event.key === "Escape") {
      setOpen(false);
    } else if (event.key === "Enter" && suggestions[active]) {
      event.preventDefault();
      const item = suggestions[active];
      if (item.kind === "product") go(`/products/${item.product.id}`, query.trim());
      else if (item.kind === "artist") go(`/artists/${item.artist.slug}`, query.trim());
      else {
        setQuery(item.query);
        go(`/collection?q=${encodeURIComponent(item.query)}`, item.query);
      }
    }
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
            setActive(0);
          }}
          onFocus={() => {
            setRecent(readRecent());
            setOpen(true);
          }}
          onBlur={() => window.setTimeout(() => setOpen(false), 150)}
          onKeyDown={onKeyDown}
          placeholder="Search pieces…"
          aria-label="Search products"
          aria-autocomplete="list"
          className="w-full min-w-0 bg-transparent py-1.5 text-sm text-[#062033] outline-none placeholder:text-[#4d6a78]"
        />
        <button
          type="submit"
          aria-label="Submit search"
          className="flex h-8 w-9 shrink-0 items-center justify-center rounded-full text-[#062033] hover:bg-[#d7eef4]"
        >
          ⌕
        </button>
      </div>
      {open && (query.trim() || recent.length > 0) && (
        <div className="absolute left-0 right-0 top-full z-50 mt-2 min-w-[18rem] overflow-hidden rounded-2xl border border-[#0d6e8a]/15 bg-white text-[#06243d] shadow-lg">
          {!query.trim() && recent.length > 0 && (
            <p className="px-3 pt-3 text-[10px] uppercase tracking-[0.16em] text-[#4d6a78]">Recent searches</p>
          )}
          {query.trim() && suggestions.length === 0 ? (
            <p className="px-4 py-3 text-sm text-[#4d6a78]">No matching pieces.</p>
          ) : (
            <ul role="listbox">
              {suggestions.map((item, index) => {
                const selected = index === active;
                if (item.kind === "recent") {
                  return (
                    <li key={`recent-${item.query}`}>
                      <button
                        type="button"
                        className={`flex w-full items-center px-3 py-2 text-left text-sm ${selected ? "bg-[#eef6f9]" : "hover:bg-[#eef6f9]"}`}
                        onMouseDown={(event) => event.preventDefault()}
                        onClick={() => {
                          setQuery(item.query);
                          go(`/collection?q=${encodeURIComponent(item.query)}`, item.query);
                        }}
                      >
                        {item.query}
                      </button>
                    </li>
                  );
                }
                if (item.kind === "artist") {
                  return (
                    <li key={`artist-${item.artist.id}`}>
                      <Link
                        href={`/artists/${item.artist.slug}`}
                        className={`flex items-center gap-3 px-3 py-2 ${selected ? "bg-[#eef6f9]" : "hover:bg-[#eef6f9]"}`}
                        onMouseDown={(event) => event.preventDefault()}
                        onClick={() => saveRecent(query.trim())}
                      >
                        {item.artist.image_url ? (
                          <img src={item.artist.image_url} alt="" className="h-10 w-10 rounded-lg object-cover" />
                        ) : (
                          <span className="h-10 w-10 rounded-lg bg-[#d7eef4]" />
                        )}
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm">{item.artist.name}</span>
                          <span className="mt-0.5 inline-flex rounded-full bg-[#e8f4fc] px-2 py-0.5 text-[10px] uppercase tracking-wide text-[#0d5ea8]">
                            Artist
                          </span>
                        </span>
                      </Link>
                    </li>
                  );
                }
                return (
                  <li key={item.product.id}>
                    <Link
                      href={`/products/${item.product.id}`}
                      className={`flex items-center gap-3 px-3 py-2 ${selected ? "bg-[#eef6f9]" : "hover:bg-[#eef6f9]"}`}
                      onMouseDown={(event) => event.preventDefault()}
                      onClick={() => saveRecent(query.trim())}
                    >
                      {item.product.image_url ? (
                        <img src={item.product.image_url} alt="" className="h-10 w-10 rounded-lg object-cover" />
                      ) : (
                        <span className="h-10 w-10 rounded-lg bg-[#d7eef4]" />
                      )}
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm">{item.product.name}</span>
                        <span className="mt-0.5 flex flex-wrap items-center gap-1 text-xs text-[#4d6a78]">
                          {item.product.category ? (
                            <span className="rounded-full bg-[#e8f4fc] px-2 py-0.5 text-[10px] uppercase tracking-wide text-[#0d5ea8]">
                              {item.product.category}
                            </span>
                          ) : null}
                          <DisplayPrice amount={Number(item.product.price)} />
                        </span>
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </form>
  );
}
