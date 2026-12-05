// The recharts part of BarChartPanel, in its own chunk: recharts is the largest
// dependency (~100 kB gzip) and is only needed once a chart is on screen.
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { BarDatum } from './BarChartCard';

const reducedMotion = () => typeof window !== 'undefined' && Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

export default function BarChartSvg({ data, unit, formatValue }: { data: BarDatum[]; unit: string; formatValue: (v: number) => string }) {
    return (
        <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 8, right: 4, bottom: 0, left: -12 }} barCategoryGap="28%">
                <CartesianGrid vertical={false} stroke="var(--chart-grid)" strokeWidth={1} />
                <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fill: 'var(--muted)', fontSize: 11 }} interval="preserveStartEnd" />
                <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={{ fill: 'var(--muted)', fontSize: 11 }} width={40} />
                <Tooltip
                    cursor={{ fill: 'var(--surface-2)' }}
                    content={({ active, payload }) => {
                        if (!active || !payload?.length) return null;
                        const d = payload[0].payload as BarDatum;
                        return (
                            <div className="rounded-lg border border-border bg-surface px-3 py-2 text-xs shadow-card">
                                <p className="text-muted">{d.tooltip ?? d.label}</p>
                                <p className="mt-0.5 flex items-center gap-1.5 font-semibold text-fg">
                                    <span className="inline-block h-2 w-2 rounded-sm" style={{ background: 'var(--chart-1)' }} aria-hidden />
                                    {formatValue(d.value)} {unit}
                                </p>
                            </div>
                        );
                    }}
                />
                <Bar dataKey="value" fill="var(--chart-1)" radius={[4, 4, 0, 0]} maxBarSize={24} isAnimationActive={!reducedMotion()} />
            </BarChart>
        </ResponsiveContainer>
    );
}
