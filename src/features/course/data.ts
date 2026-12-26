import raw from './course.json';

export type CourseWord = { slug: string; ipa: string; vi: string; en: string; exVi: string };
export type Unit = {
    id: string;
    stage: number;
    title: string;
    goals: string[];
    teach: string[];
    pattern: string;
    /** wrong sentence, right sentence, why */
    mistake: string[];
    words: string[];
    sentences: string[][];
    dialogue: string[][];
    sound: string;
    task: { vi: string; model: string };
    /** Grammar lesson that goes deeper into the same point. */
    grammar: string | null;
};

const course = raw as { stages: { id: number; title: string; description: string }[]; units: Unit[]; words: Record<string, CourseWord> };
export const { stages, units, words } = course;

/** The unit to study next: the first one not finished yet. */
export function nextUnit(done: ReadonlyMap<string, number>): Unit | null {
    return units.find((u) => !done.has(u.id)) ?? null;
}
