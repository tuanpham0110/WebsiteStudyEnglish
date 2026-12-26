import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { AudioLines, BookA, BookOpenText, Drama, Headphones, Keyboard, Search, SpellCheck, type LucideIcon } from 'lucide-react';
import { ROLEPLAY_SCENARIOS } from '@shared/roleplay';
import { Button } from '@/components/ui/button';
import type { LessonKind } from '@/features/lessons/api';
import { useCatalogSearch } from '@/features/vocabulary/api';
import { useProfile } from '@/hooks/useUserData';
import { errorMessage } from '@/lib/api';
import { cn } from '@/lib/cn';
import { searchItems } from '@/lib/search';
import { db, unwrap } from '@/lib/supabase';
import { ADMIN_ITEM, NAV_SECTIONS, TET_ITEM } from './nav';

type Item = { id: string; to: string; label: string; hint?: string; keywords?: string; icon: LucideIcon };

/** English names, so "grammar" finds "Ngữ pháp". */
const KEYWORDS: Record<string, string> = {
    '/app': 'dashboard home trang chủ',
    '/app/course': 'course beginner khóa học người mới bắt đầu mất gốc',
    '/app/today': 'today daily lesson',
    '/app/chat': 'chat tutor trò chuyện',
    '/app/speaking': 'speaking voice',
    '/app/roleplay': 'roleplay tình huống',
    '/app/vocabulary': 'vocabulary dictionary từ điển tra từ',
    '/app/grammar': 'grammar',
    '/app/listening': 'listening luyện nghe',
    '/app/reading': 'reading luyện đọc',
    '/app/writing': 'writing luyện viết',
    '/app/pronunciation': 'pronunciation',
    '/app/progress': 'progress thống kê',
    '/app/mistakes': 'mistakes ôn lỗi',
    '/app/community': 'community leaderboard friends bạn bè bảng xếp hạng',
    '/app/pro': 'pro upgrade nâng cấp thanh toán',
    '/app/profile': 'profile tài khoản',
    '/app/settings': 'settings giao diện nhắc học',
};

const LESSON: Record<LessonKind, { path: string; icon: LucideIcon; label: string }> = {
    grammar: { path: '/app/grammar', icon: SpellCheck, label: 'Ngữ pháp' },
    reading: { path: '/app/reading', icon: BookOpenText, label: 'Đọc' },
    listening: { path: '/app/listening', icon: Headphones, label: 'Nghe' },
    pronunciation: { path: '/app/pronunciation', icon: AudioLines, label: 'Phát âm' },
};

const PAGES: Item[] = [
    ...NAV_SECTIONS.flatMap((s) => s.items).map((i) => ({ id: i.to, to: i.to, label: i.label, icon: i.icon, keywords: KEYWORDS[i.to] })),
    { id: 'review', to: '/app/vocabulary?tab=review', label: 'Ôn từ đến hạn', icon: BookA, keywords: 'review flashcard ôn tập' },
    { id: 'typing', to: '/app/vocabulary?tab=typing', label: 'Luyện gõ từ', icon: Keyboard, keywords: 'typing spelling chính tả' },
    { id: 'irregular', to: '/app/grammar/irregular-verbs', label: 'Động từ bất quy tắc', icon: SpellCheck, keywords: 'irregular verbs v2 v3 quá khứ' },
    { id: 'quiz', to: '/app/vocabulary?tab=quiz', label: 'Quiz từ vựng', icon: BookA, keywords: 'quiz trắc nghiệm' },
    { id: TET_ITEM.to, to: TET_ITEM.to, label: TET_ITEM.label, icon: TET_ITEM.icon, keywords: 'tet lunar new year lì xì thiệp' },
];
const SCENARIOS: Item[] = ROLEPLAY_SCENARIOS.map((s) => ({ id: `s-${s.id}`, to: `/app/roleplay/${s.id}`, label: s.titleVi, hint: 'Nhập vai', keywords: `${s.title} ${s.category}`, icon: Drama }));

/** Titles only: lesson content is loaded when a lesson is opened. */
function useLessonTitles(enabled: boolean) {
    return useQuery({
        queryKey: ['lesson-titles'],
        enabled,
        staleTime: 10 * 60_000,
        queryFn: async () =>
            unwrap(await db().from('lessons').select('id, kind, level, title, title_vi').eq('is_published', true).order('level').order('sort_order')) as { id: string; kind: LessonKind; level: string; title: string; title_vi: string | null }[],
    });
}

function Palette({ onClose }: { onClose: () => void }) {
    const navigate = useNavigate();
    const listId = useId();
    const list = useRef<HTMLDivElement>(null);
    const [query, setQuery] = useState('');
    const [term, setTerm] = useState('');
    const [active, setActive] = useState(0);
    const isAdmin = useProfile().data?.role === 'admin';
    const lessons = useLessonTitles(true);
    useEffect(() => {
        const timer = setTimeout(() => setTerm(query.trim()), 250);
        return () => clearTimeout(timer);
    }, [query]);
    const words = useCatalogSearch(term.length >= 2 ? term : '');
    const typed = query.trim();

    const groups = useMemo(() => {
        const pages = isAdmin ? [...PAGES, { id: ADMIN_ITEM.to, to: ADMIN_ITEM.to, label: ADMIN_ITEM.label, icon: ADMIN_ITEM.icon, keywords: 'admin' }] : PAGES;
        if (!typed) return [{ title: 'Trang', items: pages.slice(0, 8) }];
        const lessonItems: Item[] = (lessons.data ?? []).filter((l) => l.kind in LESSON).map((l) => {
            const kind = LESSON[l.kind];
            return {
                id: `l-${l.id}`,
                // Pronunciation has a single page for all its sentences.
                to: l.kind === 'pronunciation' ? kind.path : `${kind.path}/${l.id}`,
                label: l.title_vi ?? l.title,
                hint: `${kind.label} · ${l.level}`,
                keywords: l.title,
                icon: kind.icon,
            };
        });
        // Results of an older search are not shown for new text.
        const wordItems: Item[] = (term === typed ? words.data ?? [] : []).map((w) => ({ id: `w-${w.id}`, to: `/app/vocabulary?q=${encodeURIComponent(w.word)}`, label: w.word, hint: w.meaning_vi, icon: BookA }));
        return [
            { title: 'Trang', items: searchItems(pages, typed, 5) },
            { title: 'Bài học', items: searchItems(lessonItems, typed, 5) },
            { title: 'Tình huống nhập vai', items: searchItems(SCENARIOS, typed, 4) },
            { title: 'Từ vựng', items: wordItems },
        ].filter((g) => g.items.length > 0);
    }, [isAdmin, typed, term, lessons.data, words.data]);
    const flat = groups.flatMap((g) => g.items);
    const current = Math.min(active, flat.length - 1);
    const loading = typed.length >= 2 && (term !== typed || words.isFetching);
    const failed = words.isError || lessons.isError;

    useEffect(() => {
        list.current?.querySelector('[aria-selected="true"]')?.scrollIntoView?.({ block: 'nearest' });
    }, [current, groups]);

    const open = (item: Item | undefined) => {
        if (!item) return;
        onClose();
        void navigate(item.to);
    };

    return (
        <div className="flex max-h-[70dvh] flex-col">
            <div className="flex items-center gap-3 border-b border-border px-4">
                <Search className="h-4 w-4 shrink-0 text-muted" aria-hidden />
                <input
                    autoFocus
                    role="combobox"
                    aria-expanded
                    aria-controls={listId}
                    aria-activedescendant={flat[current] ? `${listId}-${current}` : undefined}
                    aria-label="Tìm trang, bài học hoặc từ vựng"
                    autoComplete="off"
                    spellCheck={false}
                    value={query}
                    placeholder="Tìm trang, bài học, từ vựng…"
                    onChange={(e) => {
                        setQuery(e.target.value);
                        setActive(0);
                    }}
                    onKeyDown={(e) => {
                        // Enter and arrows belong to the input method while composing Vietnamese.
                        if (e.nativeEvent.isComposing) return;
                        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
                            e.preventDefault();
                            if (flat.length) setActive((current + (e.key === 'ArrowDown' ? 1 : flat.length - 1)) % flat.length);
                        } else if (e.key === 'Enter') {
                            e.preventDefault();
                            open(flat[current]);
                        }
                    }}
                    className="h-12 min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted"
                />
                <Button variant="ghost" size="sm" onClick={onClose}>Đóng</Button>
            </div>
            <div ref={list} id={listId} role="listbox" aria-label="Kết quả" className="scrollbar-thin min-h-0 flex-1 overflow-y-auto p-2">
                {groups.map((group, g) => {
                    const start = groups.slice(0, g).reduce((n, x) => n + x.items.length, 0);
                    return (
                        <div key={group.title} role="group" aria-label={group.title}>
                            <p className="px-3 pt-2 pb-1 text-xs font-semibold text-muted" aria-hidden>{group.title}</p>
                            {group.items.map((item, i) => (
                                <div
                                    key={item.id}
                                    id={`${listId}-${start + i}`}
                                    role="option"
                                    aria-selected={start + i === current}
                                    onMouseMove={() => setActive(start + i)}
                                    onClick={() => open(item)}
                                    className={cn('flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2 text-sm', start + i === current && 'bg-pine-soft text-pine')}
                                >
                                    <item.icon className="h-4 w-4 shrink-0" aria-hidden />
                                    <span className="truncate font-medium">{item.label}</span>
                                    {item.hint && <span className="ml-auto max-w-[50%] truncate text-xs text-muted">{item.hint}</span>}
                                </div>
                            ))}
                        </div>
                    );
                })}
            </div>
            <p role="status" className="border-t border-border px-4 py-2 text-xs text-muted">
                {failed ? `Chưa tải được một phần kết quả: ${errorMessage(words.error ?? lessons.error)}` : loading ? 'Đang tìm từ vựng…' : flat.length === 0 ? `Không có kết quả cho “${typed}”.` : '↑ ↓ để chọn, Enter để mở, Esc để đóng'}
            </p>
        </div>
    );
}

/** Ctrl/⌘+K anywhere in the app. */
export function CommandPalette({ open, setOpen }: { open: boolean; setOpen: (open: boolean) => void }) {
    const ref = useRef<HTMLDialogElement>(null);
    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            if (!(e.ctrlKey || e.metaKey) || e.altKey || e.shiftKey || e.key.toLowerCase() !== 'k') return;
            e.preventDefault();
            // Not on top of another dialog (a form there may have unsaved text).
            if (!open && document.querySelector('dialog[open]')) return;
            setOpen(!open);
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [open, setOpen]);
    useEffect(() => {
        const dialog = ref.current;
        if (!dialog) return;
        if (open && !dialog.open) dialog.showModal?.();
        if (!open && dialog.open) dialog.close?.();
    }, [open]);

    return (
        <dialog
            ref={ref}
            aria-label="Tìm nhanh"
            onClose={() => setOpen(false)}
            onClick={(e) => e.target === ref.current && setOpen(false)}
            className="mx-auto mt-[10dvh] mb-auto w-[calc(100%-2rem)] max-w-xl overflow-hidden rounded-xl border border-border bg-surface p-0 text-fg shadow-xl backdrop:bg-black/40"
        >
            {open && <Palette onClose={() => setOpen(false)} />}
        </dialog>
    );
}
