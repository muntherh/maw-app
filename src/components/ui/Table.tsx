"use client";

import type { ReactNode, SyntheticEvent } from "react";

/*
  جدول بيانات متجاوب: جدول حقيقي على الشاشات المتوسطة فما فوق، وقائمة بطاقات مكدسة على الجوال
  (بدل تمرير أفقي). العمود الأساسي يصبح زراً عند وجود onRowClick فيصل إليه لوحة المفاتيح وقارئ الشاشة.
*/
export type Column<T> = {
  key: string;
  header: ReactNode;
  cell: (row: T) => ReactNode;
  /** primary: عنوان البطاقة، meta: سطر صغير، end: أسفل البطاقة (إجراءات)، hidden: لا يظهر على الجوال */
  mobile?: "primary" | "meta" | "end" | "hidden" | "aside";
  className?: string;
  align?: "start" | "end";
};

export function DataTable<T>({
  rows,
  columns,
  rowKey,
  onRowClick,
  empty,
  caption,
}: {
  rows: T[];
  columns: Column<T>[];
  rowKey: (r: T) => string;
  onRowClick?: (r: T) => void;
  empty?: ReactNode;
  caption?: string;
}) {
  if (!rows.length) return <div className="rounded-2xl border border-line bg-surface shadow-card">{empty}</div>;
  const primary = columns.find((c) => c.mobile === "primary") ?? columns[0];
  const stop = (e: SyntheticEvent) => e.stopPropagation();
  const primaryCell = (r: T) =>
    onRowClick ? (
      <button type="button" onClick={() => onRowClick(r)} className="min-w-0 text-start after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:rounded-xl focus-visible:after:ring-2 focus-visible:after:ring-teal-500">
        {primary.cell(r)}
      </button>
    ) : (
      primary.cell(r)
    );

  return (
    <>
      {/* سطح المكتب */}
      <div className="hidden overflow-hidden rounded-2xl border border-line bg-surface shadow-card md:block">
        <table className="w-full text-sm">
          {caption && <caption className="sr-only">{caption}</caption>}
          <thead>
            <tr className="border-b border-line bg-canvas/80">
              {columns.map((c) => (
                <th key={c.key} scope="col" className={`px-4 py-3 text-xs font-semibold text-muted ${c.align === "end" ? "text-end" : "text-start"} ${c.className ?? ""}`}>
                  {c.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rows.map((r) => (
              <tr key={rowKey(r)} className={`relative transition-colors ${onRowClick ? "cursor-pointer hover:bg-canvas" : ""}`}>
                {columns.map((c) => (
                  <td
                    key={c.key}
                    className={`px-4 py-3.5 align-middle ${c.align === "end" ? "text-end" : "text-start"} ${c.mobile === "end" || c.mobile === "aside" ? "relative z-10" : ""} ${c.className ?? ""}`}
                  >
                    {c === primary ? primaryCell(r) : c.cell(r)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* الجوال */}
      <ul className="space-y-2.5 md:hidden" aria-label={caption}>
        {rows.map((r) => {
          const metas = columns.filter((c) => c.mobile === "meta");
          const asides = columns.filter((c) => c.mobile === "aside");
          const ends = columns.filter((c) => c.mobile === "end");
          return (
            <li key={rowKey(r)} className="relative rounded-2xl border border-line bg-surface p-4 shadow-card">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 font-semibold text-ink">{primaryCell(r)}</div>
                {asides.length > 0 && <div className="relative z-10 flex shrink-0 items-center gap-2">{asides.map((c) => <span key={c.key}>{c.cell(r)}</span>)}</div>}
              </div>
              {metas.length > 0 && (
                <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-muted">
                  {metas.map((c) => (
                    <span key={c.key} className="inline-flex items-center gap-1">
                      {c.cell(r)}
                    </span>
                  ))}
                </div>
              )}
              {ends.length > 0 && (
                <div className="relative z-10 mt-3 flex flex-wrap items-center gap-2 border-t border-line pt-3" onClick={stop}>
                  {ends.map((c) => (
                    <span key={c.key} className="contents">
                      {c.cell(r)}
                    </span>
                  ))}
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </>
  );
}
