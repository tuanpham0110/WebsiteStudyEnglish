import { useState } from 'react';
import { X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ChristmasTree, GiftIcon, TwinkleStars } from './Festive';

const DAY = 86_400_000;

/** Message for the season, in the visitor's local time. December only. */
export function seasonMessage(now = new Date()): { title: string; text: string; days: number | null } | null {
    if (now.getMonth() !== 11) return null;
    const today = new Date(now.getFullYear(), 11, now.getDate());
    const christmas = new Date(now.getFullYear(), 11, 25);
    const days = Math.round((christmas.getTime() - today.getTime()) / DAY);
    if (days > 1) return { title: `Còn ${days} ngày nữa là Giáng sinh`, text: 'Mỗi ngày luyện một chút — món quà cho chính bạn trong mùa lễ này.', days };
    if (days === 1) return { title: 'Đêm nay là đêm Giáng sinh', text: 'Chúc bạn một đêm an lành. Một bài ôn từ ngắn trước khi đón lễ nhé?', days };
    if (days === 0) return { title: 'Giáng sinh vui vẻ!', text: 'Merry Christmas! Thử nói lời chúc bằng tiếng Anh với AI trong mục Luyện nói.', days };
    return { title: 'Chúc mừng năm mới sắp đến', text: 'Happy New Year! Đặt mục tiêu học tiếng Anh cho năm mới trong phần Cài đặt.', days: null };
}

const dismissKey = (year: number) => `englishai.xmas-banner.${year}`;

export function ChristmasBanner() {
    const now = new Date();
    const message = seasonMessage(now);
    const [hidden, setHidden] = useState(() => {
        try {
            return localStorage.getItem(dismissKey(now.getFullYear())) === 'hidden';
        } catch {
            return false;
        }
    });
    if (!message || hidden) return null;

    const close = () => {
        setHidden(true);
        try {
            localStorage.setItem(dismissKey(now.getFullYear()), 'hidden');
        } catch {
            /* ignore */
        }
    };

    return (
        <section
            aria-label="Lời chúc mùa Giáng sinh"
            className="relative mb-6 overflow-hidden rounded-xl border border-border bg-surface shadow-card"
        >
            <div className="absolute inset-y-0 left-0 w-1.5 bg-gradient-to-b from-primary via-accent to-pine" aria-hidden />
            <TwinkleStars className="hidden opacity-60 sm:block" />
            <div className="relative flex items-center gap-4 py-4 pr-12 pl-6 sm:gap-6">
                <ChristmasTree className="h-20 w-auto shrink-0 sm:h-24" />
                <div className="min-w-0 flex-1">
                    {message.days !== null && message.days > 1 && (
                        <p className="tabular mb-0.5 text-xs font-semibold tracking-wide text-accent-text uppercase">
                            Đếm ngược Giáng sinh
                        </p>
                    )}
                    <h2 className="text-[19px] leading-snug font-bold text-fg">{message.title}</h2>
                    <p className="mt-1 text-sm text-fg-2">{message.text}</p>
                </div>
                <GiftIcon className="festive-bounce hidden h-12 w-12 shrink-0 text-primary md:block" />
            </div>
            <Button variant="ghost" size="icon-sm" onClick={close} aria-label="Ẩn lời chúc Giáng sinh" className="absolute top-2 right-2">
                <X className="h-4 w-4" />
            </Button>
        </section>
    );
}
