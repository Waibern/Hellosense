import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, Type, X } from 'lucide-react';
import { cn } from '@/lib/utils';

export type FontPresetId = 'inter' | 'geist' | 'sf' | 'dm-sans' | 'manrope' | 'jakarta';

interface FontOption {
  id: FontPresetId;
  label: string;
  sample: string;
  note: string;
}

const FONT_OPTIONS: FontOption[] = [
  { id: 'inter', label: 'Inter', sample: '06:55 AM · 92%', note: 'Reference default' },
  { id: 'geist', label: 'Geist', sample: '06:55 AM · 92%', note: 'Crisp tech sans' },
  { id: 'sf', label: 'SF Pro', sample: '06:55 AM · 92%', note: 'macOS system' },
  { id: 'dm-sans', label: 'DM Sans', sample: '06:55 AM · 92%', note: 'Clean geometric' },
  { id: 'manrope', label: 'Manrope', sample: '06:55 AM · 92%', note: 'Modern open' },
  { id: 'jakarta', label: 'Plus Jakarta', sample: '06:55 AM · 92%', note: 'Soft rounded' },
];

const FONT_STORAGE_KEY = 'hellosense_font_preset_v1';
const LEGACY_FONT_STORAGE_KEY = 'hiresense_font_preset_v1';

export const FontPreviewPill: React.FC = () => {
  const [open, setOpen] = useState(false);
  const [fontId, setFontId] = useState<FontPresetId>(() => {
    try {
      const saved = (localStorage.getItem(FONT_STORAGE_KEY) ??
        localStorage.getItem(LEGACY_FONT_STORAGE_KEY)) as FontPresetId | null;
      if (saved && FONT_OPTIONS.some((o) => o.id === saved)) return saved;
    } catch {
      // Ignore storage errors
    }
    return 'inter';
  });

  useEffect(() => {
    document.documentElement.dataset.font = fontId;
    try {
      localStorage.setItem(FONT_STORAGE_KEY, fontId);
    } catch {
      // Ignore storage errors
    }
  }, [fontId]);

  const active = FONT_OPTIONS.find((o) => o.id === fontId) ?? FONT_OPTIONS[0];

  return (
    <div className="fixed bottom-4 left-4 z-40 hidden lg:block">
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 6 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 6 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="mb-2 w-72 origin-bottom-left rounded-[20px] border border-[#E6EAF0] bg-white p-3.5 shadow-[0_16px_40px_rgba(15,23,42,0.14)]"
          >
          <div className="mb-2.5 flex items-center justify-between">
            <div>
              <p className="text-[13px] font-semibold text-[#0F172A]">Live Font Preview</p>
              <p className="text-[11px] text-[#64748B]">Click any face to preview across all pages</p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close font preview"
              className="flex h-7 w-7 items-center justify-center rounded-full bg-[#F4F6FA] text-[#475569] hover:text-[#0F172A]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="flex flex-col gap-1.5">
            {FONT_OPTIONS.map((opt) => {
              const selected = opt.id === fontId;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setFontId(opt.id)}
                  className={cn(
                    'apple-press flex w-full items-center justify-between rounded-[14px] border px-3 py-2 text-left transition-colors',
                    selected
                      ? 'border-[#2D73DB] bg-[#EFF6FF]'
                      : 'border-[#E6EAF0] bg-white hover:bg-[#F8FAFC]'
                  )}
                >
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-[13px] font-semibold text-[#0F172A]">
                        {opt.label}
                      </span>
                      <span className="text-[11px] text-[#64748B]">· {opt.note}</span>
                    </div>
                    <p className="mt-0.5 text-[11.5px] text-[#475569] tabular-nums">
                      {opt.sample}
                    </p>
                  </div>
                  {selected && (
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#2D73DB] text-white">
                      <Check className="h-3 w-3" />
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          </motion.div>
        )}
      </AnimatePresence>

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="inline-flex items-center gap-2 rounded-full border border-[#E6EAF0] bg-white/95 px-3.5 py-2 text-[12px] font-medium text-[#0F172A] shadow-[0_6px_18px_rgba(15,23,42,0.08)] backdrop-blur-md transition-all hover:border-[#2D73DB]/50 hover:text-[#2D73DB]"
      >
        <Type className="h-3.5 w-3.5 text-[#2D73DB]" />
        <span>Font: {active.label}</span>
      </button>
    </div>
  );
};
