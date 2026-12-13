import { Star } from 'lucide-react';
import { Button } from '@/components/ui/button';

export function OffspringFavoriteButton({ name, selected, onToggle }: {
  name: string;
  selected: boolean;
  onToggle: () => void;
}) {
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      className="h-11 w-11 shrink-0 text-gray-500 hover:text-amber-700 md:h-9 md:w-9"
      aria-label={`${name}を気になる馬にする`}
      aria-pressed={selected}
      onClick={onToggle}
    >
      <Star
        aria-hidden="true"
        className={selected ? 'h-5 w-5 fill-amber-400 text-amber-700' : 'h-5 w-5'}
      />
    </Button>
  );
}

