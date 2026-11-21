// Arabic pages: right-to-left with the device's Arabic system fonts (no font download at
// build or page load). The root <html> stays lang="en"; the lang and dir on this wrapper are
// what browsers, screen readers and search engines use for the content.
const ARABIC_FONTS = '"Segoe UI", "SF Arabic", "Geeza Pro", "Noto Sans Arabic", "Noto Naskh Arabic", Tahoma, sans-serif';

export default function ArabicLayout({ children }: { children: React.ReactNode }) {
  return (
    <div lang="ar" dir="rtl" className="min-h-screen bg-gray-50" style={{ fontFamily: ARABIC_FONTS }}>
      {children}
    </div>
  );
}
