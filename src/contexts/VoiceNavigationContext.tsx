/**
 * Voice Navigation Context
 * 
 * Provides voice navigation functionality globally across the application.
 * This context wraps the useVoiceNavigation hook and exposes its state and methods
 * to all components in the app.
 */

import React, { createContext, useContext, ReactNode } from 'react';
import { useVoiceNavigation, UseVoiceNavigationReturn } from '@/hooks/useVoiceNavigation';
import { ContextExtractionResponse } from '@/api/modules/squmedAI';

interface VoiceNavigationContextType extends UseVoiceNavigationReturn {}

const VoiceNavigationContext = createContext<VoiceNavigationContextType | null>(null);

interface VoiceNavigationProviderProps {
  children: ReactNode;
  /**
   * Optional callback when context is extracted
   */
  onContextExtracted?: (context: ContextExtractionResponse) => void;
  /**
   * Debounce delay in milliseconds (default: 3000ms)
   */
  debounceDelay?: number;
  /**
   * Whether to automatically navigate (default: true)
   */
  autoNavigate?: boolean;
}

export function VoiceNavigationProvider({
  children,
  onContextExtracted,
  debounceDelay = 3000,
  autoNavigate = true,
}: VoiceNavigationProviderProps) {
  const voiceNavigation = useVoiceNavigation({
    onContextExtracted,
    debounceDelay,
    autoNavigate,
  });

  return (
    <VoiceNavigationContext.Provider value={voiceNavigation}>
      {children}
    </VoiceNavigationContext.Provider>
  );
}

/**
 * Hook to access voice navigation context
 * Must be used within a VoiceNavigationProvider
 */
export function useVoiceNavigationContext(): VoiceNavigationContextType {
  const context = useContext(VoiceNavigationContext);
  
  if (!context) {
    throw new Error('useVoiceNavigationContext must be used within a VoiceNavigationProvider');
  }
  
  return context;
}

export { VoiceNavigationContext };
