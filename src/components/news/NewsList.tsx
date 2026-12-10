import { normalizeNewsUrl } from '@/lib/news';
import { Card, CardContent } from '@/components/ui/card';
import { ExternalLink } from 'lucide-react';
import { motion } from 'framer-motion';
import type { News } from '@/lib/types';
import { formatDate } from '@/lib/utils/format';

interface NewsListProps {
  news: News[];
  animate?: boolean;
}

export function NewsList({ news, animate = true }: NewsListProps) {
  return (
    <div className="space-y-4">
      {news.map((item, index) => (
        <motion.div
          key={item.id}
          {...(animate ? {
            initial: { opacity: 0, y: 20 },
            whileInView: { opacity: 1, y: 0 },
            viewport: { once: true },
            transition: { duration: 0.4, delay: index * 0.1 },
          } : {})}
        >
          <Card className="hover:shadow-lg transition-all">
            <CardContent className="p-6">
              <div className="flex items-center gap-2 text-sm text-muted-foreground mb-2">
                <time dateTime={item.published_at}>
                  {formatDate(item.published_at)}
                </time>
                <span className="text-xs px-2 py-0.5 bg-secondary rounded">
                  {item.source_name}
                </span>
              </div>

              <h3 className="text-lg font-semibold mb-2 line-clamp-2">
                {item.title}
              </h3>

              <a
                href={normalizeNewsUrl(item.url) ?? undefined}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-primary hover:underline text-sm font-medium"
              >
                記事を読む
                <ExternalLink className="w-4 h-4" />
              </a>
            </CardContent>
          </Card>
        </motion.div>
      ))}
    </div>
  );
}
