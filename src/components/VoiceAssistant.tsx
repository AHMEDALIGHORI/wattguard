import { useRef, useState } from 'react';
import { Mic, MicOff, Volume2 } from 'lucide-react';

interface VoiceAssistantProps {
  onVoiceReading: (reading: number) => void;
  onVoiceTargetCap: (cap: number) => void;
  onVoiceAutoFit: () => void;
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export function VoiceAssistant({
  onVoiceReading,
  onVoiceTargetCap,
  onVoiceAutoFit,
}: VoiceAssistantProps) {
  const [listening, setListening] = useState(false);
  const [voiceLang, setVoiceLang] = useState<'en-PK' | 'ur-PK'>('en-PK');
  const [transcript, setTranscript] = useState<string>('');
  const [feedback, setFeedback] = useState<string>('');
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  function executeVoiceCommand(raw: string) {
    const text = raw.toLowerCase();
    setTranscript(raw);

    // Match 4 to 6 digit meter reading
    const meterMatch = text.match(/\b(\d{4,6})\b/);
    if (meterMatch) {
      const reading = Number(meterMatch[1]);
      onVoiceReading(reading);
      setFeedback(`Updated current meter reading to ${reading} kWh.`);
      return;
    }

    // Match slab cap (100, 200, 300, 400, 500)
    const capMatch = text.match(/\b(100|200|300|400|500)\b/);
    if (capMatch && (text.includes('cap') || text.includes('slab') || text.includes('target') || text.includes('یونٹ'))) {
      const cap = Number(capMatch[1]);
      onVoiceTargetCap(cap);
      setFeedback(`Switched target slab cap to ${cap} kWh.`);
      return;
    }

    // Match auto-fit / cutback / AC reduction
    if (
      text.includes('auto') ||
      text.includes('fit') ||
      text.includes('save') ||
      text.includes('cut') ||
      text.includes('kam') ||
      text.includes('کم') ||
      text.includes('بچت')
    ) {
      onVoiceAutoFit();
      setFeedback('Applied automatic appliance cutbacks to fit inside your slab cap.');
      return;
    }

    setFeedback('Heard you. Try saying "Meter 14390", "Set cap 200", or "AC kam karo".');
  }

  function toggleListening() {
    if (listening && recognitionRef.current) {
      recognitionRef.current.stop();
      setListening(false);
      return;
    }

    const w = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const SpeechRec = w.SpeechRecognition || w.webkitSpeechRecognition;

    if (!SpeechRec) {
      setFeedback(
        'Live microphone is unavailable in this browser—click any quick voice command below to test.'
      );
      return;
    }

    const rec = new SpeechRec();
    rec.lang = voiceLang;
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    rec.onresult = (event) => {
      const spoken = event.results?.[0]?.[0]?.transcript || '';
      if (spoken) executeVoiceCommand(spoken);
    };
    rec.onerror = () => {
      setListening(false);
      setFeedback('Microphone permission denied—use the quick sample voice buttons below.');
    };
    rec.onend = () => setListening(false);

    recognitionRef.current = rec;
    setListening(true);
    setFeedback('Listening… speak your meter reading or command.');
    rec.start();
  }

  return (
    <section
      aria-label="Voice assistant for Urdu and English"
      className="rounded-2xl border border-white/[0.08] bg-gradient-to-b from-[#111921] to-[#0c1218] p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <span className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-300">
            <Volume2 className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-base font-medium text-slate-100">
              Voice assistant (Bol kar meter batayein)
            </h2>
            <p className="mt-0.5 text-sm text-slate-400">
              Speak in Urdu or English to update meter readings or trigger cutbacks hands-free
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setVoiceLang((v) => (v === 'en-PK' ? 'ur-PK' : 'en-PK'))}
            className="min-h-[36px] cursor-pointer rounded-lg border border-white/[0.12] bg-white/[0.04] px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-white/[0.08]"
          >
            {voiceLang === 'en-PK' ? 'EN-PK' : 'اردو-PK'}
          </button>
          <button
            type="button"
            onClick={toggleListening}
            className={`inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-sm font-semibold transition-colors ${
              listening
                ? 'bg-rose-500 text-white'
                : 'bg-gradient-to-r from-emerald-500 to-teal-400 text-slate-950'
            }`}
          >
            {listening ? (
              <>
                <MicOff className="h-4 w-4" />
                Stop
              </>
            ) : (
              <>
                <Mic className="h-4 w-4" />
                Speak
              </>
            )}
          </button>
        </div>
      </div>

      {/* 1-click sample voice commands for zero-friction demo */}
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <span className="text-xs text-slate-500">Quick demo phrases:</span>
        {[
          'Meter reading 14390',
          'Set cap 200',
          'AC kam karo save bill',
        ].map((phrase) => (
          <button
            key={phrase}
            type="button"
            onClick={() => executeVoiceCommand(phrase)}
            className="cursor-pointer rounded-md border border-white/[0.08] bg-[#070b0e] px-2.5 py-1 text-xs text-slate-300 transition-colors hover:border-emerald-500/40 hover:text-emerald-300"
          >
            “{phrase}”
          </button>
        ))}
      </div>

      {transcript || feedback ? (
        <div className="mt-3 rounded-xl border border-white/[0.06] bg-[#070b0e] px-3.5 py-2.5 text-xs">
          {transcript ? (
            <div className="text-slate-400">
              Heard: <span className="text-slate-200">“{transcript}”</span>
            </div>
          ) : null}
          {feedback ? (
            <div className="mt-1 font-medium text-emerald-300">{feedback}</div>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}
