import { CalendarDays, Heart, LayoutGrid, ShoppingCart, UserRound } from 'lucide-react';
import { LiquidNavbar, type LiquidNavItem } from './ui/liquid-glass-navbar';
import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useConvexAuth, useQuery } from 'convex/react';
import { api } from '../convex/_generated/api';
import {
  prefetchAddRecipeModal,
  prefetchCategoriesPage,
  prefetchFavoritesPage,
  prefetchWeeklyPage,
  prefetchShoppingPage,
  prefetchProfilePage,
} from '../prefetch';
import { useHaptic } from '../hooks/useHaptic';
import './AppNav.css';

// Routes that should SHOW the navigation bar
const VISIBLE_NAV_PREFIXES = [
  '/tabs/',
  '/category/',
];

export const shouldShowNav = (pathname: string): boolean => {
  // Die Pro-Seite hat einen eigenen Zurück-Button und braucht Platz für die Abo-Hinweise.
  if (pathname === '/tabs/subscribe') return false;
  return VISIBLE_NAV_PREFIXES.some(prefix => pathname.startsWith(prefix));
};

const items = [
  { path: '/tabs/categories', prefetch: prefetchCategoriesPage, label: 'Kategorien', icon: <LayoutGrid />, fx: 'glow' },
  { path: '/tabs/favorites', prefetch: prefetchFavoritesPage, label: 'Favoriten', icon: <Heart />, fx: 'pop' },
  { path: '/tabs/weekly', prefetch: prefetchWeeklyPage, label: 'Woche', icon: <CalendarDays />, fx: 'spin' },
  { path: '/tabs/shopping', prefetch: prefetchShoppingPage, label: 'Einkauf', icon: <ShoppingCart />, fx: 'drop' },
  { path: '/tabs/profile', prefetch: prefetchProfilePage, label: 'Profil', icon: <UserRound />, fx: 'wave' },
] satisfies LiquidNavItem[];

const AppNav: React.FC<{
  onAddRecipe: () => void;
}> = ({ onAddRecipe }) => {
  const { pathname } = useLocation();
  const { isAuthenticated, isLoading } = useConvexAuth();
  const currentUser = useQuery(api.users.getCurrentUser);
  if (!shouldShowNav(pathname)) return null;
  return <AppNavBar pathname={pathname} showFab={isAuthenticated && !isLoading && !!currentUser} onAddRecipe={onAddRecipe} />;
};

/** Gemeinsame Leiste. Im Lab bleiben auch Links und Tastaturnavigation innerhalb der Testdaten. */
export function AppNavBar({ pathname, showFab, onAddRecipe, linkTo = path => path }: {
  pathname: string;
  showFab: boolean;
  onAddRecipe: () => void;
  linkTo?: (path: string) => string;
}) {
  const navigate = useNavigate();
  const { impact } = useHaptic();

  const active = pathname.startsWith('/category/') ? 0 : items.findIndex(item => item.path === pathname);
  const select = (index: number) => {
    const { path } = items[index];
    void impact('light');
    if (path === pathname) {
      document.querySelector(`[data-tab-scroll="${path}"]`)?.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      navigate(linkTo(path));
    }
  };

  const handleAddRecipe = () => {
    void impact('medium');
    onAddRecipe();
  };

  return (
    <div className="app-nav">
      {showFab && (
        <div className="absolute right-4 bottom-[calc(100%+8px)]">
          <button
            aria-label="Rezept hinzufügen"
            onPointerEnter={() => { void prefetchAddRecipeModal(); }}
            onFocus={() => { void prefetchAddRecipeModal(); }}
            onTouchStart={() => { void prefetchAddRecipeModal(); }}
            onClick={handleAddRecipe}
            className="touch-btn flex h-14 w-14 items-center justify-center rounded-full bg-primary text-white shadow-lg elevation-3"
            style={{
              transform: 'translateZ(0)',
              willChange: 'transform',
            }}
          >
            <span className="material-symbols-outlined text-2xl">add</span>
          </button>
        </div>
      )}

      <LiquidNavbar items={items} active={active} onSelect={select} linkTo={linkTo} />
    </div>
  );
}

export default AppNav;
