import React from 'react';
import { ShieldPlus } from 'lucide-react';

interface BrandMarkProps {
  compact?: boolean;
}

export const BrandMark: React.FC<BrandMarkProps> = ({ compact = false }) => {
  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <span
        className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border border-white/15"
        style={{
          background: 'linear-gradient(140deg, #315CFF 0%, #7C3AED 62%, #873EFF 100%)',
          boxShadow: '0 6px 20px -4px rgba(105, 80, 255, 0.65), inset 0 1px 0 rgba(255,255,255,0.28)',
        }}
      >
        <ShieldPlus className="w-5 h-5 text-[#F4F7FF]" strokeWidth={2.2} aria-hidden="true" />
      </span>
      <span className="flex flex-col leading-tight text-left">
        <span className="font-display font-bold tracking-tight text-[#F4F7FF] text-[15px] whitespace-nowrap">
          Insurance
        </span>
        {!compact && (
          <span className="font-display font-medium tracking-tight text-[#A3B2CC] text-[12px] whitespace-nowrap">
            Charges Studio
          </span>
        )}
      </span>
    </span>
  );
};
