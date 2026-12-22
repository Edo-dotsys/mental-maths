// A mental shortcut for any question, worked through with its own numbers. Pure.
import type { Question } from './types';

export function tipFor(q: Question): string {
  switch (q.op) {
    case 'add':
      return addTip(q.a, q.b);
    case 'sub':
      return subTip(q.a, q.b);
    case 'mul':
      return mulTip(q.a, q.b);
    case 'div':
      return divTip(q.a, q.b, q.answer);
  }
}

const tens = (n: number) => n - (n % 10);
const roundUpToTen = (n: number) => Math.ceil(n / 10) * 10;

function addTip(a: number, b: number): string {
  const big = Math.max(a, b);
  const small = Math.min(a, b);
  const sum = a + b;

  if (small % 10 >= 8) {
    const r = roundUpToTen(small);
    return `Round ${small} up to ${r}: ${big} + ${r} = ${big + r}, then take away ${r - small} → ${sum}.`;
  }
  if (small >= 10) {
    const t = tens(small);
    const u = small % 10;
    if (u === 0) return `Add the tens: ${big} + ${t} → ${sum}.`;
    return `Tens first, then units: ${big} + ${t} = ${big + t}, then + ${u} → ${sum}.`;
  }
  const toTen = 10 - (big % 10);
  if (big % 10 !== 0 && small > toTen) {
    return `Make ten: ${big} + ${toTen} = ${big + toTen}, then add the other ${small - toTen} → ${sum}.`;
  }
  return `Count on ${small} from ${big} → ${sum}.`;
}

function subTip(a: number, b: number): string {
  const diff = a - b;
  const check = ` (Check: ${diff} + ${b} = ${a}.)`;

  const r = roundUpToTen(b);
  if (b >= 8 && b % 10 >= 8 && a >= r) {
    return `Subtract ${r} instead: ${a} − ${r} = ${a - r}, then add back ${r - b} → ${diff}.${check}`;
  }
  if (b >= 10) {
    const t = tens(b);
    const u = b % 10;
    if (u === 0) return `Take away the tens: ${a} − ${t} → ${diff}.${check}`;
    return `Tens, then units: ${a} − ${t} = ${a - t}, then − ${u} → ${diff}.${check}`;
  }
  const units = a % 10;
  if (units < b && a >= 10) {
    if (units === 0) {
      return `Take from the ten: 10 − ${b} = ${10 - b}, so ${a} − ${b} → ${a - 10} + ${10 - b} → ${diff}.${check}`;
    }
    return `Bridge through ten: ${a} − ${units} = ${a - units}, then − ${b - units} → ${diff}.${check}`;
  }
  return `Count up from ${b} to ${a} → ${diff}.${check}`;
}

function mulTip(a: number, b: number): string {
  const p = a * b;

  if (a === b && a % 10 === 5 && a > 5) {
    const n = (a - 5) / 10;
    return `Squares ending in 5: ${n} × ${n + 1} = ${n * (n + 1)}, then write 25 after it → ${p}.`;
  }

  // Use the first factor with a known shortcut; g is the other factor.
  const special = [1, 10, 11, 5, 9, 25, 2, 4, 8, 12];
  for (const f of special) {
    if (a !== f && b !== f) continue;
    const g = a === f ? b : a;
    switch (f) {
      case 1:
        return `Anything × 1 stays the same → ${p}.`;
      case 10:
        return `× 10: put a 0 on the end of ${g} → ${p}.`;
      case 11:
        if (g < 10) return `${g} × 11: write the digit twice → ${p}.`;
        if (g < 100) {
          const d1 = Math.floor(g / 10);
          const d2 = g % 10;
          const s = d1 + d2;
          const carry = s >= 10 ? ' (carry the 1)' : '';
          return `${g} × 11: add the digits ${d1} + ${d2} = ${s} and put it between them${carry} → ${p}.`;
        }
        break;
      case 5:
        return `× 5 is × 10 then halve: ${g} × 10 = ${g * 10}, half of that → ${p}.`;
      case 9:
        return `× 9 is × 10 minus one lot: ${g} × 10 = ${g * 10}, − ${g} → ${p}.`;
      case 25:
        return `× 25 is × 100 then ÷ 4: ${g} × 100 = ${g * 100}, ÷ 4 → ${p}.`;
      case 2:
        return `× 2 is doubling: double ${g} → ${p}.`;
      case 4:
        return `× 4 is double, double: ${g} → ${g * 2} → ${p}.`;
      case 8:
        return `× 8 is double three times: ${g} → ${g * 2} → ${g * 4} → ${p}.`;
      case 12:
        return `× 12 is × 10 plus × 2: ${g * 10} + ${g * 2} → ${p}.`;
    }
  }

  const big = Math.max(a, b);
  const small = Math.min(a, b);
  if (big >= 10) {
    const t = tens(big);
    const u = big % 10;
    if (u === 0) return `${t / 10} × ${small} = ${(t / 10) * small}, then × 10 → ${p}.`;
    return `Split ${big} into ${t} + ${u}: ${t} × ${small} = ${t * small}, ${u} × ${small} = ${u * small}, add → ${p}.`;
  }
  // Both single digits: build from × 5 (big is 3, 6 or 7 here).
  if (big > 5) {
    return `Start from × 5: ${small} × 5 = ${small * 5}, plus ${small} × ${big - 5} = ${small * (big - 5)} → ${p}.`;
  }
  return `Double and add one lot: ${small} × 2 = ${small * 2}, + ${small} → ${p}.`;
}

function divTip(a: number, b: number, q: number): string {
  const check = ` (Check: ${b} × ${q} = ${a}.)`;
  switch (b) {
    case 1:
      return `Dividing by 1 changes nothing → ${q}.`;
    case 2:
      return `÷ 2 is halving: half of ${a} → ${q}.`;
    case 4:
      return `÷ 4 is halve, halve: ${a} → ${a / 2} → ${q}.`;
    case 8:
      return `÷ 8 is halve three times: ${a} → ${a / 2} → ${a / 4} → ${q}.`;
    case 5:
      return `÷ 5 is × 2 then ÷ 10: ${a} × 2 = ${a * 2}, ÷ 10 → ${q}.`;
    case 10:
      return `÷ 10: take the 0 off ${a} → ${q}.`;
  }
  if (q > 10 && q % 10 !== 0) {
    const t = tens(q);
    const first = b * t;
    return `Split ${a} into ${first} + ${a - first}: ${first} ÷ ${b} = ${t}, ${a - first} ÷ ${b} = ${q - t}, add → ${q}.${check}`;
  }
  return `Turn it round: ${b} × what = ${a}? → ${q}.${check}`;
}
