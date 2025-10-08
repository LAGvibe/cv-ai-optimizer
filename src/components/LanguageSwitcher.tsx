"use client";

import { useLocale } from 'next-intl';
import { usePathname, useRouter } from 'next/navigation';
import { Button } from './ui/button';
import { Languages } from 'lucide-react';

export function LanguageSwitcher() {
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();

  const switchLocale = () => {
    const nextLocale = locale === 'fr' ? 'en' : 'fr';

    // Replace current locale in pathname
    const segments = pathname.split('/');
    segments[1] = nextLocale;
    const newPath = segments.join('/');

    router.push(newPath);
  };

  return (
    <Button
      variant="outline"
      size="sm"
      onClick={switchLocale}
      className="hover:opacity-80 transition-all duration-300 focus-ring rounded-xl"
      style={{ borderColor: "var(--earth-gold)", color: "var(--earth-primary)" }}
    >
      <Languages className="w-4 h-4 mr-2" />
      {locale === 'fr' ? 'EN' : 'FR'}
    </Button>
  );
}
