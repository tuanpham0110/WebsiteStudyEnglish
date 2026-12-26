import { useEffect, useRef, useState } from 'react';
import { Square, Turtle, Volume2 } from 'lucide-react';
import { browserTTS } from '@/lib/speech/tts';
import { Button } from '@/components/ui/button';
import { useLearnerContext } from '@/hooks/useUserData';

/** Reads English text aloud with the browser's speech synthesizer. */
export function SpeakButton({ text, rate, label = 'Nghe phát âm', size = 'icon-sm' }: { text: string; rate?: number; label?: string; size?: 'icon-sm' | 'icon' }) {
    const learner = useLearnerContext();
    const [speaking, setSpeaking] = useState(false);
    // Only on unmount: the synthesizer is shared, so cancelling when `speaking` turns
    // off would also stop the button that has just taken over.
    const speakingRef = useRef(false);
    useEffect(() => () => {
        if (speakingRef.current) browserTTS.cancel();
    }, []);
    const mark = (on: boolean) => {
        speakingRef.current = on;
        setSpeaking(on);
    };
    if (!browserTTS.isSupported()) return null;
    return (
        <Button
            variant="ghost"
            size={size}
            className="speak-btn shrink-0"
            aria-label={speaking ? 'Dừng đọc' : label}
            title={speaking ? 'Dừng đọc' : label}
            onClick={() => {
                if (speaking) {
                    browserTTS.cancel();
                    mark(false);
                    return;
                }
                mark(true);
                browserTTS.speak(text, { rate: rate ?? learner.ttsRate, voiceURI: learner.ttsVoice, onEnd: () => mark(false) });
            }}
        >
            {speaking ? <Square className="h-4 w-4" /> : rate !== undefined && rate < 1 ? <Turtle className="h-5 w-5" /> : <Volume2 className={size === 'icon' ? 'h-5 w-5' : 'h-4 w-4'} />}
        </Button>
    );
}
