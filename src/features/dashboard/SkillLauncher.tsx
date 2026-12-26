import { Link } from 'react-router';
import type { Feature } from '@/components/decor/feature';
import { FeatureArt } from '@/components/decor/FeatureArt';

const SKILLS: { feature: Feature; label: string }[] = [
    { feature: 'course', label: 'Lộ trình' },
    { feature: 'vocabulary', label: 'Từ vựng' },
    { feature: 'grammar', label: 'Ngữ pháp' },
    { feature: 'listening', label: 'Luyện nghe' },
    { feature: 'reading', label: 'Đọc hiểu' },
    { feature: 'speaking', label: 'Luyện nói' },
    { feature: 'pronunciation', label: 'Phát âm' },
    { feature: 'chat', label: 'Trò chuyện' },
    { feature: 'roleplay', label: 'Nhập vai' },
    { feature: 'writing', label: 'Luyện viết' },
];

/** Colourful doors to every skill, in the colours each section uses inside. */
export function SkillLauncher() {
    return (
        <section aria-labelledby="skills-title">
            <h2 id="skills-title" className="mb-3 text-lg font-bold text-fg">
                Hôm nay bạn muốn học gì?
            </h2>
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                {SKILLS.map(({ feature, label }) => (
                    <li key={feature}>
                        <Link
                            to={`/app/${feature}`}
                            data-feature={feature}
                            className="skill-door group relative flex h-[4.5rem] items-center gap-3 overflow-hidden rounded-2xl px-3 font-bold text-white shadow-card transition-[translate,box-shadow] duration-200 hover:-translate-y-1 hover:shadow-card-hover sm:h-36 sm:flex-col sm:justify-end sm:gap-1 sm:px-2 sm:pb-3"
                        >
                            <span aria-hidden className="absolute -top-10 -right-8 h-28 w-28 rounded-full bg-white/15" />
                            <FeatureArt feature={feature} className="relative h-12 shrink-0 transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-3 sm:h-[5.2rem]" />
                            <span className="relative text-sm">{label}</span>
                        </Link>
                    </li>
                ))}
            </ul>
        </section>
    );
}
