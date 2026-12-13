import { useState } from 'react';

const FAVORITES_KEY = 'dodeuce.offspring-favorites.v1';

function readFavorites(): Set<string> {
  try {
    const stored: unknown = JSON.parse(window.localStorage.getItem(FAVORITES_KEY) ?? '[]');
    return new Set(Array.isArray(stored)
      ? stored.filter((id): id is string => typeof id === 'string' && id.trim().length > 0)
      : []);
  } catch {
    return new Set();
  }
}

export function useOffspringFavorites() {
  const [favorites, setFavorites] = useState(readFavorites);
  const [storageFailed, setStorageFailed] = useState(false);

  function toggleFavorite(id: string) {
    const next = new Set(favorites);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setFavorites(next);
    try {
      window.localStorage.setItem(FAVORITES_KEY, JSON.stringify([...next]));
      setStorageFailed(false);
    } catch {
      setStorageFailed(true);
    }
  }

  return { favorites, storageFailed, toggleFavorite };
}
