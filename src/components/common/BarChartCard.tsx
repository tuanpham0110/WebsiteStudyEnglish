import { lazy, Suspense, useState } from 'react';
import { Table2, BarChart3 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/feedback';

const BarChartSvg = lazy(() => import('./BarChartSvg'));

export type BarDatum = { label: string; value: number; tooltip?: string };

/**
 * Single-series column chart (one hue, no legend needed — the title names the
 * series) with hover tooltips and a table view for accessibility.
 */
export function BarChartPanel({
    data,
    unit,
    ariaLabel,
    height = 220,
    formatValue = (v) => String(v),
}: {
    data: BarDatum[];
    unit: string;
    ariaLabel: string;
    height?: number;
    formatValue?: (v: number) => string;
}) {
    const [table, setTable] = useState(false);
    return (
        <div>
            <div className="mb-2 flex justify-end">
                <Button variant="ghost" size="sm" onClick={() => setTable((t) => !t)} aria-pressed={table}>
                    {table ? <BarChart3 className="h-4 w-4" /> : <Table2 className="h-4 w-4" />}
                    {table ? 'Biểu đồ' : 'Bảng số liệu'}
                </Button>
            </div>
            {table ? (
                <div className="max-h-72 overflow-auto rounded-lg border border-border">
                    <table className="w-full text-sm">
                        <caption className="sr-only">{ariaLabel}</caption>
                        <thead className="bg-surface-2 text-left text-muted">
                            <tr>
                                <th className="px-3 py-2 font-medium">Mục</th>
                                <th className="px-3 py-2 text-right font-medium">{unit}</th>
                            </tr>
                        </thead>
                        <tbody>
                            {data.map((d) => (
                                <tr key={d.label} className="border-t border-border">
                                    <td className="px-3 py-1.5">{d.tooltip ?? d.label}</td>
                                    <td className="tabular px-3 py-1.5 text-right">{formatValue(d.value)}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            ) : (
                <div role="img" aria-label={ariaLabel} style={{ height }}>
                    <Suspense fallback={<Skeleton className="h-full w-full" />}>
                        <BarChartSvg data={data} unit={unit} formatValue={formatValue} />
                    </Suspense>
                </div>
            )}
        </div>
    );
}
