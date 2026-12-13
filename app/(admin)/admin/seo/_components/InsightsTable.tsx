import type { ReactNode } from "react";

import { NUM, Section, TABLE_WRAP, TD, TH, THEAD } from "@/components/dashboard/ui";

export type Column<T> = {
  label: string;
  cell: (row: T) => ReactNode;
  numeric?: boolean;
};

/** A titled section with a one-line explanation and a simple table, or a plain empty message. */
export default function InsightsTable<T>({
  title,
  description,
  rows,
  columns,
  rowKey,
  empty,
}: {
  title: string;
  description: ReactNode;
  rows: T[];
  columns: Column<T>[];
  rowKey: (row: T) => string;
  empty: string;
}) {
  return (
    <Section title={title} description={description}>
      {rows.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border bg-surface px-4 py-6 text-center text-sm text-muted">{empty}</p>
      ) : (
        <div className={`${TABLE_WRAP} overflow-x-auto`}>
          <table className="w-full min-w-[480px] text-sm">
            <thead className={THEAD}>
              <tr>
                {columns.map((c) => (
                  <th key={c.label} scope="col" className={`${TH} ${c.numeric ? "text-right" : ""}`}>
                    {c.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {rows.map((row) => (
                <tr key={rowKey(row)} className="transition-colors hover:bg-surface-muted/60">
                  {columns.map((c) => (
                    <td key={c.label} className={`${TD} ${c.numeric ? NUM : "max-w-[22rem] break-words"}`}>
                      {c.cell(row)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Section>
  );
}
