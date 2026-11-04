/*
  صيغ العدد في العربية: ١ مفرد، ٢ مثنى، ٣–١٠ جمع، ١١–٩٩ مفرد منصوب، والمئات تعود للمفرد.
  forms = [واحد، اثنان، جمع (٣–١٠)، تمييز (١١+)] — مثل ["عامل واحد", "عاملان", "عمال", "عاملاً"].
*/
export type ArForms = readonly [one: string, two: string, few: string, many: string];
export type EnForms = readonly [one: string, many: string];

export function arCount(n: number, [one, two, few, many]: ArForms) {
  if (n === 1) return one;
  if (n === 2) return two;
  const r = n % 100;
  if (r >= 3 && r <= 10) return `${n} ${few}`;
  if (r >= 11) return `${n} ${many}`;
  // 100، 101، 102...: تمييز مفرد مجرور — نستخدم صيغة المفرد من «واحد» بلا الصفة
  return `${n} ${one.split(" ")[0]}`;
}

export const enCount = (n: number, [one, many]: EnForms) => `${n} ${n === 1 ? one : many}`;
