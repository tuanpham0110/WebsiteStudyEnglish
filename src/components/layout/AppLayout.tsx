import { Suspense, useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router';
import { Crown, Flame, LogOut, Menu, MoreHorizontal, Search, X } from 'lucide-react';
import { cn } from '@/lib/cn';
import { toast } from 'sonner';
import { errorMessage } from '@/lib/api';
import { useAuth } from '@/providers/AuthProvider';
import { useAppConfig, useProfile, useSettings } from '@/hooks/useUserData';
import { hasStoredTheme, useTheme } from '@/providers/ThemeProvider';
import { useDashboardStats } from '@/features/dashboard/useDashboard';
import { Button } from '@/components/ui/button';
import { FullPageSpinner } from '@/components/ui/feedback';
import { FeatureContext, featureOf } from '@/components/decor/feature';
import { SeasonFooterScene } from '@/components/decor/HeroArt';
import { FestiveMenu, SeasonIcon, SeasonLights } from '@/components/decor/Festive';
import { Blossom, VillageHouse } from '@/components/decor/TetArt';
import { SEASON_COPY } from '@/lib/season';
import { useFestive } from '@/providers/FestiveProvider';
import { CommandPalette } from './CommandPalette';
import { Logo } from './Logo';
import { ThemeToggle } from './ThemeToggle';
import { ADMIN_ITEM, MOBILE_TABS, NAV_SECTIONS, TET_ITEM, type NavItem } from './nav';

function NavEntry({ item, onNavigate }: { item: NavItem; onNavigate?: () => void }) {
    const Icon = item.icon;
    return (
        <NavLink
            to={item.to}
            end={item.end}
            onClick={onNavigate}
            data-feature={featureOf(item.to)}
            className={({ isActive }) =>
                cn(
                    'group/nav relative flex items-center gap-3 rounded-xl px-2.5 py-1.5 text-sm font-medium transition-[color,background-color,translate] duration-150 hover:translate-x-0.5',
                    isActive
                        ? 'bg-primary-soft font-bold text-primary'
                        : 'text-fg-2 hover:bg-primary-soft hover:text-fg',
                )
            }
        >
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary transition-[scale,rotate] duration-200 group-hover/nav:scale-110 group-hover/nav:-rotate-6 group-aria-[current=page]/nav:bg-primary group-aria-[current=page]/nav:text-primary-fg">
                <Icon className="h-4 w-4" strokeWidth={2.1} aria-hidden />
            </span>
            {item.label}
        </NavLink>
    );
}

function Avatar({ size = 'md' }: { size?: 'sm' | 'md' }) {
    const profile = useProfile();
    const { user } = useAuth();
    return (
        <div
            className={cn(
                'flex shrink-0 items-center justify-center rounded-full bg-primary-soft font-semibold text-primary ring-2 ring-surface',
                size === 'sm' ? 'h-8 w-8 text-sm' : 'h-9 w-9 text-sm',
            )}
            aria-hidden
        >
            {(profile.data?.display_name ?? user?.email ?? '?').slice(0, 1).toUpperCase()}
        </div>
    );
}

function NavContent({ onNavigate }: { onNavigate?: () => void }) {
    const profile = useProfile();
    const { signOut, user } = useAuth();
    const { season } = useFestive();
    return (
        <div className="flex h-full flex-col">
            <nav aria-label="Điều hướng chính" className="scrollbar-thin flex-1 space-y-4 overflow-y-auto px-3 py-3">
                {NAV_SECTIONS.map((section) => (
                    <div key={section.title}>
                        <p className="mb-1.5 px-3 text-xs font-semibold tracking-wide text-muted uppercase">{section.title}</p>
                        <div className="space-y-0.5">
                            {section.items.map((item) => (
                                <NavEntry key={item.to} item={item} onNavigate={onNavigate} />
                            ))}
                            {section.title === 'Học mỗi ngày' && season === 'tet' && <NavEntry item={TET_ITEM} onNavigate={onNavigate} />}
                            {section.title === 'Cá nhân' && profile.data?.role === 'admin' && <NavEntry item={ADMIN_ITEM} onNavigate={onNavigate} />}
                        </div>
                    </div>
                ))}
            </nav>
            <SidebarVillage />
            <div className="border-t border-border p-3">
                <div className="flex items-center gap-3 rounded-lg px-2 py-2">
                    <Avatar />
                    <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold">{profile.data?.display_name ?? 'Học viên'}</p>
                        <p className="truncate text-xs text-muted">{user?.email}</p>
                    </div>
                    <Button variant="ghost" size="icon-sm" onClick={() => void signOut().catch((e) => toast.error(errorMessage(e)))} aria-label="Đăng xuất" title="Đăng xuất">
                        <LogOut className="h-4 w-4" />
                    </Button>
                </div>
            </div>
        </div>
    );
}

/** Small village at the foot of the sidebar, snowy or in blossom (decorative). */
function SidebarVillage() {
    const { season } = useFestive();
    if (season === 'none') return null;
    if (season === 'tet') {
        return (
            <svg viewBox="0 0 256 64" className="hidden h-16 w-full shrink-0 [@media(min-height:940px)]:block" aria-hidden preserveAspectRatio="xMidYMax slice">
                <path d="M0 40 Q64 22 128 36 T256 30 V64 H0 Z" style={{ fill: 'var(--bd-hill-back)' }} />
                {([[34, 46, 'dao'], [208, 44, 'mai'], [232, 46, 'dao']] as const).map(([x, y, tone]) => (
                    <g key={x} transform={`translate(${x} ${y})`}>
                        <path d="M0 6V-14M0-6L-8-15M0-4L8-14" style={{ stroke: 'var(--bd-pine)' }} strokeWidth="2" strokeLinecap="round" />
                        {[[0, -24], [-9, -18], [9, -18], [-3, -14], [5, -11]].map(([bx, by]) => (
                            <Blossom key={bx} x={bx} y={by} s={0.42} tone={tone} rotate={bx * 9} />
                        ))}
                    </g>
                ))}
                <VillageHouse x={122} y={44} s={0.58} />
                <path d="M0 52 Q90 42 170 52 T256 48 V64 H0 Z" style={{ fill: 'var(--bd-hill-front)' }} />
            </svg>
        );
    }
    return (
        <svg viewBox="0 0 256 64" className="hidden h-16 w-full shrink-0 [@media(min-height:940px)]:block" aria-hidden preserveAspectRatio="xMidYMax slice">
            <path d="M0 40 Q64 22 128 36 T256 30 V64 H0 Z" style={{ fill: 'var(--bd-hill-back)' }} />
            {[
                [26, 40, 0.5],
                [52, 34, 0.38],
                [196, 34, 0.45],
                [228, 38, 0.36],
            ].map(([x, y, s]) => (
                <g key={x} transform={`translate(${x} ${y}) scale(${s})`}>
                    <path d="M0 -60 L-18 -30 H-10 L-26 -4 H-14 L-32 22 H32 L14 -4 H26 L10 -30 H18 Z" style={{ fill: 'var(--bd-pine)' }} />
                    <path d="M0 -60 L-8 -47 Q0 -44 8 -47 Z M-10 -30 L-16 -21 Q-4 -17 6 -22 L10 -30 Z" style={{ fill: 'var(--bd-snowcap)' }} />
                </g>
            ))}
            <g transform="translate(124 38)">
                <rect x="-16" y="-12" width="32" height="20" style={{ fill: 'var(--bd-wall)' }} />
                <path d="M-21 -11 L0 -28 L21 -11 Z" style={{ fill: 'var(--bd-roof)' }} />
                <path d="M-22 -11 L0 -29 L22 -11 Q12 -15 0 -12 Q-12 -15 -22 -11 Z" style={{ fill: 'var(--bd-snowcap)' }} opacity="0.85" />
                <rect className="festive-twinkle" x="-11" y="-6" width="7" height="6" rx="1" style={{ fill: 'var(--bd-window)' }} />
                <rect className="festive-twinkle" x="4" y="-6" width="7" height="6" rx="1" style={{ fill: 'var(--bd-window)', animationDelay: '1s' }} />
            </g>
            <path d="M0 52 Q90 42 170 52 T256 48 V64 H0 Z" style={{ fill: 'var(--bd-hill-front)' }} />
        </svg>
    );
}

/** Streak + plan status shown in the top bar. */
function StatusChips() {
    const stats = useDashboardStats();
    const config = useAppConfig();
    const streak = stats.data?.streak_days ?? 0;
    const pro = config.data?.plan?.plan === 'pro';
    return (
        <div className="flex items-center gap-2">
            {stats.data && (
                <span
                    className="tabular inline-flex h-8 items-center gap-1 rounded-full border border-border bg-surface px-3 text-sm font-semibold"
                    title={`Chuỗi ${streak} ngày học liên tiếp`}
                >
                    <Flame className={cn('h-4 w-4', streak > 0 ? 'flame-flicker fill-accent/30 text-accent' : 'text-muted')} aria-hidden />
                    <span className="sr-only">Chuỗi ngày học:</span>
                    {streak}
                </span>
            )}
            {config.data && (
                <Link
                    to="/app/pro"
                    className={cn(
                        'inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-sm font-semibold transition-colors duration-150',
                        pro ? 'border-accent/50 bg-accent-soft text-accent-text' : 'border-border bg-surface text-fg-2 hover:border-accent/50 hover:text-accent-text',
                    )}
                >
                    <Crown className="h-4 w-4 text-accent" aria-hidden />
                    {pro ? 'Pro' : 'Nâng cấp'}
                </Link>
            )}
        </div>
    );
}

/** Sticky desktop top bar: season greeting, status, display toggles, user. */
function TopBar({ onSearch }: { onSearch: () => void }) {
    const profile = useProfile();
    const { season } = useFestive();
    return (
        <header className="sticky top-0 z-20 hidden bg-surface/90 backdrop-blur lg:block">
            <div className="flex h-16 items-center justify-between gap-4 px-8">
                <p className="flex min-w-0 items-center gap-2 text-sm text-muted">
                    <SeasonIcon className="h-5 w-5 shrink-0" />
                    <span className="truncate">
                        {SEASON_COPY[season].greeting}{profile.data?.display_name ? `, ${profile.data.display_name}` : ''} — mỗi ngày tiến bộ một chút.
                    </span>
                </p>
                <div className="flex shrink-0 items-center gap-1">
                    <button
                        type="button"
                        onClick={onSearch}
                        aria-keyshortcuts="Control+K Meta+K"
                        className="mr-2 inline-flex h-8 items-center gap-2 rounded-full border border-border bg-surface px-3 text-sm text-muted hover:border-border-strong hover:text-fg"
                    >
                        <Search className="h-4 w-4" aria-hidden /> Tìm nhanh <kbd className="font-sans text-xs">Ctrl K</kbd>
                    </button>
                    <StatusChips />
                    <span className="mx-2 h-6 w-px bg-border" aria-hidden />
                    <FestiveMenu />
                    <ThemeToggle />
                    <Link to="/app/profile" className="ml-1 rounded-full" aria-label="Hồ sơ của bạn">
                        <Avatar size="sm" />
                    </Link>
                </div>
            </div>
            <SeasonLights />
        </header>
    );
}

function MobileDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
    const ref = useRef<HTMLDialogElement>(null);
    useEffect(() => {
        const d = ref.current;
        if (!d) return;
        if (open && !d.open) d.showModal?.();
        if (!open && d.open) d.close?.();
    }, [open]);
    return (
        <dialog
            ref={ref}
            onClose={onClose}
            onClick={(e) => e.target === ref.current && onClose()}
            aria-label="Menu"
            className="m-0 h-dvh max-h-dvh w-[84vw] max-w-xs border-r border-border bg-surface p-0 text-fg backdrop:bg-black/40"
        >
            {open && (
                <div className="flex h-full flex-col">
                    <div className="flex items-center justify-between border-b border-border px-4 py-3">
                        <Logo to="/app" />
                        <Button variant="ghost" size="icon-sm" onClick={onClose} aria-label="Đóng menu">
                            <X className="h-5 w-5" />
                        </Button>
                    </div>
                    <div className="min-h-0 flex-1">
                        <NavContent onNavigate={onClose} />
                    </div>
                </div>
            )}
        </dialog>
    );
}

export function AppLayout() {
    const [drawer, setDrawer] = useState(false);
    const [palette, setPalette] = useState(false);
    const settings = useSettings();
    const { setTheme } = useTheme();

    // On a new device, adopt the theme saved in the account.
    useEffect(() => {
        const saved = settings.data?.theme;
        if (saved && saved !== 'system' && !hasStoredTheme()) setTheme(saved);
    }, [settings.data?.theme, setTheme]);
    const location = useLocation();
    const mainRef = useRef<HTMLElement>(null);
    const feature = featureOf(location.pathname);
    /** Conversations fill the window: a scene below them would push the message box off screen. */
    const fullHeight = /^\/app\/(chat|roleplay\/.)/.test(location.pathname);

    // Move focus to the page on navigation for screen-reader and keyboard users.
    useEffect(() => {
        mainRef.current?.focus({ preventScroll: true });
        window.scrollTo({ top: 0 });
    }, [location.pathname]);

    return (
        <div className="min-h-dvh">
            <a href="#main" className="sr-only z-50 rounded-md bg-surface focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:px-3 focus:py-2">
                Bỏ qua tới nội dung
            </a>

            {/* Desktop sidebar */}
            <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-border bg-surface lg:flex">
                <div className="flex h-16 items-center px-5">
                    <Logo to="/app" />
                </div>
                <SeasonLights />
                <div className="min-h-0 flex-1">
                    <NavContent />
                </div>
            </aside>

            {/* Mobile top bar */}
            <header className="sticky top-0 z-20 bg-surface/95 backdrop-blur lg:hidden">
                <div className="flex h-14 items-center justify-between px-2">
                    <Button variant="ghost" size="icon" onClick={() => setDrawer(true)} aria-label="Mở menu">
                        <Menu className="h-5 w-5" />
                    </Button>
                    <Logo to="/app" />
                    <div className="flex items-center">
                        <Button variant="ghost" size="icon" onClick={() => setPalette(true)} aria-label="Tìm nhanh">
                            <Search className="h-5 w-5" />
                        </Button>
                        <FestiveMenu />
                        <ThemeToggle />
                    </div>
                </div>
                <SeasonLights />
            </header>
            <CommandPalette open={palette} setOpen={setPalette} />
            <MobileDrawer open={drawer} onClose={() => setDrawer(false)} />

            <div className="lg:pl-64">
                <TopBar onSearch={() => setPalette(true)} />
                <main id="main" ref={mainRef} tabIndex={-1} data-feature={feature} className="feature-wash relative flex min-h-[calc(100dvh-5rem)] flex-col justify-between pb-16 outline-none lg:pb-0">
                    <div className="page-enter mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
                        <Suspense fallback={<FullPageSpinner />}>
                            <FeatureContext value={feature}>
                                <Outlet />
                            </FeatureContext>
                        </Suspense>
                    </div>
                    {!fullHeight && <SeasonFooterScene />}
                </main>
            </div>

            {/* Mobile bottom tabs */}
            <nav
                aria-label="Điều hướng nhanh"
                className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-5 border-t border-border bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden"
            >
                {MOBILE_TABS.map((item) => (
                    <NavLink
                        key={item.to}
                        to={item.to}
                        end={item.end}
                        data-feature={featureOf(item.to)}
                        className={({ isActive }) =>
                            cn(
                                'flex flex-col items-center gap-0.5 py-2 text-[11px] font-medium transition-colors duration-150',
                                isActive ? 'text-primary' : 'text-muted hover:text-fg',
                            )
                        }
                    >
                        <item.icon className="h-5 w-5" strokeWidth={1.85} aria-hidden />
                        {item.label}
                    </NavLink>
                ))}
                <button type="button" onClick={() => setDrawer(true)} className="flex flex-col items-center gap-0.5 py-2 text-[11px] font-medium text-muted hover:text-fg">
                    <MoreHorizontal className="h-5 w-5" strokeWidth={1.85} aria-hidden />
                    Thêm
                </button>
            </nav>
        </div>
    );
}
