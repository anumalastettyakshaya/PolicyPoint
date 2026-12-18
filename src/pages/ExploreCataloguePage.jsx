import PlanName from "../components/PlanName";
import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { supabase } from "../lib/supabaseClient";
import { Search, ShieldCheck, ArrowRight, Sparkles, Info, Calendar, IndianRupee, Users } from "lucide-react";

const CATEGORIES = ["All", "Term", "Whole Life", "Endowment", "ULIP"];

const CAT_LABELS = {
  en: { All: "All", Term: "Term", "Whole Life": "Whole Life", Endowment: "Endowment", ULIP: "ULIP" },
  hi: { All: "सभी", Term: "टर्म", "Whole Life": "होल लाइफ", Endowment: "एंडोमेंट", ULIP: "यूलिप" },
  te: { All: "అన్నీ", Term: "టర్మ్", "Whole Life": "హోల్ లైఫ్", Endowment: "ఎండోమెంట్", ULIP: "యులిప్" },
};
function getCatLabel(cat) {
  const match = document.cookie.match(/googtrans=\/en\/(hi|te)/);
  const lang = match ? match[1] : "en";
  return (CAT_LABELS[lang] && CAT_LABELS[lang][cat]) || cat;
}

const formatINR = (val) => {
  if (!val && val !== 0) return "Check plan details";
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(val));
};

export default function ExploreCataloguePage() {
  const [products, setProducts] = useState([]);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    let mounted = true;
    async function loadProducts() {
      setLoading(true);
      setErrorMsg("");
      const { data, error } = await supabase.from("products").select("*");

      if (!mounted) return;
      if (error) {
        setErrorMsg(error.message || "Could not load plans from Supabase.");
      } else {
        setProducts(data || []);
      }
      setLoading(false);
    }
    loadProducts();
    return () => {
      mounted = false;
    };
  }, []);

  const filtered = products.filter((p) => {
    const name = (p.product_name || p.name || "").toLowerCase();
    const cat = (p.product_type || p.category || p.type || "").toLowerCase();
    const matchCat = category === "All" || cat.includes(category.toLowerCase());
    const matchQuery = !query || name.includes(query.toLowerCase());
    return matchCat && matchQuery;
  });

  return (
    <div className="min-h-screen bg-[#FFF8F0] px-4 py-10 sm:px-6">
      <div className="mx-auto max-w-6xl">
        {/* Header Banner */}
        <div className="mb-8 flex flex-col items-start justify-between gap-4 rounded-3xl bg-abhaya-maroon p-5 text-white shadow-md sm:flex-row sm:items-center sm:p-8">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-bold text-abhaya-peach">
            </span>
            <h1 className="mt-3 text-2xl font-extrabold sm:text-3xl">Explore Available Life Insurance Plans</h1>
          </div>
          <Link
            to="/assess"
            className="inline-flex shrink-0 items-center gap-2 rounded-full bg-abhaya-orange px-6 py-3 text-sm font-bold text-white shadow transition hover:bg-white hover:text-abhaya-maroon"
          >
            <Sparkles className="h-4 w-4" /> Get a Plan
          </Link>
        </div>

        {/* Search & Filter */}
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
                key=<span translate="no" className="notranslate">{getCatLabel(cat)}</span>
                onClick={() => setCategory(cat)}
                className={`rounded-full px-4 py-1.5 text-xs font-bold transition ${
                  category === cat
                    ? "bg-abhaya-orange text-white shadow"
                    : "border border-abhaya-peach bg-white text-abhaya-maroon hover:bg-abhaya-cream/60"
                }`}
              >
                <span translate="no" className="notranslate">{getCatLabel(cat)}</span>
              </button>
            ))}
          </div>
        </div>

        {/* States */}
        {loading ? (
          <div className="rounded-2xl border border-abhaya-peach/60 bg-white p-12 text-center text-sm font-semibold text-abhaya-ink/70">
            Loading official plans...
          </div>
        ) : errorMsg ? (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-8 text-center text-sm text-red-700">
            <p className="font-bold">Database Read Error</p>
            <p className="mt-1">{errorMsg}</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-2xl border border-abhaya-peach/60 bg-white p-12 text-center">
            <p className="text-base font-bold text-abhaya-maroon">No matching plans found</p>
            <p className="mt-1 text-sm text-abhaya-ink/70">
              Try clearing your filter, or check that RLS allows SELECT on the products table.
            </p>
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {filtered.map((p) => {
              const id = p.product_id || p.id;
              const name = p.product_name || p.name || "Unnamed Plan";
              const type = p.product_type || p.category || p.type || "Life Insurance";
              const summary =
                p.summary ||
                p.description ||
                p.key_features ||
                "A standardized life insurance plan designed to protect your family's financial future.";
              const minAge = p.min_entry_age ?? p.min_age;
              const maxAge = p.max_entry_age ?? p.max_age;
              const minTenure = p.min_policy_term ?? p.min_tenure;
              const maxTenure = p.max_policy_term ?? p.max_tenure;
              const minSA = p.min_sum_assured ?? p.min_cover;
              const maxSA = p.max_sum_assured ?? p.max_cover;

              return (
                <div key={id} className="abhaya-card flex flex-col justify-between p-6">
                  <div>
                    <div className="mb-3 flex items-center justify-between gap-2">
                      <span className="abhaya-badge">{type}</span>
                      <span className="text-[11px] font-bold text-abhaya-ink/50">ID: {id}</span>
                    </div>

                    <h2 className="text-lg font-extrabold text-abhaya-maroon"><PlanName name={name} /></h2>
                    <p className="mt-2 text-sm leading-6 text-abhaya-ink/75">{summary}</p>

                    {/* Beginner-friendly Quick Facts */}
                    <div className="mt-4 space-y-2 rounded-xl border border-abhaya-peach/50 bg-[#FFF9F2] p-3.5 text-xs text-abhaya-ink/80">
                      {(minAge || maxAge) && (
                        <p className="flex items-center gap-2">
                          <Users className="h-3.5 w-3.5 shrink-0 text-abhaya-orange" />
                          <span>
                            <strong>Entry Age:</strong> {minAge ?? "â€”"} to {maxAge ?? "â€”"} yrs
                          </span>
                        </p>
                      )}
                      {(minTenure || maxTenure) && (
                        <p className="flex items-center gap-2">
                          <Calendar className="h-3.5 w-3.5 shrink-0 text-abhaya-orange" />
                          <span>
                            <strong>Policy Term:</strong> {minTenure ?? "â€”"} to {maxTenure ?? "â€”"} yrs
                          </span>
                        </p>
                      )}
                      {(minSA || maxSA) && (
                        <p className="flex items-center gap-2">
                          <IndianRupee className="h-3.5 w-3.5 shrink-0 text-abhaya-orange" />
                          <span>
                            <strong>Cover Range:</strong> {formatINR(minSA)} â€“ {formatINR(maxSA)}
                          </span>
                        </p>
                      )}
                      {p.death_benefit_summary && (
                        <p className="flex items-start gap-2 pt-1">
                          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-abhaya-maroon" />
                          <span>
                            <strong>In simple words:</strong> {p.death_benefit_summary}
                          </span>
                        </p>
                      )}
                    </div>
                  </div>

                  <Link
                    to={`/plans/${id}`}
                    state={{ from: "explore" }}
                    className="abhaya-btn-primary mt-5 inline-flex w-full items-center justify-center gap-2"
                  >
                    See Details <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

