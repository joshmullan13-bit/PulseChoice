import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Mic, MicOff, X } from 'lucide-react';

interface VoiceCommandProps {
  onCommand: (text: string) => void;
}

export default function VoiceCommand({ onCommand }: VoiceCommandProps) {
  const [listening, setListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [supported, setSupported] = useState(true);

  useEffect(() => {
    if (typeof window === 'undefined' || !('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
      setSupported(false);
    }
  }, []);

  const startListening = () => {
    if (!supported) return;
    setListening(true);
    setTranscript('');

    const SpeechRecognition = (window as unknown as { SpeechRecognition?: new () => unknown; webkitSpeechRecognition?: new () => unknown }).SpeechRecognition ?? (window as unknown as { webkitSpeechRecognition?: new () => unknown }).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setSupported(false);
      setListening(false);
      return;
    }

    const recognition = new SpeechRecognition() as { start: () => void; stop: () => void; onresult: ((event: { results: { 0: { transcript: string } } }) => void) | null; onend: (() => void) | null; continuous: boolean; interimResults: boolean; lang: string };
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.lang = 'en-US';

    recognition.onresult = (event) => {
      const text = event.results[0].transcript;
      setTranscript(text);
      onCommand(text);
    };

    recognition.onend = () => {
      setListening(false);
    };

    recognition.start();
  };

  const stopListening = () => {
    setListening(false);
  };

  if (!supported) return null;

  return (
    <AnimatePresence>
      {listening && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[55] flex items-center justify-center bg-black/70 backdrop-blur-md"
          onClick={stopListening}
        >
          <motion.div
            initial={{ scale: 0.8 }}
            animate={{ scale: 1 }}
            exit={{ scale: 0.8 }}
            className="relative flex flex-col items-center gap-6"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Pulsing rings */}
            <div className="relative w-32 h-32 flex items-center justify-center">
              {[0, 1, 2].map((i) => (
                <motion.div
                  key={i}
                  className="absolute rounded-full border border-cyan-400/30"
                  animate={{ scale: [1, 1.5], opacity: [0.6, 0] }}
                  transition={{ duration: 2, repeat: Infinity, delay: i * 0.4 }}
                  style={{ width: '100%', height: '100%' }}
                />
              ))}
              <motion.div
                animate={{ scale: [1, 1.1, 1] }}
                transition={{ duration: 1, repeat: Infinity }}
                className="w-20 h-20 rounded-full bg-gradient-to-br from-cyan-400/30 to-violet-600/30 border border-cyan-400/40 flex items-center justify-center"
              >
                <Mic className="w-8 h-8 text-cyan-400" />
              </motion.div>
            </div>

            {/* Transcript */}
            <div className="min-h-[2rem] text-center">
              {transcript ? (
                <motion.p
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="text-white text-lg font-medium"
                >
                  "{transcript}"
                </motion.p>
              ) : (
                <p className="text-white/40 text-sm font-mono tracking-wider">
                  LISTENING...
                </p>
              )}
            </div>

            {/* Stop button */}
            <button
              onClick={stopListening}
              className="flex items-center gap-2 px-5 py-2.5 rounded-full bg-red-500/20 border border-red-500/30 text-red-400 text-xs font-mono font-bold tracking-widest hover:bg-red-500/30 transition-colors"
            >
              <X className="w-4 h-4" />
              STOP
            </button>
          </motion.div>
        </motion.div>
      )}

      {/* Floating mic button */}
      {!listening && (
        <motion.button
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.9 }}
          onClick={startListening}
          className="fixed bottom-20 right-4 z-40 w-12 h-12 rounded-full bg-[#0D0E15] border border-cyan-400/30 flex items-center justify-center shadow-lg shadow-cyan-500/10"
        >
          <Mic className="w-5 h-5 text-cyan-400" />
          <motion.div
            className="absolute inset-0 rounded-full border border-cyan-400/20"
            animate={{ scale: [1, 1.3], opacity: [0.5, 0] }}
            transition={{ duration: 2, repeat: Infinity }}
          />
        </motion.button>
      )}
    </AnimatePresence>
  );
}
