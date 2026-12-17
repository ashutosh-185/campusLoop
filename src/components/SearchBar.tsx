import { Search, X } from 'lucide-react';

interface SearchBarProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit?: () => void;
  placeholder?: string;
}

export function SearchBar({
  value,
  onChange,
  onSubmit,
  placeholder = 'Search headphones, books, laptops, watches, sneakers...',
}: SearchBarProps) {
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit?.();
      }}
      className="group flex items-center gap-2 w-full h-12 pl-4 pr-1.5 rounded-2xl glass-input liquid-sheen focus-within:-translate-y-0.5"
    >
      <Search className="w-4 h-4 text-[#555555] group-focus-within:text-[#202020] shrink-0 transition-colors" />
      <label htmlFor="campusloop-search" className="sr-only">
        Search marketplace items
      </label>
      <input
        id="campusloop-search"
        type="text"
        inputMode="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="flex-1 min-w-0 h-full bg-transparent text-sm text-[#202020] placeholder:text-[#555555]/75 focus:outline-none"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label="Clear search"
          className="p-1.5 rounded-lg text-[#555555] hover:text-[#202020] hover:bg-white/60 shrink-0 transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
      )}
      {onSubmit && (
        <button
          type="submit"
          className="px-4 py-2 rounded-xl glass-button glass-tint-yellow text-[#202020] text-xs font-bold hover:bg-[#FFD83D]/55 whitespace-nowrap shrink-0 liquid-sheen"
        >
          Search
        </button>
      )}
    </form>
  );
}
