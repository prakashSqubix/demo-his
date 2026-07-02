/**
 * Configured Card List Component
 * 
 * Draggable list of configured cards with reorder, edit, and remove actions
 * Uses @dnd-kit for smooth drag and drop functionality
 */

import { useMemo, useState } from 'react';
import { LocalConfiguredCard } from '@/types/dashboard';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { GripVertical, Trash2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useTranslation } from 'react-i18next';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
  DragOverlay,
  DragStartEvent,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { createPortal } from 'react-dom';

interface ConfiguredCardListProps {
  cards: LocalConfiguredCard[];
  selectedCardId: string | null;
  onSelectCard: (card: LocalConfiguredCard) => void;
  onRemoveCard: (id: string) => void;
  onMoveUp: (id: string) => void;
  onMoveDown: (id: string) => void;
  onReorder?: (cards: LocalConfiguredCard[]) => void;
}

interface CardItemProps {
  card: LocalConfiguredCard;
  isSelected: boolean;
  onSelect?: (card: LocalConfiguredCard) => void;
  onRemove?: (id: string) => void;
  isOverlay?: boolean;
  dragListeners?: any;
  dragAttributes?: any;
}

// Separate component for the card visual to re-use in SortableItem and DragOverlay
const CardVisual = ({ card, isSelected, onSelect, onRemove, isOverlay, dragListeners, dragAttributes }: CardItemProps) => {
  const { t } = useTranslation();

  return (
    <Card
      className={cn(
        'transition-all duration-200 overflow-hidden border group relative',
        isSelected && !isOverlay
          ? 'ring-2 ring-primary border-primary/50 bg-accent/10 shadow-sm'
          : 'hover:border-primary/40 hover:shadow-md hover:bg-muted/5',
        isOverlay && 'shadow-2xl ring-2 ring-primary border-primary bg-background scale-105 rotate-2 cursor-grabbing opacity-90'
      )}
      onClick={() => !isOverlay && onSelect?.(card)}
    >
      <CardContent className="p-0">
        <div className="flex items-center gap-3 p-3">
          {/* Drag Handle */}
          <div
            className={cn(
              "flex-shrink-0 cursor-grab active:cursor-grabbing p-1.5 rounded-md transition-colors outline-none",
              isSelected && !isOverlay ? "text-primary bg-primary/10" : "text-muted-foreground hover:bg-muted",
              isOverlay && "cursor-grabbing"
            )}
            {...dragListeners}
            {...dragAttributes}
            onClick={(e) => e.stopPropagation()}
          >
            <GripVertical className="h-4 w-4" />
          </div>

          {/* Card Info */}
          <div className="flex-1 min-w-0 overflow-hidden cursor-pointer">
            <div className="flex items-center gap-2 mb-1">
              <h4 className={cn(
                "font-medium text-sm truncate transition-colors",
                isSelected && !isOverlay ? "text-primary font-semibold" : "text-foreground"
              )}>
                {t(`dashboard.cardTypes.${card.name}`, {
                  defaultValue: card.name.replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase())
                })}
              </h4>
            </div>

            <div className="flex items-center gap-2">
              <Badge
                variant="secondary"
                className={cn(
                  "text-[10px] h-4 px-1.5 font-normal border shadow-none",
                  isSelected && !isOverlay ? "bg-background border-primary/20" : "bg-muted text-muted-foreground"
                )}
              >
                {card.type}
              </Badge>
            </div>
          </div>

          {/* Remove Button - Hide in overlay or if no handler */}
          {onRemove && (
            <Button
              size="icon"
              variant="ghost"
              className={cn(
                "h-7 w-7 transition-colors rounded-full z-10",
                isSelected && !isOverlay ? "text-destructive hover:bg-destructive/10" : "text-muted-foreground/50 hover:text-destructive hover:bg-destructive/10"
              )}
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onRemove(card.id);
              }}
              onPointerDown={(e) => e.stopPropagation()} // Prevent drag start on button press
              aria-label={t('dashboardConfig.list.remove')}
            >
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

interface SortableCardItemProps extends Omit<CardItemProps, 'dragListeners' | 'dragAttributes'> {
  id: string;
}

const SortableCardItem = ({ id, card, isSelected, onSelect, onRemove }: SortableCardItemProps) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.3 : 1,
  };

  return (
    <div ref={setNodeRef} style={style} className="mb-3 touch-none outline-none">
      <CardVisual
        card={card}
        isSelected={isSelected}
        onSelect={onSelect}
        onRemove={onRemove}
        dragListeners={listeners}
        dragAttributes={attributes}
      />

      {isSelected && !isDragging && (
        <div className="h-4 flex justify-center -mt-2 relative z-0">
          <div className="w-0.5 h-full bg-primary/20"></div>
        </div>
      )}
    </div>
  );
};

export const ConfiguredCardList = ({
  cards,
  selectedCardId,
  onSelectCard,
  onRemoveCard,
  onReorder,
}: ConfiguredCardListProps) => {
  const { t } = useTranslation();
  const [activeId, setActiveId] = useState<string | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      }
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const cardIds = useMemo(() => cards.map(c => c.id), [cards]);
  const activeCard = useMemo(() => cards.find(c => c.id === activeId), [cards, activeId]);

  const handleDragStart = (event: DragStartEvent) => {
    setActiveId(event.active.id as string);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;

    if (over && active.id !== over.id) {
      if (onReorder) {
        const oldIndex = cards.findIndex(c => c.id === active.id);
        const newIndex = cards.findIndex(c => c.id === over.id);

        if (oldIndex !== -1 && newIndex !== -1) {
          const newCards = arrayMove([...cards], oldIndex, newIndex);
          newCards.forEach((card, index) => {
            card.order = index;
          });
          onReorder(newCards);
        }
      }
    }
    setActiveId(null);
  };

  return (
    <div className="h-full pb-10" data-testid="configured-cards">
      {cards.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-12 px-4 h-64 border-2 border-dashed rounded-lg border-muted-foreground/10 bg-muted/5 text-center">
          <div className="w-12 h-12 rounded-full bg-muted/30 flex items-center justify-center mb-3">
            <GripVertical className="h-5 w-5 text-muted-foreground/50" />
          </div>
          <p className="font-medium text-sm text-foreground/80">{t('dashboardConfig.list.noCards')}</p>
          <p className="text-sm mt-1 text-muted-foreground max-w-[12rem]">{t('dashboardConfig.list.clickToAdd')}</p>
        </div>
      ) : (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragStart={handleDragStart}
          onDragEnd={handleDragEnd}
        >
          <SortableContext
            items={cardIds}
            strategy={verticalListSortingStrategy}
          >
            <div className="space-y-1">
              {cards.map((card) => (
                <SortableCardItem
                  key={card.id}
                  id={card.id}
                  card={card}
                  isSelected={selectedCardId === card.id}
                  onSelect={onSelectCard}
                  onRemove={onRemoveCard}
                />
              ))}
            </div>
          </SortableContext>

          {createPortal(
            <DragOverlay>
              {activeCard ? (
                <div className="w-[20rem]">
                  {/* Reuse CardVisual but without functionality/listeners for the ghost image */}
                  <CardVisual
                    card={activeCard}
                    isSelected={selectedCardId === activeCard.id}
                    isOverlay
                  />
                </div>
              ) : null}
            </DragOverlay>,
            document.body
          )}
        </DndContext>
      )}
    </div>
  );
};
