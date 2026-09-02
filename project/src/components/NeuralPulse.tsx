import { useEffect, useState } from 'react';

interface PulseBar {
  id: number;
  height: number;
  delay: number;
}

export default function NeuralPulse() {
  const [bars, setBars] = useState<PulseBar[]>([]);

  useEffect(() => {
    const initial: PulseBar[] = Array.from({ length: 24 }, (_, i) => ({
      id: i,
      height: Math.random() * 100,
      delay: Math.random() * 0.5,
    }));
    setBars(initial);

    const interval = setInterval(() => {
      setBars((prev) =>
        prev.map((bar) => ({
          ...bar,
          height: Math.max(15, Math.min(100, bar.height + (Math.random() - 0.5) * 60)),
        }))
      );
    }, 200);

    return () => clearInterval(interval);
  }, []);

  return (
    <div className="flex items-end gap-0.5 h-6">
      {bars.map((bar) => (
        <div
          key={bar.id}
          className="w-0.5 rounded-full bg-gradient-to-t from-cyan-400/40 to-cyan-400 transition-all duration-200"
          style={{ height: `${bar.height}%` }}
        />
      ))}
    </div>
  );
}
