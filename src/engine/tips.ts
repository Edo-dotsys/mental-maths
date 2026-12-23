// A written shortcut for a missed question, using its own numbers. Pure, rule-based.
//
// Every tip has the form "<label>: <question> = <step> = … = <answer>", for example
//   Round 99 up to 100: 33 × 99 = 33 × 100 − 33 = 3300 − 33 = 3267
// The label never contains ": " and every step is a valid expression, so the
// tests can check each step's value. Values in hundredths are written with fmt().
import { formatNumber as fmt } from './score';
import type { Question } from './types';

function tip(label: string, ...steps: (string | number)[]): string {
  return `${label}: ${steps.join(' = ')}`;
}

/** The next multiple of 10 or 100 just above n (at most 2 or 3 away), if any. */
function nearRound(n: number): { r: number; d: number } | null {
  for (const [p, maxD] of [
    [100, 3],
    [10, 2],
  ] as const) {
    if (n < p - maxD) continue;
    const r = Math.ceil(n / p) * p;
    const d = r - n;
    if (d > 0 && d <= maxD) return { r, d };
  }
  return null;
}

export function tipFor(q: Question): string {
  switch (q.op) {
    case 'add':
      return addTip(q);
    case 'sub':
      return subTip(q);
    case 'mul':
      return mulTip(q);
    case 'div':
      return divTip(q);
    case 'pct':
      return pctTip(q);
    case 'sq':
      return q.b === 2 ? squareTip(q) : rootTip(q);
  }
}

function addTip({ a, b, text }: Question): string {
  const sum = a + b;
  const small = Math.min(a, b);
  const big = Math.max(a, b);

  for (const [x, y] of [
    [small, big],
    [big, small],
  ] as const) {
    const near = nearRound(x);
    if (near) {
      const { r, d } = near;
      return tip(`Round ${x} up to ${r}`, text, `${y} + ${r} − ${d}`, `${y + r} − ${d}`, sum);
    }
  }
  if (small >= 10) {
    const p = small >= 100 ? 100 : 10;
    const rest = small % p;
    const head = small - rest;
    if (rest === 0) return tip(`Add the ${p === 100 ? 'hundreds' : 'tens'}`, text, sum);
    return tip(`Split ${small} into ${head} + ${rest}`, text, `${big} + ${head} + ${rest}`, `${big + head} + ${rest}`, sum);
  }
  const k = 10 - (big % 10);
  if (big % 10 !== 0 && small > k) {
    return tip('Make ten first', text, `${big} + ${k} + ${small - k}`, `${big + k} + ${small - k}`, sum);
  }
  return tip(`Count on ${small} from ${big}`, text, sum);
}

function subTip({ a, b, text }: Question): string {
  const diff = a - b;
  if (b === 0) return tip('Nothing to take away', text, diff);

  // Close together: count up from b to a, via a round number.
  if (b >= 10 && diff > 0 && diff <= 10) {
    const p = b >= 100 && Math.ceil(b / 100) * 100 <= a ? 100 : 10;
    const r = Math.ceil(b / p) * p;
    if (r > b && r < a) {
      return tip(`Count up from ${b} to ${r}, then to ${a}`, text, `${r - b} + ${a - r}`, diff);
    }
    return tip(`Count up from ${b} to ${a}`, text, diff);
  }
  const near = nearRound(b);
  if (near && a >= near.r) {
    const { r, d } = near;
    return tip(`Take away ${r}, then add back ${d}`, text, `${a} − ${r} + ${d}`, `${a - r} + ${d}`, diff);
  }
  if (b >= 10) {
    const p = b >= 100 ? 100 : 10;
    const rest = b % p;
    const head = b - rest;
    if (rest === 0) return tip(`Take away the ${p === 100 ? 'hundreds' : 'tens'}`, text, diff);
    return tip(`Split ${b} into ${head} + ${rest}`, text, `${a} − ${head} − ${rest}`, `${a - head} − ${rest}`, diff);
  }
  const u = a % 10;
  if (a >= 10 && u < b) {
    if (u === 0) return tip('Take it from ten', text, `${a - 10} + (10 − ${b})`, `${a - 10} + ${10 - b}`, diff);
    return tip('Go back to the ten first', text, `${a} − ${u} − ${b - u}`, `${a - u} − ${b - u}`, diff);
  }
  return tip(`Count back ${b} from ${a}`, text, diff);
}

function mulTip({ a, b, text }: Question): string {
  const p = a * b;
  const has = (f: number) => a === f || b === f;
  const other = (f: number) => (a === f ? b : a);

  if (a === b && a % 10 === 5 && a > 5) {
    const n = (a - 5) / 10;
    return tip(`Ends in 5, so ${n} × ${n + 1} = ${n * (n + 1)}, then write 25`, text, p);
  }
  if (has(1)) return tip('× 1 changes nothing', text, p);
  if (has(10)) return tip('× 10 adds a zero', text, p);
  if (has(25)) {
    const g = other(25);
    return tip('× 25 is × 100 ÷ 4', text, `${g} × 100 ÷ 4`, `${g * 100} ÷ 4`, p);
  }
  if (has(5)) {
    const g = other(5);
    return tip('× 5 is × 10 ÷ 2', text, `${g} × 10 ÷ 2`, `${g * 10} ÷ 2`, p);
  }

  const roundUp = (maxD: number): string | null => {
    for (const f of [Math.max(a, b), Math.min(a, b)]) {
      const near = nearRound(f);
      if (!near || near.d > maxD || f < 8) continue;
      const { r, d } = near;
      const g = other(f);
      const minus = d === 1 ? `${g}` : `${g} × ${d}`;
      return tip(`Round ${f} up to ${r}`, text, `${g} × ${r} − ${minus}`, `${g * r} − ${g * d}`, p);
    }
    return null;
  };

  const nines = roundUp(1); // × 9, 19, 99 …
  if (nines) return nines;
  if (has(11)) {
    const g = other(11);
    if (g < 10) return tip('× 11 on one digit: write it twice', text, p);
    return tip('× 11 is × 10 plus one more', text, `${g} × 10 + ${g}`, `${g * 10} + ${g}`, p);
  }
  if (has(2)) {
    const g = other(2);
    return tip('Double it', text, `${g} + ${g}`, p);
  }
  if (has(4)) {
    const g = other(4);
    return tip('Double, then double again', text, `${g} × 2 × 2`, `${g * 2} × 2`, p);
  }
  if (has(8)) {
    const g = other(8);
    return tip('Double three times', text, `${g} × 2 × 2 × 2`, `${g * 2} × 2 × 2`, `${g * 4} × 2`, p);
  }
  if (has(12)) {
    const g = other(12);
    return tip('× 12 is × 10 plus × 2', text, `${g} × 10 + ${g} × 2`, `${g * 10} + ${g * 2}`, p);
  }
  const eights = roundUp(2); // × 18, 98 …
  if (eights) return eights;

  const big = Math.max(a, b);
  const small = Math.min(a, b);
  if (big >= 100 && big % 100 <= 2 && big % 100 > 0) {
    const r = big - (big % 100);
    const d = big % 100;
    const plus = d === 1 ? `${small}` : `${small} × ${d}`;
    return tip(`Split ${big} into ${r} + ${d}`, text, `${small} × ${r} + ${plus}`, `${small * r} + ${small * d}`, p);
  }
  if (big >= 10) {
    const u = big % 10;
    const head = big - u;
    if (u === 0) {
      return tip(`${big} is ${head / 10} × 10`, text, `${head / 10} × ${small} × 10`, `${(head / 10) * small} × 10`, p);
    }
    return tip(`Split ${big} into ${head} + ${u}`, text, `${head} × ${small} + ${u} × ${small}`, `${head * small} + ${u * small}`, p);
  }
  if (big > 5) {
    return tip('Start from × 5', text, `${small} × 5 + ${small} × ${big - 5}`, `${small * 5} + ${small * (big - 5)}`, p);
  }
  return tip('Double, then add one more', text, `${small} × 2 + ${small}`, `${small * 2} + ${small}`, p);
}

function divTip({ a, b, answer, text }: Question): string {
  const ans = fmt(answer);
  switch (b) {
    case 1:
      return tip('÷ 1 changes nothing', text, ans);
    case 10:
      return tip('÷ 10 moves every digit one place right', text, ans);
    case 2:
      return tip('Halve it', text, ans);
    case 4:
      return tip('Halve, then halve again', text, `${a} ÷ 2 ÷ 2`, `${fmt(a * 50)} ÷ 2`, ans);
    case 8:
      return tip('Halve three times', text, `${a} ÷ 2 ÷ 2 ÷ 2`, `${fmt(a * 50)} ÷ 2 ÷ 2`, `${fmt(a * 25)} ÷ 2`, ans);
    case 5:
      return tip('÷ 5 is × 2 ÷ 10', text, `${a} × 2 ÷ 10`, `${a * 2} ÷ 10`, ans);
    case 20:
      return tip('÷ 20 is ÷ 10, then halve', text, `${a} ÷ 10 ÷ 2`, `${fmt(a * 10)} ÷ 2`, ans);
  }
  const whole = Math.floor(answer / 100);
  if (answer % 100 !== 0) {
    const rem = a - b * whole;
    return tip(
      `${b} × ${whole} = ${b * whole}, with ${rem} left over`,
      text,
      `${b * whole} ÷ ${b} + ${rem} ÷ ${b}`,
      `${whole} + ${fmt(answer - whole * 100)}`,
      ans,
    );
  }
  if (whole > 10 && whole % 10 !== 0) {
    const t = whole - (whole % 10);
    return tip(`Split ${a} into ${b * t} + ${a - b * t}`, text, `${b * t} ÷ ${b} + ${a - b * t} ÷ ${b}`, `${t} + ${whole - t}`, ans);
  }
  return tip(`Because ${b} × ${whole} = ${a}`, text, ans);
}

function pctTip({ a, b, answer, text }: Question): string {
  const ans = fmt(answer);
  const tenth = b * 10; // 10% of b, in hundredths
  switch (a) {
    case 50:
      return tip('50% is half', text, `${b} ÷ 2`, ans);
    case 25:
      return tip('25% is half of half', text, `${b} ÷ 4`, `${fmt(b * 50)} ÷ 2`, ans);
    case 75:
      return tip('75% is 50% + 25%', text, `${fmt(b * 50)} + ${fmt(b * 25)}`, ans);
    case 10:
      return tip('10% is ÷ 10', text, `${b} ÷ 10`, ans);
    case 1:
      return tip('1% is ÷ 100', text, `${b} ÷ 100`, ans);
    case 5:
      return tip('5% is half of 10%', text, `${fmt(tenth)} ÷ 2`, ans);
    case 20:
      return tip('20% is 10% twice', text, `${fmt(tenth)} × 2`, ans);
  }
  if (b === 100) return tip('Per cent means out of 100', text, ans);
  if (b === 50 || b === 25 || b === 20) {
    return tip(`Swap them: ${a}% of ${b} is ${b}% of ${a}`, text, `${b}% of ${a}`, ans);
  }
  const k = Math.floor(a / 10);
  const u = a % 10;
  const label = `10% of ${b} is ${fmt(tenth)} and 1% is ${fmt(b)}`;
  if (u === 0) return tip(`10% of ${b} is ${fmt(tenth)}`, text, `${k} × ${fmt(tenth)}`, ans);
  if (k === 0) return tip(`1% of ${b} is ${fmt(b)}`, text, `${u} × ${fmt(b)}`, ans);
  if (u === 9) {
    return tip(label, text, `${k + 1} × ${fmt(tenth)} − ${fmt(b)}`, `${fmt((k + 1) * tenth)} − ${fmt(b)}`, ans);
  }
  return tip(label, text, `${k} × ${fmt(tenth)} + ${u} × ${fmt(b)}`, `${fmt(k * tenth)} + ${fmt(u * b)}`, ans);
}

function squareTip({ a: x, text }: Question): string {
  const p = x * x;
  if (x % 10 === 5 && x > 5) {
    const n = (x - 5) / 10;
    return tip(`Ends in 5, so ${n} × ${n + 1} = ${n * (n + 1)}, then write 25`, text, p);
  }
  if (x <= 12) return tip('A times-table square', text, `${x} × ${x}`, p);
  const u = x % 10;
  if (u === 0) {
    const t = x / 10;
    return tip(`Square ${t}, then add two zeros`, text, `${t}² × 100`, `${t * t} × 100`, p);
  }
  if (u >= 7) {
    const r = x + (10 - u);
    const d = 10 - u;
    return tip(`Use (${r} − ${d})²`, text, `${r}² − 2 × ${r} × ${d} + ${d}²`, `${r * r} − ${2 * r * d} + ${d * d}`, p);
  }
  const t = x - u;
  return tip(`Use (${t} + ${u})²`, text, `${t}² + 2 × ${t} × ${u} + ${u}²`, `${t * t} + ${2 * t * u} + ${u * u}`, p);
}

function rootTip({ a: n, answer, text }: Question): string {
  const r = answer / 100;
  if (r <= 12) return tip(`${r} × ${r} = ${n}`, text, r);
  if (r % 10 === 0) return tip(`${r / 10}² = ${(r / 10) ** 2}, and ${r}² adds two zeros`, text, r);
  const lo = r - (r % 10);
  const hi = lo + 10;
  const last = n % 10;
  const tries = [...Array(10).keys()]
    .filter((d) => (d * d) % 10 === last)
    .map((d) => lo + d)
    .join(' or ');
  return tip(
    `${n} is between ${lo}² = ${lo * lo} and ${hi}² = ${hi * hi} and ends in ${last}, so try ${tries}; ${r} × ${r} = ${n}`,
    text,
    r,
  );
}
