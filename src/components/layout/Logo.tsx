import { Link } from 'react-router';
import { cn } from '@/lib/cn';
import { Blossom } from '@/components/decor/TetArt';
import { useFestive } from '@/providers/FestiveProvider';

export function Logo({ to = '/', className, tone = 'default' }: { to?: string; className?: string; tone?: 'default' | 'light' }) {
    const { season } = useFestive();
    return (
        <Link
            to={to}
            className={cn('inline-flex items-center gap-2 rounded-md font-bold', tone === 'light' ? 'text-white' : 'text-fg', className)}
            aria-label="EnglishAI — trang chủ"
        >
            <svg viewBox="0 0 32 32" className="h-8 w-8 shrink-0" aria-hidden>
                <rect width="32" height="32" rx="8" fill="var(--primary)" />
                {/* snow cap at Christmas */}
                {season === 'christmas' && <path
                    d="M0 8a8 8 0 0 1 8-8h16a8 8 0 0 1 8 8v.6c-1.7 1.4-3.5 1.4-5.2 0-1.7-1.4-3.5-1.4-5.2 0-1.7 1.4-3.5 1.4-5.2 0-1.7-1.4-3.5-1.4-5.2 0-1.7 1.4-3.5 1.4-5.2 0z"
                    fill="#ffffff"
                    opacity="0.95"
                />}
                <path d="M9.5 11.5h9.5v2.4h-6.7v2.9h5.9v2.4h-5.9v3.1H19.2V25H9.5z" fill="var(--primary-fg)" />
                <path d="m24 17.2.9 1.8 2 .3-1.45 1.4.35 2-1.8-.95-1.8.95.35-2-1.45-1.4 2-.3z" fill="var(--accent)" />
                {season === 'tet' && <Blossom x={27.5} y={4.5} s={0.4} />}
            </svg>
            <span className="text-lg tracking-tight">
                English<span className={tone === 'light' ? 'text-amber-300' : 'text-primary'}>AI</span>
            </span>
        </Link>
    );
}
