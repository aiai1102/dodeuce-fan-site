import { Link, useLocation } from 'react-router-dom';

declare const __DODEUCE_HOME_DESIGN_REVIEW__: boolean;

export function Header() {
  const { pathname, search } = useLocation();
  if (__DODEUCE_HOME_DESIGN_REVIEW__ && pathname === '/' &&
      new URLSearchParams(search).get('design') !== 'current') return null;

  return (
    <header className="border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 shadow-sm sticky top-0 z-50">
      <div className="container mx-auto max-w-7xl px-4 py-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between">
          <Link to="/" className="flex items-center space-x-3 group">
            <div className="flex items-center justify-center w-10 h-10 rounded-full bg-primary text-primary-foreground font-bold text-lg group-hover:scale-110 transition-transform">
              D
            </div>
            <h1 className="text-2xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
              ドウデュース応援サイト
            </h1>
          </Link>
        </div>
      </div>
    </header>
  );
}