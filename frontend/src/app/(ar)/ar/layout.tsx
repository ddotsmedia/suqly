// Arabic pages: the lang and dir come from app/(ar)/layout.tsx on <html>. The font is the
// IBM Plex Sans Arabic variable from that layout, with system Arabic fonts as fallback.
const ARABIC_FONTS = 'var(--font-plex-arabic), "Segoe UI", "SF Arabic", "Geeza Pro", "Noto Sans Arabic", Tahoma, sans-serif';

export default function ArabicLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-gray-50" style={{ fontFamily: ARABIC_FONTS }}>
      {children}
    </div>
  );
}
