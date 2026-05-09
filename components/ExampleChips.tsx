'use client';

interface ExampleChipsProps {
  onSelect: (code: string) => void;
}

const EXAMPLES = [
  { code: 'DEL', label: 'New Delhi' },
  { code: 'JFK', label: 'New York' },
  { code: 'LHR', label: 'London' },
  { code: 'SIN', label: 'Singapore' },
  { code: 'DXB', label: 'Dubai' },
];

export default function ExampleChips({ onSelect }: ExampleChipsProps) {
  return (
    <div className="flex flex-wrap justify-center gap-2">
      {EXAMPLES.map((example) => (
        <button
          key={example.code}
          onClick={() => onSelect(example.code)}
          className="group inline-flex items-center gap-2 rounded-full border border-slate-200/70 bg-white px-3.5 py-1.5 text-sm text-slate-700 transition-all duration-200 hover:-translate-y-0.5 hover:border-slate-900 hover:bg-slate-900 hover:text-white hover:shadow-[0_4px_12px_-2px_rgba(15,23,42,0.15)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 active:scale-[0.97]"
        >
          <span className="font-mono text-[11px] font-semibold tracking-wider text-slate-500 group-hover:text-white/80">{example.code}</span>
          <span className="font-medium group-hover:text-white">{example.label}</span>
        </button>
      ))}
    </div>
  );
}
