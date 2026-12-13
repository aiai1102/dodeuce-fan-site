type ListPosition = {
  key: string;
  query: string;
  favoritesOnly: boolean;
  scrollY: number;
};

let lastPosition: ListPosition | undefined;

export function rememberListPosition(position: ListPosition) {
  lastPosition = position;
}

export function getListPosition(key: string | undefined) {
  return lastPosition?.key === key ? lastPosition : undefined;
}

export type OffspringNavigationState = {
  listKey?: string;
  listSearch?: string;
};
