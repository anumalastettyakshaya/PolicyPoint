import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Search, ShieldCheck, ArrowRight, Sparkles } from "lucide-react";

const CATEGORIES = ["All", "Term", "Whole Life", "Endowment", "ULIP"];

export default function ExploreCataloguePage() {
  const [products, setProducts] = useState([]);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    async function load() {
      try {
        const res = await fetch(`${import.meta.env.VITE_API_BASE_URL || ""}/api/products`);
        if (res.ok) {
          const data = await res.json();
          if (mounted) setProducts(Array.isArray(data) ? data : data.products || []);
        }
      } catch {
        // Offline / fallback state handled gracefully
      } finally {
        if (mounted) setLoading(false);
      }
    }
    load();
    return () => { mounted = false; };
  }, []);

  const filtered = products.filter((p) => {
    const matchCat = category === "All" || (p.category || "").toLowerCase() === category.toLowerCase();
    const matchQuery = !query || (p.name || "").toLowerCase().includes(query.toLowerCase());
    return matchCat && matchQuery;
  });

  return (
    <div className="min-h-screen bg-[#FFF8F0] px-4 py-10 sm:px-6">
      <div className="mx-auto max-w-6xl">
        {/* Banner */}
        <div className="mb-8 flex flex-col items-start justify-between gap-4 rounded-3xl bg-abhaya-maroon p-8 text-white shadow-md sm:flex-row sm:items-center">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-bold text-abhaya-peach">
              <ShieldCheck className="h-3.5 w-3.5" /> Official Product Catalogue
            </span>
            <h1 className="mt-3 text-3xl font-extrabold">Explore Life Insurance Plans</h1>
            <p className="mt-1 text-sm text-abhaya-cream/90">
              Browse standardized policies or fill a quick assessment for tailored suggestions.
            </p>
          </div>
          <Link
            to="/assess"
            className="inline-flex shrink-0 items-center gap-2 rounded-full bg-abhaya-orange px-6 py-3 text-sm font-bold text-white shadow transition hover:bg-white hover:text-abhaya-maroon"
          >
            <Sparkles className="h-4 w-4" /> Personalize for Me
          </Link>
        </div>

        {/* Search & Filters */}
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:max-w-sm">
            <Search className="absolute left-3.5 top-3 h-4 w-4 text-abhaya-orange" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search plans by name..."
              className="w-full rounded-full border border-abhaya-peach bg-white py-2.5 pl-10 pr-4 text-sm text-abhaya-ink shadow-sm"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                onClick={() => setCategory(cat)}
                className={`rounded-full px-4 py-1.5 text-xs font-bold transition ${
                  category === cat
                    ? "bg-abhaya-orange text-white shadow"
                    : "border border-abhaya-peach bg-white text-abhaya-maroon hover:bg-abhaya-cream/60"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Grid */}
        {loading ? (
          <div className="rounded-2xl border border-abhaya-peach/60 bg-white p-12 text-center text-sm text-abhaya-ink/60">
            Loading AbhayaBhima catalogue...
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-2xl border border-abhaya-peach/60 bg-white p-12 text-center">
            <p className="text-base font-bold text-abhaya-maroon">No live products connected yet</p>
            <p className="mt-1 text-sm text-abhaya-ink/70">
              Connect your backend API or start your personalized assessment to continue.
            </p>
            <Link to="/assess" className="abhaya-btn-primary mt-5 inline-flex items-center gap-2">
              Start Assessment <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {filtered.map((p) => (
              <div key={p.productId || p.id} className="abhaya-card flex flex-col justify-between p-6">
                <div>
                  <span className="abhaya-badge mb-3">{p.category || "Life Insurance"}</span>
                  <h2 className="text-lg font-extrabold text-abhaya-maroon">{p.name}</h2>
                  <p className="mt-2 text-sm text-abhaya-ink/75">{p.summary || p.description}</p>
                </div>
                <Link
                  to={`/plans/${p.productId || p.id}`}
                  className="mt-5 inline-flex items-center gap-1.5 text-sm font-bold text-abhaya-orange hover:text-abhaya-maroon"
                >
                  View Details <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}