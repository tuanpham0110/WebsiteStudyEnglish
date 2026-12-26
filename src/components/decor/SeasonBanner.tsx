import { useState } from 'react';
import { X } from 'lucide-react';
import { Button, ButtonLink } from '@/components/ui/button';
import { currentTet, seasonOf, tetMessage, type Season, type SeasonMessage } from '@/lib/season';
import { useFestive } from '@/providers/FestiveProvider';
import { ChristmasTree, GiftIcon, TwinkleStars } from './Festive';
import { EnvelopeIcon, PeachTree } from './TetArt';

const DAY = 86_400_000;

function christmasMessage(now: Date): SeasonMessage {
    const today = new Date(now.getFullYear(), 11, now.getDate());
    const christmas = new Date(now.getFullYear(), 11, 25);
    const days = Math.round((christmas.getTime() - today.getTime()) / DAY);
    if (days > 1) return { eyebrow: 'Đếm ngược Giáng sinh', title: `Còn ${days} ngày nữa là Giáng sinh`, text: 'Mỗi ngày luyện một chút — món quà cho chính bạn trong mùa lễ này.' };
    if (days === 1) return { eyebrow: null, title: 'Đêm nay là đêm Giáng sinh', text: 'Chúc bạn một đêm an lành. Một bài ôn từ ngắn trước khi đón lễ nhé?' };
    return { eyebrow: null, title: 'Giáng sinh vui vẻ!', text: 'Merry Christmas! Thử nói lời chúc bằng tiếng Anh với AI trong mục Luyện nói.' };
}

/** Message for the season on screen; null when that holiday is not near (theme picked by hand). */
export function seasonMessage(season: Season, now = new Date()): SeasonMessage | null {
    if (season === 'none' || seasonOf(now) !== season) return null;
    if (season === 'christmas') return christmasMessage(now);
    const tet = currentTet(now);
    return tet && tetMessage(tet);
}

/** Closing the countdown does not hide the greeting once Tết arrives. */
function dismissKey(season: Season, now: Date) {
    if (season === 'christmas') return `englishai.xmas-banner.${now.getFullYear()}`;
    const tet = currentTet(now);
    return `englishai.tet-banner.${tet?.year}.${tet && tet.days > 0 ? 'before' : 'tet'}`;
}

export function SeasonBanner() {
    const { season } = useFestive();
    // A new season is a new banner, with its own "hidden" state.
    return <Banner key={season} season={season} />;
}

function Banner({ season }: { season: Season }) {
    const [now] = useState(() => new Date());
    const message = seasonMessage(season, now);
    const tet = season === 'tet';
    const [hidden, setHidden] = useState(() => {
        try {
            return localStorage.getItem(dismissKey(season, now)) === 'hidden';
        } catch {
            return false;
        }
    });
    if (!message || hidden) return null;

    const close = () => {
        setHidden(true);
        try {
            localStorage.setItem(dismissKey(season, now), 'hidden');
        } catch {
            /* ignore */
        }
    };

    return (
        <section
            aria-label={tet ? 'Lời chúc Tết' : 'Lời chúc mùa Giáng sinh'}
            className="relative mb-6 overflow-hidden rounded-xl border border-border bg-surface shadow-card"
        >
            <div className="absolute inset-y-0 left-0 w-1.5 bg-gradient-to-b from-primary via-accent to-pine" aria-hidden />
            <TwinkleStars className="hidden opacity-60 sm:block" />
            <div className="relative flex items-center gap-4 py-4 pr-12 pl-6 sm:gap-6">
                {tet ? <PeachTree className="h-24 w-auto shrink-0 sm:h-28" /> : <ChristmasTree className="h-20 w-auto shrink-0 sm:h-24" />}
                <div className="min-w-0 flex-1">
                    {message.eyebrow && <p className="tabular mb-0.5 text-xs font-semibold tracking-wide text-accent-text uppercase">{message.eyebrow}</p>}
                    <h2 className="text-[19px] leading-snug font-bold text-fg">{message.title}</h2>
                    <p className="mt-1 text-sm text-fg-2">{message.text}</p>
                    {tet && (
                        <ButtonLink to="/app/tet" size="sm" className="mt-3">
                            Vào Góc Tết
                        </ButtonLink>
                    )}
                </div>
                {tet ? (
                    <EnvelopeIcon className="festive-bounce hidden h-16 w-12 shrink-0 md:block" />
                ) : (
                    <GiftIcon className="festive-bounce hidden h-12 w-12 shrink-0 text-primary md:block" />
                )}
            </div>
            <Button variant="ghost" size="icon-sm" onClick={close} aria-label="Ẩn lời chúc" className="absolute top-2 right-2">
                <X className="h-4 w-4" />
            </Button>
        </section>
    );
}
