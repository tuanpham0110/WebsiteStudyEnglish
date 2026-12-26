import { createContext, useContext } from 'react';

/** Every section of the app has its own colours (see `[data-feature]` in index.css) and illustration. */
export type Feature =
    | 'home' | 'course' | 'today' | 'chat' | 'speaking' | 'roleplay' | 'vocabulary' | 'grammar' | 'listening' | 'reading'
    | 'writing' | 'pronunciation' | 'progress' | 'mistakes' | 'community' | 'pro' | 'profile' | 'settings' | 'tet' | 'admin';

const SECTIONS: ReadonlySet<string> = new Set<Feature>([
    'course', 'today', 'chat', 'speaking', 'roleplay', 'vocabulary', 'grammar', 'listening', 'reading',
    'writing', 'pronunciation', 'progress', 'mistakes', 'community', 'pro', 'profile', 'settings', 'tet', 'admin',
]);

/** "/app/grammar/present-perfect?x" → "grammar"; the dashboard and unknown paths → "home". */
export function featureOf(path: string): Feature {
    const section = /^\/app\/([a-z]+)/.exec(path)?.[1];
    return section && SECTIONS.has(section) ? (section as Feature) : 'home';
}

export const FeatureContext = createContext<Feature>('home');
export const useFeature = () => useContext(FeatureContext);
