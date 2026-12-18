import React from "react";
import { useTranslation } from "react-i18next";

const formatINR = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);

export default function GapClosurePanel({
  gapClosure,
  budgetFallback,
  progressCover,
  budget,
}) {
  const { t } = useTranslation();
  if (!gapClosure && !budgetFallback) return null;

  const gap = Number(gapClosure?.gap) || 0;
  const cover = Number.isFinite(Number(progressCover))
    ? Number(progressCover)
    : Number(gapClosure?.best_plan_cover) || 0;
  const coveredPct = gap > 0
    ? Math.min(100, Math.round((Math.min(gap, Math.max(0, cover)) / gap) * 100))
    : 100;
  const suggestions = [];

  if (gapClosure?.budget_needed_monthly != null) {
    suggestions.push({
      key: "budget",
      title: t("recommendations.gapClosure.budgetTitle"),
      body: t("recommendations.gapClosure.budgetBody", {
        plan: gapClosure.best_plan_name,
        term: gapClosure.best_plan_term_years,
        amount: formatINR(gapClosure.budget_needed_monthly),
      }),
    });
  }
  if (gapClosure?.longer_term_option) {
    suggestions.push({
      key: "term",
      title: t("recommendations.gapClosure.longerTermTitle"),
      body: t("recommendations.gapClosure.longerTermBody", {
        term: gapClosure.longer_term_option.policy_term_years,
        previous: formatINR(gapClosure.longer_term_option.previous_cover),
        cover: formatINR(gapClosure.longer_term_option.cover),
        premium: formatINR(gapClosure.longer_term_option.monthly_premium),
      }),
    });
  }
  if (gapClosure?.stacking_option) {
    suggestions.push({
      key: "stacking",
      title: t("recommendations.gapClosure.stackingTitle"),
      body: t("recommendations.gapClosure.stackingBody", {
        first: gapClosure.stacking_option.first_plan_name,
        firstCover: formatINR(gapClosure.stacking_option.first_plan_cover),
        second: gapClosure.stacking_option.second_plan_name,
        secondCover: formatINR(gapClosure.stacking_option.second_plan_cover),
        premium: formatINR(gapClosure.stacking_option.monthly_premium),
        remaining: formatINR(gapClosure.stacking_option.gap_remaining),
      }),
    });
  }

  return (
    <section className="mt-8 rounded-3xl border border-abhaya-peach/60 bg-white p-6 shadow-sm sm:p-8">
      <h2 className="text-lg font-extrabold text-abhaya-maroon">
        {t("recommendations.gapClosure.title")}
      </h2>
      <div className="mt-4 flex items-center justify-between gap-3 text-sm font-bold">
        <span className="text-abhaya-maroon">
          {t("recommendations.gapClosure.progress", { pct: coveredPct })}
        </span>
        <span className="text-abhaya-ink/70">
          {formatINR(Math.min(gap, Math.max(0, cover)))} / {formatINR(gap)}
        </span>
      </div>
      <div
        className="mt-2 h-4 overflow-hidden rounded-full bg-abhaya-cream"
        role="progressbar"
        aria-label={t("recommendations.gapClosure.progress", { pct: coveredPct })}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={coveredPct}
      >
        <div
          className="h-full rounded-full bg-abhaya-orange transition-[width] duration-300"
          style={{ width: `${coveredPct}%` }}
        />
      </div>

      {gap === 0 && (
        <p className="mt-3 text-sm text-abhaya-ink/75">
          {t("recommendations.gapClosure.noGap")}
        </p>
      )}

      {suggestions.length > 0 && (
        <div className="mt-5 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {suggestions.map((suggestion) => (
            <article
              key={suggestion.key}
              className="rounded-2xl border border-abhaya-peach/60 bg-[#FFF9F2] p-4"
            >
              <h3 className="text-sm font-extrabold text-abhaya-maroon">
                {suggestion.title}
              </h3>
              <p className="mt-2 text-xs leading-5 text-abhaya-ink/80">
                {suggestion.body}
              </p>
            </article>
          ))}
        </div>
      )}

      {budgetFallback && (
        <article className="mt-5 rounded-2xl border border-abhaya-orange/50 bg-abhaya-cream/60 p-4">
          <h3 className="text-sm font-extrabold text-abhaya-maroon">
            {t("recommendations.gapClosure.fallbackTitle")}
          </h3>
          <p className="mt-1 text-xs leading-5 text-abhaya-ink/80">
            {t("recommendations.gapClosure.fallbackBody", {
              budget: formatINR(budget ?? 0),
              premium: formatINR(budgetFallback.monthly_premium),
            })}
          </p>
          <p className="mt-2 text-sm font-bold text-abhaya-maroon">
            {budgetFallback.product_name}
          </p>
          <p className="text-xs text-abhaya-ink/70">
            {formatINR(budgetFallback.min_sum_assured)}{" "}
            {t("recommendations.gapClosure.minimumCover")}
          </p>
        </article>
      )}
    </section>
  );
}
