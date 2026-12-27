import React, { useState } from 'react';
import { Plus } from 'lucide-react';

interface QuickAddPlayerProps {
  placeholder?: string;
  onAdd: (name: string) => void;
  buttonLabel?: string;
}

export function QuickAddPlayer({
  placeholder = 'Add player name',
  onAdd,
  buttonLabel = 'Add',
}: QuickAddPlayerProps) {
  const [value, setValue] = useState('');

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmed = value.trim();
    if (!trimmed) return;
    onAdd(trimmed);
    setValue('');
  };

  return (
    <div className="flex items-center gap-2">
      <input
        type="text"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            handleSubmit();
          }
        }}
        placeholder={placeholder}
        className="flex-1 min-w-0 min-h-[44px] px-3.5 rounded-xl bg-white border-2 border-[#CBD5E1] text-sm font-medium text-[#0F172A] placeholder:text-[#64748B] focus:border-[#22C55E] focus:outline-none"
      />
      <button
        type="button"
        onClick={() => handleSubmit()}
        disabled={!value.trim()}
        className="min-h-[44px] px-4 rounded-xl bg-[#16A34A] hover:bg-[#15803D] disabled:bg-[#1B2A44] disabled:text-[#64748B] text-white text-sm font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
      >
        <Plus className="h-4 w-4" />
        <span>{buttonLabel}</span>
      </button>
    </div>
  );
}
