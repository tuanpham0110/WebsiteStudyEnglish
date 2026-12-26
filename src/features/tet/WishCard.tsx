import { useRef, useState } from 'react';
import { Download } from 'lucide-react';
import { toast } from 'sonner';
import { Blossom, Envelope, Lantern } from '@/components/decor/TetArt';
import { CopyButton } from '@/components/common/CopyButton';
import { SpeakButton } from '@/components/common/SpeakButton';
import { Button } from '@/components/ui/button';
import { Card, CardBody, CardHeader } from '@/components/ui/card';
import { Field, Input, Textarea } from '@/components/ui/form';
import { Tabs } from '@/components/ui/tabs';
import { errorMessage } from '@/lib/api';
import { cn } from '@/lib/cn';
import type { LunarYear } from '@/lib/season';
import { svgToPng, wrapText } from './card';
import { AUDIENCES, WISHES, type Audience } from './content';

const MAX_WISH = 180;
const FONT = '"Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';

/** Choose or write a wish, then download it as a picture card. */
export function WishCard({ year }: { year: LunarYear }) {
    const [audience, setAudience] = useState<Audience>('family');
    const [text, setText] = useState(WISHES[0].en);
    const [to, setTo] = useState('');
    const [from, setFrom] = useState('');
    const [saving, setSaving] = useState(false);
    const svg = useRef<SVGSVGElement>(null);
    const lines = wrapText(text, 32);
    const size = lines.length > 5 ? 23 : 28;

    const download = async () => {
        if (!svg.current) return;
        setSaving(true);
        try {
            const url = URL.createObjectURL(await svgToPng(svg.current));
            const link = document.createElement('a');
            link.href = url;
            link.download = `thiep-tet-${year.year}.png`;
            link.click();
            setTimeout(() => URL.revokeObjectURL(url), 10_000);
        } catch (error) {
            toast.error(errorMessage(error));
        } finally {
            setSaving(false);
        }
    };

    return (
        <Card>
            <CardHeader title="Thiệp chúc Tết bằng tiếng Anh" description="Chọn một lời chúc, sửa theo ý bạn rồi tải thiệp về để gửi." />
            <CardBody className="grid gap-6 lg:grid-cols-2">
                <div>
                    <Tabs label="Gửi tới" value={audience} onChange={setAudience} className="w-fit max-w-full" items={(Object.keys(AUDIENCES) as Audience[]).map((value) => ({ value, label: AUDIENCES[value] }))} />
                    <ul className="mt-3 space-y-2">
                        {WISHES.filter((w) => w.audience === audience).map((w) => (
                            <li key={w.en} className={cn('flex items-start gap-1 rounded-lg border p-2', w.en === text ? 'border-primary bg-primary-soft' : 'border-border')}>
                                <button type="button" aria-pressed={w.en === text} onClick={() => setText(w.en)} className="min-w-0 flex-1 px-1 text-left text-sm">
                                    <span className="block font-medium">{w.en}</span>
                                    <span className="block text-muted">{w.vi}</span>
                                </button>
                                <SpeakButton text={w.en} />
                                <CopyButton text={w.en} label="Sao chép lời chúc" />
                            </li>
                        ))}
                    </ul>
                </div>
                <div className="space-y-3">
                    <svg ref={svg} viewBox="0 0 600 420" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Xem trước thiệp" className="block h-auto w-full rounded-lg shadow-card">
                        <defs>
                            <linearGradient id="wish-bg" x1="0" y1="0" x2="1" y2="1">
                                <stop offset="0" stopColor="#c8151f" />
                                <stop offset="1" stopColor="#7d0f1c" />
                            </linearGradient>
                        </defs>
                        <rect width="600" height="420" fill="url(#wish-bg)" />
                        <rect x="14" y="14" width="572" height="392" rx="10" fill="none" stroke="#f2b632" strokeWidth="2" />
                        <Lantern x={64} y={14} s={1.1} />
                        <Lantern x={536} y={14} s={1.1} />
                        <text x="300" y="66" textAnchor="middle" fontFamily={FONT} fontSize="30" fontWeight="700" fill="#ffd76a">Happy Lunar New Year</text>
                        <text x="300" y="94" textAnchor="middle" fontFamily={FONT} fontSize="17" fill="#ffe9b8">{`Xuân ${year.name} ${year.year}`}</text>
                        {to.trim() && <text x="300" y="138" textAnchor="middle" fontFamily={FONT} fontSize="20" fill="#ffe9b8">{`Dear ${to.trim()},`}</text>}
                        {lines.map((line, i) => (
                            <text key={i} x="300" y={226 + (i - (lines.length - 1) / 2) * size * 1.3} textAnchor="middle" fontFamily={FONT} fontSize={size} fontWeight="600" fill="#ffffff">
                                {line}
                            </text>
                        ))}
                        {from.trim() && <text x="300" y="352" textAnchor="middle" fontFamily={FONT} fontSize="20" fontStyle="italic" fill="#ffe9b8">{`— ${from.trim()}`}</text>}
                        <Blossom x={52} y={366} s={1.7} />
                        <Blossom x={92} y={384} s={1.1} tone="mai" rotate={20} />
                        <Blossom x={46} y={322} s={0.9} rotate={40} />
                        <Envelope x={540} y={330} s={1.4} rotate={10} />
                        <Blossom x={496} y={384} s={1.1} rotate={12} />
                    </svg>
                    <Field label="Lời chúc" hint={`${text.length}/${MAX_WISH} ký tự`}>
                        {(field) => <Textarea {...field} value={text} onChange={(e) => setText(e.target.value)} maxLength={MAX_WISH} rows={3} />}
                    </Field>
                    <div className="grid grid-cols-2 gap-3">
                        <Field label="Người nhận">
                            {(field) => <Input {...field} value={to} onChange={(e) => setTo(e.target.value)} maxLength={30} placeholder="Grandma" />}
                        </Field>
                        <Field label="Người gửi">
                            {(field) => <Input {...field} value={from} onChange={(e) => setFrom(e.target.value)} maxLength={30} placeholder="Tên bạn" />}
                        </Field>
                    </div>
                    <Button onClick={() => void download()} loading={saving} disabled={!text.trim()}>
                        {!saving && <Download className="h-4 w-4" aria-hidden />} Tải thiệp (PNG)
                    </Button>
                    <p className="text-xs text-muted">Thiệp được vẽ ngay trong trình duyệt, không gửi lên máy chủ.</p>
                </div>
            </CardBody>
        </Card>
    );
}
