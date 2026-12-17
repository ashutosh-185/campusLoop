import { Link } from 'react-router-dom';
import { ClassicHairline } from './MotionPrimitives';
import { SketchLogoMark, SketchTapeStrip } from './SketchPrimitives';

const PALETTE_SWATCHES = [
  { name: 'Pink', hex: '#FF719C' },
  { name: 'Yellow', hex: '#FFD83D' },
  { name: 'Purple', hex: '#A78BFA' },
  { name: 'Green', hex: '#78DCA0' },
  { name: 'Blue', hex: '#76BFFF' },
] as const;

export function Footer() {
  return (
    <footer className="relative glass-panel border-t border-white/85 text-[#555555] mt-16 overflow-hidden">
      {/* Multi-hue Prismatic Glass Spectrum Strip */}
      <div className="grid grid-cols-5 h-1.5 opacity-90" aria-hidden="true">
        {PALETTE_SWATCHES.map((s) => (
          <div key={s.name} style={{ backgroundColor: s.hex }} />
        ))}
      </div>

      <div className="max-w-[1220px] mx-auto px-4 sm:px-6 py-12 relative">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 pb-10">
          <div className="md:col-span-2 space-y-4 relative">
            <div className="flex items-center gap-3 font-display text-xl font-extrabold text-[#202020] flex-wrap">
              <SketchLogoMark className="w-8 h-8" />
              <span>CampusLoop</span>
              <span className="font-hand text-base font-bold px-2.5 py-0.5 rounded-lg glass-tint-yellow border border-white/85 text-[#202020]">
                Liquid Glass × Sketchbook
              </span>
            </div>
            <p className="text-sm text-[#555555] max-w-md leading-relaxed">
              Your Campus. Your World. Your Marketplace. Built as a translucent student studio for buying, selling, renting, donating, and bartering campus essentials.
            </p>
            <div className="flex items-center gap-2 pt-1 flex-wrap" aria-label="CampusLoop sketchbook color system">
              {PALETTE_SWATCHES.map((s) => (
                <span
                  key={s.name}
                  title={`${s.name} (${s.hex})`}
                  className="w-5 h-5 rounded-md border border-white/90 shadow-xs"
                  style={{ backgroundColor: `${s.hex}cc` }}
                />
              ))}
              <span className="font-hand text-lg text-[#202020] ml-2">
                Liquid Glass + 3D Sketchbook
              </span>
            </div>
          </div>

          <div>
            <h3 className="text-xs font-mono uppercase tracking-[0.12em] font-bold text-[#202020] mb-3">
              Marketplace
            </h3>
            <ul className="space-y-2.5 text-sm text-[#555555]">
              <li>
                <Link
                  to="/marketplace"
                  className="hover:text-[#202020] hover:underline decoration-[#FF719C] decoration-2 underline-offset-4 transition-colors duration-150"
                >
                  Explore Catalog
                </Link>
              </li>
              <li>
                <Link
                  to="/sell"
                  className="hover:text-[#202020] hover:underline decoration-[#FFD83D] decoration-2 underline-offset-4 transition-colors duration-150"
                >
                  Sell, Rent or Donate
                </Link>
              </li>
              <li>
                <Link
                  to="/exchanges"
                  className="hover:text-[#202020] hover:underline decoration-[#A78BFA] decoration-2 underline-offset-4 transition-colors duration-150"
                >
                  Student Exchanges
                </Link>
              </li>
              <li>
                <Link
                  to="/#categories"
                  className="hover:text-[#202020] hover:underline decoration-[#78DCA0] decoration-2 underline-offset-4 transition-colors duration-150"
                >
                  Browse Categories
                </Link>
              </li>
            </ul>
          </div>

          <div className="relative">
            <SketchTapeStrip tint="#76BFFF" className="right-6 -top-4 rotate-3 hidden md:block" />
            <h3 className="text-xs font-mono uppercase tracking-[0.12em] font-bold text-[#202020] mb-3">
              Student Notebook
            </h3>
            <ul className="space-y-2.5 text-sm text-[#555555]">
              <li>
                <Link
                  to="/auth"
                  className="hover:text-[#202020] hover:underline decoration-[#76BFFF] decoration-2 underline-offset-4 transition-colors duration-150"
                >
                  Sign In with Google
                </Link>
              </li>
              <li>
                <Link
                  to="/dashboard"
                  className="hover:text-[#202020] hover:underline decoration-[#FF719C] decoration-2 underline-offset-4 transition-colors duration-150"
                >
                  My Dashboard
                </Link>
              </li>
              <li>
                <Link
                  to="/dashboard?tab=favourites"
                  className="hover:text-[#202020] hover:underline decoration-[#FFD83D] decoration-2 underline-offset-4 transition-colors duration-150"
                >
                  Saved Favorites
                </Link>
              </li>
              <li>
                <Link
                  to="/dashboard?tab=chats"
                  className="hover:text-[#202020] hover:underline decoration-[#78DCA0] decoration-2 underline-offset-4 transition-colors duration-150"
                >
                  Buyer–Seller Chats
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <ClassicHairline className="mb-6" />

        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#555555]">
          <p className="font-medium text-[#202020]">
            © {new Date().getFullYear()} CampusLoop — Liquid Glass × Living Sketchbook Marketplace.
          </p>
          <p className="font-hand text-base text-[#555555]">
            Open to personal &amp; college emails · Cloud synced via Firestore
          </p>
        </div>
      </div>
    </footer>
  );
}
