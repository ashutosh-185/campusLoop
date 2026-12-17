import { motion } from 'motion/react';
import { LISTING_CATEGORIES } from '../utils/marketplaceLogic';
import { CLASSIC_SPRING } from './MotionPrimitives';

interface CategoryFilterProps {
  selected: string;
  onChange: (category: string) => void;
}

export function CategoryFilter({ selected, onChange }: CategoryFilterProps) {
  const options = ['All', ...LISTING_CATEGORIES];

  return (
    <div className="space-y-2">
      <label className="block text-xs font-bold text-[#202020]">Category</label>
      <div className="flex flex-wrap gap-1.5">
        {options.map((cat) => {
          const active = selected === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => onChange(cat)}
              className={`relative px-3.5 py-1.5 rounded-xl text-xs font-bold transition-colors whitespace-nowrap shrink-0 ${
                active
                  ? 'text-[#F8F5ED]'
                  : 'glass-button text-[#555555] hover:text-[#202020] hover:bg-[#FFD83D]/35'
              }`}
            >
              {active && (
                <motion.span
                  layoutId="category-active-pill"
                  transition={CLASSIC_SPRING}
                  className="absolute inset-0 rounded-xl glass-button-ink"
                />
              )}
              <span className="relative z-10">{cat}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
