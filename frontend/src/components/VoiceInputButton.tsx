import React, { useEffect, useRef, useState } from "react";
import { Mic, MicOff, Check } from "lucide-react";
import { Button } from "@/components/ui/primitives";
import { useI18n } from "@/context/I18nContext";

interface SpeechRecognitionAlternative {
  transcript: string;
}
interface SpeechRecognitionResult {
  0: SpeechRecognitionAlternative;
  isFinal: boolean;
}
interface SpeechRecognitionEvent extends Event {
  results: ArrayLike<SpeechRecognitionResult>;
}
interface SpeechRecognitionInstance extends EventTarget {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((ev: SpeechRecognitionEvent) => void) | null;
  onerror: ((ev: Event & { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export function VoiceInputButton({
  onApplyTranscript,
  hint = "Speak child details or measurements (e.g. 'Height 86 weight 11.4')",
}: {
  onApplyTranscript: (text: string) => void;
  hint?: string;
}) {
  const { t } = useI18n();
  const [speechLang, setSpeechLang] = useState("en-IN");
  const [listening, setListening] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [error, setError] = useState("");
  const [openBox, setOpenBox] = useState(false);
  const recRef = useRef<SpeechRecognitionInstance | null>(null);

  const SpeechRecognitionCtor =
    typeof window !== "undefined"
      ? (window as unknown as Record<string, new () => SpeechRecognitionInstance>).SpeechRecognition ||
        (window as unknown as Record<string, new () => SpeechRecognitionInstance>).webkitSpeechRecognition
      : undefined;

  useEffect(() => {
    return () => {
      recRef.current?.stop();
    };
  }, []);

  const toggleListen = () => {
    setOpenBox(true);
    setError("");
    if (!SpeechRecognitionCtor) {
      setError("Browser Web Speech API is unavailable in this browser. Type or paste notes manually below.");
      return;
    }
    if (listening && recRef.current) {
      recRef.current.stop();
      setListening(false);
      return;
    }

    try {
      const rec = new SpeechRecognitionCtor();
      rec.lang = speechLang;
      rec.interimResults = true;
      rec.continuous = false;
      rec.onresult = (event: SpeechRecognitionEvent) => {
        const text = Array.from(event.results)
          .map((r) => r[0].transcript)
          .join(" ");
        setTranscript(text);
      };
      rec.onerror = (ev) => {
        setError(`Microphone/speech error (${ev.error || "permission denied"}). Please verify mic permissions or enter manually.`);
        setListening(false);
      };
      rec.onend = () => {
        setListening(false);
      };
      recRef.current = rec;
      rec.start();
      setListening(true);
    } catch {
      setError("Unable to start microphone input. Manual entry remains available.");
      setListening(false);
    }
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant={listening ? "danger" : "outline"}
            size="sm"
            onClick={toggleListen}
          >
            {listening ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5 text-[#0D9488]" />}
            {listening ? t("btn.listening") : t("btn.voiceInput")}
          </Button>
          <select
            value={speechLang}
            onChange={(e) => setSpeechLang(e.target.value)}
            aria-label="Voice input language"
            className="h-8 rounded-lg border border-slate-300 bg-white px-2 text-xs text-[#0F2942]"
          >
            <option value="en-IN">English (India)</option>
            <option value="hi-IN">Hindi (हिन्दी)</option>
            <option value="or-IN">Odia (ଓଡ଼ିଆ — browser dependent)</option>
          </select>
        </div>
        <span className="text-[11px] text-slate-500">
          Browser-dependent speech-to-text • Review before applying
        </span>
      </div>

      {openBox && (
        <div className="mt-2.5 space-y-2">
          <p className="text-[11px] text-slate-500">{hint}</p>
          {error && (
            <p className="rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-xs text-amber-800">
              {error}
            </p>
          )}
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              type="text"
              value={transcript}
              onChange={(e) => setTranscript(e.target.value)}
              placeholder="Editable transcription appears here (or type manually)..."
              className="h-9 flex-1 rounded-lg border border-slate-300 bg-white px-3 text-xs text-[#0F2942]"
            />
            <Button
              type="button"
              size="sm"
              disabled={!transcript.trim()}
              onClick={() => {
                onApplyTranscript(transcript.trim());
                setOpenBox(false);
              }}
            >
              <Check className="h-3.5 w-3.5" />
              Apply to Form
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
