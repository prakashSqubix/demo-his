import { useState, useMemo } from 'react';
import { CardCatalogItem, CardType } from '@/types/dashboard';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Plus,
  Search,
  BarChart3,
  Table2,
  List,
  Activity,
  UserPlus,
  Users,
  CalendarCheck,
  Calendar,
  Check,
  CheckCircle2,
  LayoutGrid,
  Filter
} from 'lucide-react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/utils';
import { motion, AnimatePresence } from 'framer-motion';

interface CardCatalogProps {
  cards: CardCatalogItem[];
  onAddCard: (card: CardCatalogItem) => void;
  isLoading?: boolean;
  addedCardIds?: string[];
}

const getCardIcon = (type: string) => {
  switch (type) {
    case 'count':
      return <Users className="h-4 w-4" />;
    case 'chart':
      return <BarChart3 className="h-4 w-4" />;
    case 'table':
      return <Table2 className="h-4 w-4" />;
    case 'list':
      return <List className="h-4 w-4" />;
    case 'metric':
      return <Activity className="h-4 w-4" />;
    case 'recent-patients':
      return <UserPlus className="h-4 w-4" />;
    case 'today-count':
    case 'today-appointments-count':
      return <CalendarCheck className="h-4 w-4" />;
    case 'this-week-count':
    case 'this-month-count':
      return <Calendar className="h-4 w-4" />;
    default:
      return <Activity className="h-4 w-4" />;
  }
};

const getCardColor = (type: string) => {
  switch (type) {
    case 'count':
    case 'today-count':
      return 'text-blue-500 bg-blue-500/10 border-blue-500/20';
    case 'chart':
      return 'text-purple-500 bg-purple-500/10 border-purple-500/20';
    case 'table':
      return 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20';
    case 'list':
      return 'text-amber-500 bg-amber-500/10 border-amber-500/20';
    default:
      return 'text-slate-500 bg-slate-500/10 border-slate-500/20';
  }
};

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.05
    }
  }
};

const cardVariants = {
  hidden: { y: 10, opacity: 0 },
  visible: {
    y: 0,
    opacity: 1,
    transition: {
      type: "spring",
      stiffness: 100,
      damping: 15
    }
  },
  hover: {
    y: -4,
    boxShadow: "0 10px 30px -10px rgba(0,0,0,0.1)",
    transition: { type: "spring", stiffness: 400, damping: 10 }
  }
};

export const CardCatalog = ({ cards, onAddCard, isLoading, addedCardIds = [] }: CardCatalogProps) => {
  const { t } = useTranslation();
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState<CardType | 'all'>('all');

  const filteredCards = useMemo(() => {
    if (!Array.isArray(cards)) {
      return [];
    }
    return cards.filter((card) => {
      const matchesSearch = card.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        card.description?.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesType = filterType === 'all' || card.type === filterType;
      return matchesSearch && matchesType;
    });
  }, [cards, searchQuery, filterType]);

  const getCardTypeLabel = (type: string) => {
    // ... existing logic simplified or updated
    return t(`dashboard.cardTypes.${type}`, { defaultValue: type.replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase()) });
  };

  const cardTypes: Array<{ value: CardType | 'all'; label: string }> = [
    { value: 'all', label: t('dashboardConfig.types.all') },
    { value: 'metric', label: t('dashboardConfig.types.metric') },
    { value: 'chart', label: t('dashboardConfig.types.chart') },
    { value: 'table', label: t('dashboardConfig.types.table') },
    { value: 'list', label: t('dashboardConfig.types.list') },
    { value: 'custom', label: t('dashboardConfig.types.custom') },
  ];

  return (
    <div className="flex flex-col h-full bg-background/50 rounded-xl border-none shadow-none" data-testid="card-catalog">
      {/* Search & Filter Bar */}
      <div className="pb-6 space-y-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1 group">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground group-focus-within:text-primary transition-colors" />
            <Input
              placeholder={t('dashboardConfig.catalog.search')}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 w-full bg-background/80 border-muted-foreground/20 focus:border-primary/50 shadow-sm transition-all rounded-lg h-10"
            />
          </div>

          <div className="relative w-full sm:w-[180px]">
            <div className="absolute left-3 top-1/2 transform -translate-y-1/2 z-10 pointer-events-none">
              <Filter className="h-3.5 w-3.5 text-muted-foreground" />
            </div>
            <Select value={filterType} onValueChange={(value) => setFilterType(value as CardType | 'all')}>
              <SelectTrigger className="pl-9 w-full bg-background/80 border-muted-foreground/20 shadow-sm rounded-lg h-10">
                <SelectValue placeholder={t('dashboardConfig.catalog.filter')} />
              </SelectTrigger>
              <SelectContent>
                {cardTypes.map((type) => (
                  <SelectItem key={type.value} value={type.value}>
                    {type.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      <ScrollArea className="flex-1 -mx-2 px-2">
        <div className="pb-4">
          {isLoading ? (
            <div className="text-center text-muted-foreground py-12 flex flex-col items-center">
              <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center mb-4 animate-pulse">
                <LayoutGrid className="h-6 w-6 text-primary/50" />
              </div>
              <p className="font-medium animate-pulse">{t('dashboardConfig.catalog.loading')}</p>
            </div>
          ) : filteredCards.length === 0 ? (
            <div className="text-center text-muted-foreground py-16 flex flex-col items-center rounded-xl bg-muted/30 border-2 border-dashed border-muted">
              <Search className="h-10 w-10 mb-4 opacity-30" />
              <p className="font-medium text-lg text-foreground/80">{t('dashboardConfig.catalog.noCards')}</p>
              <p className="text-sm mt-1 max-w-[15rem]">Your search did not match any available widgets.</p>
              <Button
                variant="link"
                className="mt-2 text-primary"
                onClick={() => { setSearchQuery(''); setFilterType('all'); }}
              >
                Clear Filters
              </Button>
            </div>
          ) : (
            <motion.div
              className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4"
              variants={containerVariants}
              initial="hidden"
              animate="visible"
            >
              {filteredCards.map((card) => {
                const isAdded = addedCardIds.includes(card._id);
                const colorStyles = getCardColor(card.type);

                return (
                  <motion.div
                    key={card._id}
                    variants={cardVariants}
                    whileHover="hover"
                    layoutId={card._id}
                  >
                    <Card
                      className={cn(
                        "group relative overflow-hidden transition-all duration-300 border h-full flex flex-col",
                        isAdded
                          ? "bg-muted/30 border-dashed border-muted-foreground/30 opacity-70 hover:opacity-100"
                          : "hover:border-primary/50 bg-background/50 backdrop-blur-sm"
                      )}
                    >
                      {/* Selection Indicator */}
                      <AnimatePresence>
                        {isAdded && (
                          <motion.div
                            initial={{ scale: 0, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            className="absolute top-2 right-2 z-20"
                          >
                            <Badge variant="default" className="bg-primary hover:bg-primary gap-1 pl-1.5 pr-2 shadow-sm font-medium">
                              <Check className="h-3 w-3" />
                              Added
                            </Badge>
                          </motion.div>
                        )}
                      </AnimatePresence>

                      <CardHeader className="p-4 flex-none">
                        <div className="flex items-start justify-between gap-3 relative z-10">
                          <div className={cn("p-2 rounded-lg transition-colors border shadow-sm", colorStyles)}>
                            {getCardIcon(card.type)}
                          </div>

                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between mb-1">
                              <Badge variant="secondary" className="text-[10px] h-5 px-1.5 bg-muted/50 text-muted-foreground font-normal border-none">
                                {card.category || 'General'}
                              </Badge>
                            </div>
                            <CardTitle className={cn(
                              "text-base font-bold leading-tight line-clamp-1",
                              isAdded && "text-muted-foreground"
                            )}>
                              {t(`dashboard.cardTypes.${card.name}`, {
                                defaultValue: card.name.replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase())
                              })}
                            </CardTitle>
                          </div>
                        </div>
                      </CardHeader>

                      <CardContent className="p-4 pt-0 flex-1 flex flex-col relative z-10">
                        <CardDescription className="text-xs line-clamp-2 min-h-[2.5rem] mb-4">
                          {card.description || "No description available for this widget."}
                        </CardDescription>

                        <div className="mt-auto pt-3 border-t border-border/40 flex items-center justify-between">
                          <span className="text-[10px] text-muted-foreground font-medium uppercase tracking-wider flex items-center gap-1.5">
                            <div className={cn("w-1.5 h-1.5 rounded-full", isAdded ? "bg-muted-foreground" : "bg-green-500 animate-pulse")} />
                            {card.type} Widget
                          </span>

                          {isAdded ? (
                            <Button
                              size="sm"
                              variant="ghost"
                              className="h-7 text-xs shadow-none cursor-default hover:bg-transparent text-muted-foreground px-2"
                              disabled
                            >
                              <CheckCircle2 className="h-3.5 w-3.5 mr-1" />
                              Configured
                            </Button>
                          ) : (
                            <Button
                              size="sm"
                              variant="default"
                              onClick={() => onAddCard(card)}
                              className="h-7 text-xs shadow-sm bg-primary/90 hover:bg-primary hover:scale-105 transition-all duration-200"
                            >
                              <Plus className="h-3 w-3 mr-1" />
                              Add
                            </Button>
                          )}
                        </div>
                      </CardContent>

                      {/* Decorative Background for non-added cards */}
                      {!isAdded && (
                        <div className="absolute inset-0 bg-gradient-to-br from-transparent via-transparent to-primary/5 pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                      )}
                    </Card>
                  </motion.div>
                );
              })}
            </motion.div>
          )}
        </div>
      </ScrollArea>
    </div>
  );
};
