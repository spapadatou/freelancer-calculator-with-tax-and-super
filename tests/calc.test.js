const test = require('node:test');
const assert = require('node:assert');
const C = require('../calc.js');
const near = (a, b, tol = 0.5) => assert.ok(Math.abs(a - b) <= tol, `${a} != ${b}`);

test('ATO base amounts 2026-27', () => {
  near(C.incomeTax(45000, '2026-27'), 4020);
  near(C.incomeTax(135000, '2026-27'), 31020);
  near(C.incomeTax(190000, '2026-27'), 51370);
  near(C.incomeTax(18200, '2026-27'), 0);
});
test('ATO base amounts 2025-26', () => {
  near(C.incomeTax(45000, '2025-26'), 4288);
  near(C.incomeTax(135000, '2025-26'), 31288);
  near(C.incomeTax(190000, '2025-26'), 51638);
});
test('Medicare levy phase-in', () => {
  assert.strictEqual(C.medicareLevy(28000, '2026-27'), 0);
  near(C.medicareLevy(30000, '2026-27'), (30000 - 28011) * 0.1);
  near(C.medicareLevy(100000, '2026-27'), 2000);
});
test('LITO', () => {
  assert.strictEqual(C.lito(30000), 700);
  near(C.lito(45000), 325);
  assert.strictEqual(C.lito(70000), 0);
});
test('employee $90k 2026-27', () => {
  const e = C.employee({ salary: 90000 });
  near(e.rates.hourly, 90000 / 1976, 0.01);
  near(e.superAmt, 10800);
  near(e.tax.total, 4020 + 45000 * 0.3 + 1800);
  near(e.hours.worked, 1976 - 152 - 76 - 38);
});
test('super included in package', () => {
  const e = C.employee({ salary: 112000, superIncluded: true });
  near(e.base, 100000); near(e.superAmt, 12000);
});
test('freelancer GST + break-even matches employee take-home', () => {
  const e = C.employee({ salary: 90000 });
  const f = C.breakEvenRate(e, { hoursPerWeek: 30, weeksPerYear: 46, expenses: 8000 });
  near(f.takeHome, e.tax.takeHome, 1);
  near(f.superAmt, e.superAmt, 1);
  assert.ok(f.gst.mustRegister);
  assert.ok(f.rate > e.rates.hourly);
});
