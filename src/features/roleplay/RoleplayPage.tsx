import { useState } from 'react';
import { BedDouble, BookA, Target, BriefcaseBusiness, Code2, Drama, GraduationCap, Map as MapIcon, MessageSquareText, Mic, PlaneTakeoff, Presentation, Flower2, UserCheck, Users, UtensilsCrossed, type LucideIcon } from 'lucide-react';
import { ROLEPLAY_SCENARIOS, type RoleplayScenario } from '@shared/roleplay';
import { ButtonLink } from '@/components/ui/button';
import { Card, PageHeader } from '@/components/ui/card';
import { Dialog } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/feedback';
import { Avatar, Block, Stage } from '@/components/common/study';
import { LevelBadge } from '@/components/common/LevelTile';
import { useLearnerContext } from '@/hooks/useUserData';

const CATEGORY_ICON: Record<string, LucideIcon> = {
    'Nhà hàng': UtensilsCrossed,
    'Sân bay': PlaneTakeoff,
    'Khách sạn': BedDouble,
    'Du lịch': MapIcon,
    'Phỏng vấn': UserCheck,
    'Trường học': GraduationCap,
    'Công việc': BriefcaseBusiness,
    'Giao tiếp hằng ngày': Users,
    'Công nghệ & phần mềm': Code2,
    'Thuyết trình': Presentation,
    'Văn hóa': Flower2,
};

export default function RoleplayPage() {
    const learner = useLearnerContext();
    const [open, setOpen] = useState<RoleplayScenario | null>(null);

    return (
        <div>
            <PageHeader title="Nhập vai" description="Luyện giao tiếp trong tình huống thực tế. AI giữ đúng vai và chủ động dẫn dắt hội thoại." />
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {ROLEPLAY_SCENARIOS.map((s, i) => {
                    const Icon = CATEGORY_ICON[s.category] ?? Drama;
                    const fits = s.levels.includes(learner.level);
                    return (
                        <button key={s.id} type="button" onClick={() => setOpen(s)} className="group text-left">
                            <Card interactive data-tone={(i % 8) + 1} className="flex h-full flex-col overflow-hidden group-hover:border-primary">
                                <div className="tone-cover relative flex h-20 items-center justify-between overflow-hidden px-4">
                                    <span aria-hidden className="absolute -right-6 -bottom-10 h-28 w-28 rounded-full bg-white/15" />
                                    <span aria-hidden className="absolute -top-8 right-14 h-16 w-16 rounded-full bg-white/10" />
                                    <p className="max-w-[62%] font-bold">{s.category}</p>
                                    <Icon className="relative h-11 w-11 transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-6" strokeWidth={1.7} aria-hidden />
                                </div>
                                <div className="flex-1 p-4">
                                <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
                                    {s.levels.map((l) => (
                                        <LevelBadge key={l} level={l} />
                                    ))}
                                    {fits && <Badge tone="success">Hợp với bạn</Badge>}
                                </div>
                                <p className="text-base font-bold">{s.titleVi}</p>
                                <p className="text-sm text-muted">{s.title}</p>
                                <p className="mt-2 line-clamp-2 text-sm text-fg-2">{s.settingVi}</p>
                                </div>
                            </Card>
                        </button>
                    );
                })}
            </div>

            <Dialog open={open !== null} onClose={() => setOpen(null)} title={open?.titleVi} description={open?.title} className="max-w-3xl">
                {open && (
                    <div className="space-y-4 text-base">
                        <Stage className="py-5">
                            <p className="text-lg leading-snug font-semibold">{open.settingVi}</p>
                        </Stage>
                        <div className="grid gap-3 sm:grid-cols-2">
                            {[
                                { label: 'AI đóng vai', who: open.aiRole, tone: 2 as const },
                                { label: 'Bạn đóng vai', who: open.userRole, tone: 7 as const },
                            ].map((r) => (
                                <div key={r.label} data-tone={r.tone} className="tone-block flex items-center gap-3 rounded-2xl p-3">
                                    <Avatar name={r.label} tone={r.tone} />
                                    <div>
                                        <p className="tone-ink text-sm font-bold">{r.label}</p>
                                        <p className="font-semibold">{r.who}</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                        <div className="grid gap-3 sm:grid-cols-2">
                        <Block tone={3} icon={<Target />} title="Mục tiêu">
                            <ul className="list-disc space-y-1 pl-5">
                                {open.goals.map((g) => (
                                    <li key={g}>{g}</li>
                                ))}
                            </ul>
                        </Block>
                        <Block tone={5} icon={<BookA />} title="Từ vựng gợi ý">
                            <ul className="flex flex-wrap gap-2">
                                {open.vocabulary.map((v) => (
                                    <li key={v.word} className="rounded-xl bg-surface px-3 py-1.5">
                                        <span className="tone-ink font-extrabold">{v.word}</span> <span className="text-fg-2">{v.vi}</span>
                                    </li>
                                ))}
                            </ul>
                        </Block>
                        </div>
                        <div className="flex flex-col gap-2 pt-2 sm:flex-row">
                            <ButtonLink to={`/app/roleplay/${open.id}`} className="flex-1">
                                <MessageSquareText className="h-4 w-4" aria-hidden /> Luyện bằng chat
                            </ButtonLink>
                            <ButtonLink to={`/app/speaking?scenario=${open.id}`} variant="outline" className="flex-1">
                                <Mic className="h-4 w-4" aria-hidden /> Luyện bằng giọng nói
                            </ButtonLink>
                        </div>
                    </div>
                )}
            </Dialog>
        </div>
    );
}
