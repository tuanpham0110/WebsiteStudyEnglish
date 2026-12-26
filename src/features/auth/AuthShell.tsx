import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { BookA, MessageSquareText, Mic } from 'lucide-react';
import { Logo } from '@/components/layout/Logo';
import { ThemeToggle } from '@/components/layout/ThemeToggle';
import { FestiveMenu, Garland, HangingOrnaments, SeasonLights } from '@/components/decor/Festive';
import { TetScene } from '@/components/decor/TetScene';
import { WinterScene } from '@/components/decor/WinterScene';
import { SEASON_COPY } from '@/lib/season';
import { useFestive } from '@/providers/FestiveProvider';
import { cn } from '@/lib/cn';
import { ConfigMissing } from '@/components/layout/ConfigMissing';
import { isSupabaseConfigured } from '@/lib/env';

const PERKS = [
    { icon: MessageSquareText, text: 'Trò chuyện với AI, được sửa lỗi ngay trong từng câu.' },
    { icon: Mic, text: 'Luyện nói bằng giọng nói realtime, có báo cáo sau buổi học.' },
    { icon: BookA, text: 'Ôn từ vựng đúng lúc sắp quên với thuật toán FSRS.' },
];

/** The illustration of the season, or a plain gradient out of season. */
function Scene({ className, compact }: { className?: string; compact?: boolean }) {
    const { season } = useFestive();
    if (season === 'tet') return <TetScene className={className} compact={compact} />;
    if (season === 'christmas') return <WinterScene className={className} compact={compact} />;
    return <div aria-hidden className={cn('bg-gradient-to-br from-red-950 via-red-900 to-emerald-950', className)} />;
}

/** Shared frame for sign-in, sign-up and password pages: seasonal illustration + form. */
export function AuthShell({ title, description, children, footer }: { title: string; description?: ReactNode; children: ReactNode; footer?: ReactNode }) {
    const { season } = useFestive();
    const copy = SEASON_COPY[season];
    return (
        <div className="relative min-h-dvh lg:grid lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
            {/* Illustrated panel (desktop) */}
            <aside className="sticky top-0 hidden h-dvh overflow-hidden lg:block">
                <Scene className="absolute inset-0" />
                <div className="relative z-10 flex h-full flex-col p-10 text-white [text-shadow:0_1px_12px_rgb(10_15_38/0.65)]">
                    <Logo tone="light" />
                    <div className="mt-14 max-w-md">
                        <p className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold tracking-wide uppercase ring-1 ring-white/25 backdrop-blur-sm">
                            {copy.badge}
                        </p>
                        <h2 className="mt-4 text-[34px] leading-tight font-bold tracking-[-0.02em]">{copy.headline}.</h2>
                        <ul className="mt-6 space-y-3">
                            {PERKS.map(({ icon: Icon, text }) => (
                                <li key={text} className="flex items-start gap-3 text-[15px]">
                                    <span className="mt-0.5 rounded-lg bg-white/15 p-1.5 ring-1 ring-white/20 backdrop-blur-sm">
                                        <Icon className="h-4 w-4" aria-hidden />
                                    </span>
                                    {text}
                                </li>
                            ))}
                        </ul>
                    </div>
                </div>
            </aside>

            <div className="relative flex min-h-dvh flex-col">
                <header className="relative z-10 flex h-16 items-center justify-between bg-surface/80 px-4 backdrop-blur sm:px-6">
                    <Logo className="lg:invisible" />
                    <div className="flex items-center">
                        <FestiveMenu />
                        <ThemeToggle />
                    </div>
                </header>
                <SeasonLights />
                {/* Illustrated banner (mobile) */}
                <div className="relative lg:hidden">
                    <Scene compact className={season === 'none' ? 'h-32' : 'h-60 sm:h-72'} />
                    <p className="absolute inset-x-4 top-4 mx-auto w-fit rounded-full bg-slate-950/60 px-4 py-1.5 text-center text-sm font-semibold text-white ring-1 ring-white/20 backdrop-blur-sm">
                        {copy.headline}
                    </p>
                </div>
                <main id="main" className="relative flex flex-1 items-start justify-center px-4 pb-16 lg:items-center lg:pt-0">
                    <HangingOrnaments className="hidden lg:block" />
                    {!isSupabaseConfigured ? (
                        <div className="pt-8">
                            <ConfigMissing />
                        </div>
                    ) : (
                        <div className="relative -mt-12 w-full max-w-md lg:mt-0">
                            <div className="overflow-hidden rounded-xl border border-border bg-surface shadow-card-hover">
                                {season !== 'none' && <Garland />}
                                <div className="p-6 sm:p-8">
                                    <h1 className="text-[26px] leading-tight font-bold tracking-[-0.02em]">{title}</h1>
                                    {description && <p className="mt-1.5 text-sm text-muted">{description}</p>}
                                    <div className="mt-6">{children}</div>
                                </div>
                            </div>
                            {footer && <div className="mt-4 rounded-lg bg-surface/85 px-3 py-2 text-center text-sm text-fg-2 backdrop-blur">{footer}</div>}
                            <p className="mt-4 text-center text-xs text-fg-2">
                                <Link to="/privacy" className="hover:text-fg">
                                    Quyền riêng tư
                                </Link>{' '}
                                ·{' '}
                                <Link to="/terms" className="hover:text-fg">
                                    Điều khoản
                                </Link>
                            </p>
                        </div>
                    )}
                </main>
            </div>
        </div>
    );
}

/** Map Supabase Auth error messages to Vietnamese. */
export function authErrorMessage(message: string | undefined): string {
    const m = (message ?? '').toLowerCase();
    if (m.includes('invalid login credentials')) return 'Email hoặc mật khẩu không đúng.';
    if (m.includes('email not confirmed')) return 'Email chưa được xác minh. Hãy mở thư xác minh trong hộp thư của bạn.';
    if (m.includes('user already registered') || m.includes('already been registered')) return 'Email này đã được đăng ký. Hãy đăng nhập.';
    if (m.includes('password should be') || m.includes('weak password')) return 'Mật khẩu chưa đủ mạnh. Dùng ít nhất 8 ký tự gồm chữ và số.';
    if (m.includes('rate limit') || m.includes('too many') || m.includes('security purposes')) {
        return 'Bạn thao tác quá nhiều lần. Vui lòng đợi một lúc rồi thử lại.';
    }
    if (m.includes('email address') && m.includes('invalid')) return 'Địa chỉ email không hợp lệ.';
    if (m.includes('not authorized') || m.includes('email address not authorized')) {
        return 'Máy chủ chưa cấu hình dịch vụ gửi email (SMTP) cho địa chỉ này. Liên hệ quản trị viên.';
    }
    if (m.includes('failed to fetch') || m.includes('network')) return 'Không kết nối được máy chủ xác thực. Kiểm tra mạng.';
    return message || 'Đã có lỗi xảy ra.';
}
