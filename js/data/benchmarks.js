'use strict';
window.NP = window.NP || {};

/* ═══════════════════════════════════════════════════════════════
   BENCHMARKS — DERIVED FLAT VIEW
   Flat array of all activities across all categories, for the
   calculator's legacy index-based lookup. Source of truth lives
   in NP.BUSINESS_CATEGORIES (js/data/categories.js).
   Every row keeps a back-reference to category + activity index
   so the calculator can stay synced with NP.SharedSelection.
═══════════════════════════════════════════════════════════════ */
NP.BENCHMARKS = (function() {
  var out = [];
  if (!NP.BUSINESS_CATEGORIES) return out;
  NP.BUSINESS_CATEGORIES.forEach(function(cat) {
    cat.activities.forEach(function(a, aIdx) {
      out.push({
        // calc-side fields
        type: cat.label,
        sub: a.name,
        workerDensity: a.workerDensity,
        construction: a.construction,
        equipment: a.equipment,
        wageMult: a.wageMult,
        utilityPct: a.utilityPct,
        facilityRange: a.facilityRange,
        landRange: a.landRange,
        minWorkers: a.minWorkers,
        bestFit: a.bestFit,
        note: a.note,
        // permit-side fields
        kbli: a.kbli,
        risk: a.risk,
        authority: a.authority,
        timeline: a.timeline,
        estimateDays: a.estimateDays,
        // cross-refs
        categoryId: cat.id,
        categoryIcon: cat.icon,
        categoryLabel: cat.label,
        activityIdx: aIdx
      });
    });
  });
  return out;
}());
