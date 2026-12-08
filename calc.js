/*
 * Australian salary vs freelancer calculator — pure calculation logic.
 * Works in the browser (window.AUCalc) and in Node (module.exports) for tests.
 *
 * Sources (checked Dec 2026):
 *  - Resident tax rates: https://www.ato.gov.au/tax-rates-and-codes/tax-rates-australian-residents
 *  - 2027–28 14% rate (legislated): https://www.ato.gov.au/about-ato/new-legislation/in-detail/individuals/personal-income-tax-new-tax-cuts-for-every-australian-taxpayer
 *  - Medicare levy low-income thresholds: https://www.ato.gov.au/individuals-and-families/medicare-and-private-health-insurance/medicare-levy/medicare-levy-reduction/medicare-levy-reduction-for-low-income-earners
 *  - Super guarantee 12% from 1 July 2025; concessional cap $30,000.
 *  - GST registration threshold $75,000 turnover.
 */
(function (root) {
  'use strict';

  // Brackets: [lower bound (exclusive), marginal rate]. Base amounts are derived.
  const TAX_YEARS = {
    '2024-25': {
      label: '2024–25',
      brackets: [[18200, 0.16], [45000, 0.30], [135000, 0.37], [190000, 0.45]],
      medicare: { lower: 27222, upper: 34027 },
      superRate: 0.115,
    },
    '2025-26': {
      label: '2025–26',
      brackets: [[18200, 0.16], [45000, 0.30], [135000, 0.37], [190000, 0.45]],
      medicare: { lower: 28011, upper: 35013 },
      superRate: 0.12,
    },
    '2026-27': {
      label: '2026–27 (current)',
      brackets: [[18200, 0.15], [45000, 0.30], [135000, 0.37], [190000, 0.45]],
      // 2026–27 thresholds not yet published by the ATO; 2025–26 figures used.
      medicare: { lower: 28011, upper: 35013, estimated: true },
      superRate: 0.12,
    },
    '2027-28': {
      label: '2027–28 (legislated)',
      brackets: [[18200, 0.14], [45000, 0.30], [135000, 0.37], [190000, 0.45]],
      medicare: { lower: 28011, upper: 35013, estimated: true },
      superRate: 0.12,
    },
  };

  const DEFAULT_YEAR = '2026-27';
  const MEDICARE_RATE = 0.02;
  const GST_THRESHOLD = 75000;
  const GST_RATE = 0.10;
  const CONCESSIONAL_CAP = 30000;
  const SUPER_CONTRIB_TAX = 0.15;

  function incomeTax(taxable, year) {
    const b = TAX_YEARS[year].brackets;
    let tax = 0;
    for (let i = 0; i < b.length; i++) {
      const lo = b[i][0];
      const hi = i + 1 < b.length ? b[i + 1][0] : Infinity;
      if (taxable > lo) tax += (Math.min(taxable, hi) - lo) * b[i][1];
    }
    return tax;
  }

  function marginalRate(taxable, year) {
    let rate = 0;
    for (const [lo, r] of TAX_YEARS[year].brackets) if (taxable > lo) rate = r;
    return rate;
  }

  // Low Income Tax Offset (unchanged since 2020–21).
  function lito(taxable) {
    if (taxable <= 37500) return 700;
    if (taxable <= 45000) return 700 - (taxable - 37500) * 0.05;
    if (taxable <= 66667) return Math.max(0, 325 - (taxable - 45000) * 0.015);
    return 0;
  }

  function medicareLevy(taxable, year) {
    const { lower, upper } = TAX_YEARS[year].medicare;
    if (taxable <= lower) return 0;
    if (taxable <= upper) return (taxable - lower) * 0.10;
    return taxable * MEDICARE_RATE;
  }

  function taxSummary(taxable, year) {
    taxable = Math.max(0, taxable);
    const gross = incomeTax(taxable, year);
    const offset = Math.min(gross, lito(taxable));
    const net = gross - offset;
    const medicare = medicareLevy(taxable, year);
    const total = net + medicare;
    return {
      taxable, grossTax: gross, lito: offset, netTax: net, medicare, total,
      takeHome: taxable - total,
      effectiveRate: taxable > 0 ? total / taxable : 0,
      marginalRate: marginalRate(taxable, year),
    };
  }

  /**
   * Employee: hourly rate from yearly salary, hours, leave and super.
   * opts: { year, salary, superIncluded, superRate, hoursPerWeek, leaveWeeks,
   *         leaveLoading (bool), publicHolidays (days), sickDays (days used) }
   */
  function employee(opts) {
    const o = Object.assign({
      year: DEFAULT_YEAR, salary: 90000, superIncluded: false, superRate: null,
      hoursPerWeek: 38, leaveWeeks: 4, leaveLoading: false, publicHolidays: 10, sickDays: 5,
    }, opts);
    const superRate = o.superRate == null ? TAX_YEARS[o.year].superRate : o.superRate;

    // Base salary (excl. super) and super amount.
    const base = o.superIncluded ? o.salary / (1 + superRate) : o.salary;
    const superAmt = base * superRate;
    const hoursPerDay = o.hoursPerWeek / 5;

    // Hours
    const paidHours = o.hoursPerWeek * 52;
    const leaveHours = o.hoursPerWeek * o.leaveWeeks;
    const holidayHours = hoursPerDay * o.publicHolidays;
    const sickHours = hoursPerDay * o.sickDays;
    const workedHours = Math.max(0, paidHours - leaveHours - holidayHours - sickHours);

    // Pay rates
    const hourly = paidHours > 0 ? base / paidHours : 0;
    const leavePay = hourly * leaveHours;
    const leaveLoadingAmt = o.leaveLoading ? leavePay * 0.175 : 0;
    const grossIncome = base + leaveLoadingAmt; // leave loading is taxable income

    const tax = taxSummary(grossIncome, o.year);
    const superAfterTax = superAmt * (1 - SUPER_CONTRIB_TAX);

    return {
      year: o.year, superRate, base, superAmt, superAfterTax,
      package: base + superAmt + leaveLoadingAmt,
      grossIncome, tax,
      hours: { perWeek: o.hoursPerWeek, perDay: hoursPerDay, paid: paidHours, leave: leaveHours,
               holidays: holidayHours, sick: sickHours, worked: workedHours },
      rates: {
        hourly, daily: hourly * hoursPerDay, weekly: base / 52, fortnightly: base / 26, monthly: base / 12,
        hourlyWithSuper: paidHours > 0 ? (base + superAmt) / paidHours : 0,
        perWorkedHour: workedHours > 0 ? (base + leaveLoadingAmt) / workedHours : 0,
        packagePerWorkedHour: workedHours > 0 ? (base + superAmt + leaveLoadingAmt) / workedHours : 0,
        takeHomeHourly: paidHours > 0 ? tax.takeHome / paidHours : 0,
        takeHomePerWorkedHour: workedHours > 0 ? tax.takeHome / workedHours : 0,
        superHourly: paidHours > 0 ? superAmt / paidHours : 0,
      },
      leave: {
        weeks: o.leaveWeeks, days: o.leaveWeeks * 5, hours: leaveHours, pay: leavePay,
        loading: leaveLoadingAmt, holidayPay: hourly * holidayHours, sickPay: hourly * sickHours,
        totalPaidNotWorked: hourly * (leaveHours + holidayHours + sickHours) + leaveLoadingAmt,
      },
    };
  }

  /**
   * Freelancer (sole trader) at a given hourly rate.
   * opts: { year, rate, hoursPerWeek, weeksPerYear, expenses (annual total),
   *         superRate (as share of revenue less expenses) | superAmount (fixed $) }
   */
  function freelancer(opts) {
    const o = Object.assign({
      year: DEFAULT_YEAR, rate: 100, hoursPerWeek: 30, weeksPerYear: 46, expenses: 0,
      superRate: null, superAmount: null,
    }, opts);
    const superRate = o.superRate == null ? TAX_YEARS[o.year].superRate : o.superRate;
    const billableHours = o.hoursPerWeek * o.weeksPerYear;
    const revenue = o.rate * billableHours; // excl. GST
    const profit = Math.max(0, revenue - o.expenses);
    let superAmt = o.superAmount != null ? o.superAmount : profit * superRate;
    superAmt = Math.min(superAmt, profit);
    // Personal super contributions are deductible up to the concessional cap.
    const deductibleSuper = Math.min(superAmt, CONCESSIONAL_CAP);
    const taxable = profit - deductibleSuper;
    const tax = taxSummary(taxable, o.year);
    const takeHome = profit - superAmt - tax.total;

    const gstRegistered = revenue >= GST_THRESHOLD;
    const gst = {
      mustRegister: gstRegistered, threshold: GST_THRESHOLD,
      rateInclGst: o.rate * (1 + GST_RATE),
      collected: gstRegistered ? revenue * GST_RATE : 0,
      perQuarter: gstRegistered ? revenue * GST_RATE / 4 : 0,
    };

    return {
      year: o.year, rate: o.rate, billableHours, revenue, expenses: o.expenses, profit,
      superAmt, superRate: profit > 0 ? superAmt / profit : 0, superAfterTax: superAmt * (1 - SUPER_CONTRIB_TAX),
      tax, takeHome, gst,
      takeHomeHourly: billableHours > 0 ? takeHome / billableHours : 0,
      // Rough PAYG instalment / tax set-aside as a % of each invoice (excl GST)
      setAsidePct: revenue > 0 ? tax.total / revenue : 0,
    };
  }

  /**
   * Hourly rate a freelancer must charge to match an employee's take-home pay
   * AND put the same dollars into super, given their expenses and billable hours.
   */
  function breakEvenRate(emp, fopts) {
    const target = emp.tax.takeHome;
    const base = Object.assign({}, fopts, { superAmount: emp.superAmt, superRate: null });
    let lo = 0, hi = 2000;
    for (let i = 0; i < 80; i++) {
      const mid = (lo + hi) / 2;
      const f = freelancer(Object.assign({}, base, { rate: mid }));
      if (f.takeHome < target || f.profit < emp.superAmt) lo = mid; else hi = mid;
    }
    return freelancer(Object.assign({}, base, { rate: hi }));
  }

  const api = {
    TAX_YEARS, DEFAULT_YEAR, GST_THRESHOLD, GST_RATE, CONCESSIONAL_CAP, SUPER_CONTRIB_TAX,
    incomeTax, lito, medicareLevy, taxSummary, employee, freelancer, breakEvenRate,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.AUCalc = api;
})(typeof window !== 'undefined' ? window : globalThis);
