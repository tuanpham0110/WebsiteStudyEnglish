import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/cn';

/** A CEFR level always has the same colour, in every list. */
export function LevelBadge({ level, className }: { level: string; className?: string }) {
    return (
        <span data-level={level} className={cn('level-solid inline-flex items-center rounded-md px-2 py-0.5 text-xs font-bold', className)}>
            {level}
        </span>
    );
}

/** Coloured square with the icon of the lesson kind; the level sits in its corner. */
export function LevelTile({ level, icon: Icon }: { level: string; icon: LucideIcon }) {
    return (
        <span data-level={level} className="level-solid relative flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl shadow-card transition-transform duration-200 group-hover:scale-105 group-hover:-rotate-3">
            <span aria-hidden className="absolute -top-4 -right-4 h-10 w-10 rounded-full bg-white/20" />
            <span aria-hidden className="absolute -bottom-5 -left-3 h-10 w-10 rounded-full bg-white/15" />
            <Icon className="relative h-7 w-7" strokeWidth={2} aria-hidden />
        </span>
    );
}
