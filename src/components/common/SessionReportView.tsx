import { BookmarkPlus, CheckCircle2, ClipboardCheck, Lightbulb, MessageSquareQuote, Target, Wand2 } from 'lucide-react';
import type { SessionReport } from '@shared/schemas';
import { Card, CardBody, CardHeader } from '@/components/ui/card';
import { Alert } from '@/components/ui/feedback';
import { FeatureArt } from '@/components/decor/FeatureArt';
import { Block, Contrast, Stage } from './study';
import { SpeakButton } from './SpeakButton';

export function SessionReportView({ report, onSaveWord }: { report: SessionReport; onSaveWord?: (w: { word: string; meaningVi: string; example: string }) => void }) {
    return (
        <Card className="animate-fade-in">
            <CardHeader icon={<ClipboardCheck className="h-5 w-5" />} title="Báo cáo sau buổi học" description={`Dựa trên ${report.basedOnTurns} lượt nói/viết của bạn.`} />
            <CardBody className="space-y-6">
                <Stage>
                    <FeatureArt feature="speaking" className="mx-auto mb-3 h-20" />
                    <p className="text-lg leading-relaxed font-semibold sm:text-xl">{report.summary}</p>
                </Stage>

                {report.strengths.length > 0 && (
                    <Block tone={3} icon={<CheckCircle2 />} title="Điểm tốt">
                        <ul className="list-disc space-y-1.5 pl-5 text-base text-fg">
                            {report.strengths.map((s, i) => (
                                <li key={`${i}-${s}`}>{s}</li>
                            ))}
                        </ul>
                    </Block>
                )}

                {report.goodSentences.length > 0 && (
                    <Block tone={6} icon={<MessageSquareQuote />} title="Câu bạn diễn đạt tốt">
                        <ul className="space-y-1.5">
                            {report.goodSentences.map((s, i) => (
                                <li key={`${i}-${s}`} className="rounded-xl bg-surface px-4 py-3 text-lg font-semibold text-fg">
                                    “{s}”
                                </li>
                            ))}
                        </ul>
                    </Block>
                )}

                {report.grammarIssues.length > 0 && (
                    <Block tone={1} icon={<Wand2 />} title="Lỗi ngữ pháp cần chú ý">
                        <ul className="space-y-3">
                            {report.grammarIssues.map((g, i) => (
                                <li key={i}>
                                    <Contrast wrong={g.original} right={g.corrected} note={g.explanation} />
                                </li>
                            ))}
                        </ul>
                    </Block>
                )}

                {report.naturalAlternatives.length > 0 && (
                    <Block tone={5} icon={<Lightbulb />} title="Cách nói tự nhiên hơn">
                        <ul className="space-y-3 text-base">
                            {report.naturalAlternatives.map((a, i) => (
                                <li key={i} className="rounded-xl bg-surface p-4">
                                    <p className="text-muted">{a.original}</p>
                                    <p className="mt-1 text-lg font-bold text-fg">→ {a.better}</p>
                                </li>
                            ))}
                        </ul>
                    </Block>
                )}

                {report.newVocabulary.length > 0 && (
                    <Block tone={2} icon={<BookmarkPlus />} title="Từ vựng mới">
                        <ul className="grid gap-2 sm:grid-cols-2">
                            {report.newVocabulary.map((v) => (
                                <li key={v.word} className="rounded-xl bg-surface p-4 text-base">
                                    <div className="flex items-start justify-between gap-2">
                                        <div>
                                            <p className="tone-ink text-lg font-extrabold">{v.word}</p>
                                            <p className="text-fg-2">{v.meaningVi}</p>
                                        </div>
                                        <div className="flex shrink-0 items-center gap-1">
                                            <SpeakButton text={v.word} />
                                            {onSaveWord && (
                                                <button
                                                    type="button"
                                                    onClick={() => onSaveWord(v)}
                                                    className="rounded-lg bg-primary px-3 py-1.5 text-sm font-bold text-primary-fg hover:bg-primary-hover"
                                                >
                                                    Lưu
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                    {v.example && <p className="mt-1 text-[15px] text-muted italic">{v.example}</p>}
                                </li>
                            ))}
                        </ul>
                    </Block>
                )}

                {report.nextGoals.length > 0 && (
                    <Block tone={4} icon={<Target />} title="Mục tiêu luyện tập tiếp theo">
                        <ul className="list-disc space-y-1.5 pl-5 text-base text-fg">
                            {report.nextGoals.map((g, i) => (
                                <li key={`${i}-${g}`}>{g}</li>
                            ))}
                        </ul>
                    </Block>
                )}

                <Alert tone="neutral">{report.pronunciationNote}</Alert>
            </CardBody>
        </Card>
    );
}
