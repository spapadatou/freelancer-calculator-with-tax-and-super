# Australian salary → hourly rate & freelancer calculator

Open `index.html` in a browser (no build step). Enter a yearly salary to get:

- **Hourly rate** from salary (salary ÷ 38 hrs × 52 weeks), plus daily, weekly, fortnightly and monthly pay, gross and take-home.
- **Hours breakdown**: paid hours vs hours actually worked after annual leave, public holidays and sick days, and the effective rate per worked hour.
- **Income tax** for the chosen financial year (2024–25 to 2027–28), with the Low Income Tax Offset and the 2% Medicare levy (with low-income phase-in).
- **Super** at 12% (on top of or included in the salary) and **annual leave** (4 weeks, optional 17.5% leave loading), public holiday and sick pay.
- **Freelancer comparison**: the break-even hourly rate needed to match the job's take-home pay and super after expenses and fewer billable hours, plus results at your own rate. Expenses are prefilled with rough estimates to replace with your own.
- **GST**: flags when revenue reaches the $75,000 registration threshold and shows the GST-inclusive rate and quarterly BAS amount.

## Tax rates used (resident, excl. Medicare)

| Taxable income | 2024–25 & 2025–26 | 2026–27 | 2027–28 (legislated) |
|---|---|---|---|
| $0 – $18,200 | 0% | 0% | 0% |
| $18,201 – $45,000 | 16% | **15%** | 14% |
| $45,001 – $135,000 | 30% | 30% | 30% |
| $135,001 – $190,000 | 37% | 37% | 37% |
| $190,001+ | 45% | 45% | 45% |

Sources: [ATO resident tax rates](https://www.ato.gov.au/tax-rates-and-codes/tax-rates-australian-residents), [ATO new tax cuts](https://www.ato.gov.au/about-ato/new-legislation/in-detail/individuals/personal-income-tax-new-tax-cuts-for-every-australian-taxpayer), [Medicare levy reduction](https://www.ato.gov.au/individuals-and-families/medicare-and-private-health-insurance/medicare-levy/medicare-levy-reduction/medicare-levy-reduction-for-low-income-earners). The 2026–27 Medicare low-income thresholds aren't published yet, so 2025–26 figures are used.

Estimates only, not tax advice. No HELP debt, Medicare levy surcharge or other income is modelled.

## Files

- `index.html` – the calculator UI
- `calc.js` – calculation logic (browser + Node)
- `tests/calc.test.js` – run with `node --test tests/calc.test.js`
- `archive/` – earlier versions (outdated 2024 rates and 11% super)
