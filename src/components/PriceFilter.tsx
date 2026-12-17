interface PriceFilterProps {
  minPrice: string;
  maxPrice: string;
  onMinChange: (value: string) => void;
  onMaxChange: (value: string) => void;
}

export function PriceFilter({
  minPrice,
  maxPrice,
  onMinChange,
  onMaxChange,
}: PriceFilterProps) {
  return (
    <div className="space-y-2">
      <span className="block text-xs font-bold text-[#202020]">Price Range (₹)</span>
      <div className="flex items-center gap-2">
        <div className="flex-1">
          <label htmlFor="min-price-input" className="sr-only">
            Minimum price
          </label>
          <input
            id="min-price-input"
            type="number"
            min="0"
            placeholder="Min ₹"
            value={minPrice}
            onChange={(e) => onMinChange(e.target.value)}
            className="w-full h-10 px-3 rounded-xl glass-input text-sm tabular-nums text-[#202020] placeholder:text-[#555555]/75 focus:outline-none"
          />
        </div>
        <span className="text-[#555555] font-hand text-lg">to</span>
        <div className="flex-1">
          <label htmlFor="max-price-input" className="sr-only">
            Maximum price
          </label>
          <input
            id="max-price-input"
            type="number"
            min="0"
            placeholder="Max ₹"
            value={maxPrice}
            onChange={(e) => onMaxChange(e.target.value)}
            className="w-full h-10 px-3 rounded-xl glass-input text-sm tabular-nums text-[#202020] placeholder:text-[#555555]/75 focus:outline-none"
          />
        </div>
      </div>
    </div>
  );
}
