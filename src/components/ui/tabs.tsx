import { useRef, type KeyboardEvent, type ReactNode } from 'react';
import { cn } from '@/lib/cn';

export type TabItem<T extends string> = { value: T; label: ReactNode; badge?: ReactNode };

const tabId = (panelId: string, value: string) => `${panelId}-tab-${value}`;

/**
 * Segmented single choice with arrow-key navigation.
 *
 * - Without `panelId` it is a WAI-ARIA radio group: a filter or option such as a
 *   level, a speed or a theme, with no content panel of its own.
 * - With `panelId` it is a WAI-ARIA tab list that controls the `<TabPanel>` with
 *   that id (switching views such as Browse / Review / Quiz).
 */
export function Tabs<T extends string>({
    items,
    value,
    onChange,
    className,
    label,
    panelId,
}: {
    items: TabItem<T>[];
    value: T;
    onChange: (value: T) => void;
    className?: string;
    label: string;
    panelId?: string;
}) {
    const refs = useRef<(HTMLButtonElement | null)[]>([]);

    const onKey = (event: KeyboardEvent, index: number) => {
        let next: number;
        if (event.key === 'ArrowRight' || event.key === 'ArrowDown') next = (index + 1) % items.length;
        else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') next = (index - 1 + items.length) % items.length;
        else if (event.key === 'Home') next = 0;
        else if (event.key === 'End') next = items.length - 1;
        else return;
        event.preventDefault();
        refs.current[next]?.focus();
        onChange(items[next].value);
    };

    return (
        <div
            role={panelId ? 'tablist' : 'radiogroup'}
            aria-label={label}
            className={cn('scrollbar-thin flex w-fit max-w-full gap-1 overflow-x-auto rounded-xl border border-border bg-surface p-1 shadow-card', className)}
        >
            {items.map((item, index) => {
                const selected = item.value === value;
                const roleProps = panelId
                    ? { role: 'tab', id: tabId(panelId, item.value), 'aria-selected': selected, 'aria-controls': panelId }
                    : { role: 'radio', 'aria-checked': selected };
                return (
                    <button
                        key={item.value}
                        ref={(el) => {
                            refs.current[index] = el;
                        }}
                        type="button"
                        {...roleProps}
                        tabIndex={selected ? 0 : -1}
                        onClick={() => onChange(item.value)}
                        onKeyDown={(e) => onKey(e, index)}
                        className={cn(
                            'inline-flex shrink-0 items-center gap-2 rounded-lg px-3.5 py-1.5 text-sm font-semibold transition-colors duration-150',
                            selected ? 'bg-primary text-primary-fg shadow-card' : 'text-fg-2 hover:bg-primary-soft hover:text-primary',
                        )}
                    >
                        {item.label}
                        {item.badge}
                    </button>
                );
            })}
        </div>
    );
}

/** The content controlled by `<Tabs panelId=…>`; labelled by the selected tab. */
export function TabPanel({ id, value, className, children }: { id: string; value: string; className?: string; children: ReactNode }) {
    return (
        <div role="tabpanel" id={id} aria-labelledby={tabId(id, value)} className={className}>
            {children}
        </div>
    );
}
