/**
 * ConfiguredCardList Unit Tests
 * 
 * Tests for card list reordering and interactions
 */

import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { ConfiguredCardList } from '../ConfiguredCardList';
import { LocalConfiguredCard } from '@/types/dashboard';

describe('ConfiguredCardList', () => {
  const mockOnSelectCard = vi.fn();
  const mockOnRemoveCard = vi.fn();
  const mockOnMoveUp = vi.fn();
  const mockOnMoveDown = vi.fn();

  const sampleCards: LocalConfiguredCard[] = [
    {
      id: '1',
      cardId: 'card-1',
      name: 'Card One',
      type: 'metric',
      inputValue: {},
      order: 0,
    },
    {
      id: '2',
      cardId: 'card-2',
      name: 'Card Two',
      type: 'chart',
      description: 'A chart card',
      inputValue: {},
      order: 1,
    },
    {
      id: '3',
      cardId: 'card-3',
      name: 'Card Three',
      type: 'table',
      inputValue: {},
      order: 2,
    },
  ];

  it('renders all configured cards', () => {
    render(
      <ConfiguredCardList
        cards={sampleCards}
        selectedCardId={null}
        onSelectCard={mockOnSelectCard}
        onRemoveCard={mockOnRemoveCard}
        onMoveUp={mockOnMoveUp}
        onMoveDown={mockOnMoveDown}
      />
    );

    expect(screen.getByText('Card One')).toBeInTheDocument();
    expect(screen.getByText('Card Two')).toBeInTheDocument();
    expect(screen.getByText('Card Three')).toBeInTheDocument();
  });

  it('shows card count', () => {
    render(
      <ConfiguredCardList
        cards={sampleCards}
        selectedCardId={null}
        onSelectCard={mockOnSelectCard}
        onRemoveCard={mockOnRemoveCard}
        onMoveUp={mockOnMoveUp}
        onMoveDown={mockOnMoveDown}
      />
    );

    expect(screen.getByText('3 cards configured')).toBeInTheDocument();
  });

  it('highlights selected card', () => {
    const { container } = render(
      <ConfiguredCardList
        cards={sampleCards}
        selectedCardId="2"
        onSelectCard={mockOnSelectCard}
        onRemoveCard={mockOnRemoveCard}
        onMoveUp={mockOnMoveUp}
        onMoveDown={mockOnMoveDown}
      />
    );

    const selectedCard = screen.getByText('Card Two').closest('[role="button"]');
    expect(selectedCard).toHaveClass('ring-2', 'ring-primary');
  });

  it('calls onSelectCard when card is clicked', () => {
    render(
      <ConfiguredCardList
        cards={sampleCards}
        selectedCardId={null}
        onSelectCard={mockOnSelectCard}
        onRemoveCard={mockOnRemoveCard}
        onMoveUp={mockOnMoveUp}
        onMoveDown={mockOnMoveDown}
      />
    );

    const card = screen.getByText('Card One').closest('[role="button"]');
    fireEvent.click(card!);

    expect(mockOnSelectCard).toHaveBeenCalledWith(sampleCards[0]);
  });

  it('calls onRemoveCard when remove button is clicked', () => {
    render(
      <ConfiguredCardList
        cards={sampleCards}
        selectedCardId={null}
        onSelectCard={mockOnSelectCard}
        onRemoveCard={mockOnRemoveCard}
        onMoveUp={mockOnMoveUp}
        onMoveDown={mockOnMoveDown}
      />
    );

    const removeButtons = screen.getAllByLabelText(/Remove card/i);
    fireEvent.click(removeButtons[0]);

    expect(mockOnRemoveCard).toHaveBeenCalledWith('1');
  });

  it('calls onMoveUp when move up button is clicked', () => {
    render(
      <ConfiguredCardList
        cards={sampleCards}
        selectedCardId={null}
        onSelectCard={mockOnSelectCard}
        onRemoveCard={mockOnRemoveCard}
        onMoveUp={mockOnMoveUp}
        onMoveDown={mockOnMoveDown}
      />
    );

    const moveUpButtons = screen.getAllByLabelText(/Move up/i);
    fireEvent.click(moveUpButtons[1]); // Click on second card's move up

    expect(mockOnMoveUp).toHaveBeenCalledWith('2');
  });

  it('calls onMoveDown when move down button is clicked', () => {
    render(
      <ConfiguredCardList
        cards={sampleCards}
        selectedCardId={null}
        onSelectCard={mockOnSelectCard}
        onRemoveCard={mockOnRemoveCard}
        onMoveUp={mockOnMoveUp}
        onMoveDown={mockOnMoveDown}
      />
    );

    const moveDownButtons = screen.getAllByLabelText(/Move down/i);
    fireEvent.click(moveDownButtons[0]); // Click on first card's move down

    expect(mockOnMoveDown).toHaveBeenCalledWith('1');
  });

  it('disables move up button for first card', () => {
    render(
      <ConfiguredCardList
        cards={sampleCards}
        selectedCardId={null}
        onSelectCard={mockOnSelectCard}
        onRemoveCard={mockOnRemoveCard}
        onMoveUp={mockOnMoveUp}
        onMoveDown={mockOnMoveDown}
      />
    );

    const moveUpButtons = screen.getAllByLabelText(/Move up/i);
    expect(moveUpButtons[0]).toBeDisabled();
  });

  it('disables move down button for last card', () => {
    render(
      <ConfiguredCardList
        cards={sampleCards}
        selectedCardId={null}
        onSelectCard={mockOnSelectCard}
        onRemoveCard={mockOnRemoveCard}
        onMoveUp={mockOnMoveUp}
        onMoveDown={mockOnMoveDown}
      />
    );

    const moveDownButtons = screen.getAllByLabelText(/Move down/i);
    expect(moveDownButtons[moveDownButtons.length - 1]).toBeDisabled();
  });

  it('shows empty state when no cards configured', () => {
    render(
      <ConfiguredCardList
        cards={[]}
        selectedCardId={null}
        onSelectCard={mockOnSelectCard}
        onRemoveCard={mockOnRemoveCard}
        onMoveUp={mockOnMoveUp}
        onMoveDown={mockOnMoveDown}
      />
    );

    expect(screen.getByText(/No cards configured yet/i)).toBeInTheDocument();
  });

  it('supports keyboard navigation with arrow keys', () => {
    render(
      <ConfiguredCardList
        cards={sampleCards}
        selectedCardId={null}
        onSelectCard={mockOnSelectCard}
        onRemoveCard={mockOnRemoveCard}
        onMoveUp={mockOnMoveUp}
        onMoveDown={mockOnMoveDown}
      />
    );

    const secondCard = screen.getByText('Card Two').closest('[role="button"]');
    
    // Simulate arrow up key
    fireEvent.keyDown(secondCard!, { key: 'ArrowUp' });
    expect(mockOnMoveUp).toHaveBeenCalledWith('2');

    // Simulate arrow down key
    fireEvent.keyDown(secondCard!, { key: 'ArrowDown' });
    expect(mockOnMoveDown).toHaveBeenCalledWith('2');
  });
});
