/**
 * Voice Navigation Button Component
 * 
 * A floating microphone button that provides voice-based navigation.
 * Features:
 * - Animated pulse effect when listening (Blue for passive, Red for active)
 * - Visual feedback for different states (idle, listening, processing)
 * - Transcript display during voice input
 * - Support for both click and hold-to-talk modes
 */

import { useState, useEffect } from 'react';
import { 
  Mic, 
  MicOff, 
  Loader2,
  AudioWaveform,
  X,
  Send,
  Keyboard,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { useVoiceNavigationContext } from '@/contexts/VoiceNavigationContext';
import { SQUMED_AI_CONFIG } from '@/api/config';

interface VoiceNavigationButtonProps {
  /**
   * Position of the floating button
   */
  position?: 'bottom-right' | 'bottom-left' | 'bottom-center';
  /**
   * Additional CSS classes
   */
  className?: string;
  /**
   * Whether to show the text input option
   */
  showTextInput?: boolean;
}

export function VoiceNavigationButton({
  position = 'bottom-right',
  className,
  showTextInput = true,
}: VoiceNavigationButtonProps) {
  const {
    startListening,
    stopListening,
    toggleListening,
    status,
    transcript,
    isListening,
    isSupported,
    isEnabled,
    error,
    reset,
    sendQuery,
    isAwake,
    isModalOpen,
    closeModal,
    setModalOpen,
    conversationHistory,
  } = useVoiceNavigationContext();

  const [textInput, setTextInput] = useState('');
  const [showTextMode, setShowTextMode] = useState(false);

  // Sync internal open state with context modal state
  // We don't use local isOpen anymore, we rely on context
  
  // Don't render if AI is not enabled
  if (!isEnabled) {
    return null;
  }

  const positionClasses = {
    'bottom-right': 'right-6 bottom-6',
    'bottom-left': 'left-6 bottom-6',
    'bottom-center': 'left-1/2 -translate-x-1/2 bottom-6',
  };

  const handleMicClick = () => {
    if (status === 'processing') return;
    
    // Toggle modal instead of just listening
    if (isModalOpen) {
      closeModal();
    } else {
      // Logic for manual open
      if (!isListening) {
        startListening();
      }
      setModalOpen(true);
    }
  };

  const handleTextSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!textInput.trim()) return;
    
    await sendQuery(textInput.trim());
    setTextInput('');
    // Don't close modal on text submit, as it might be part of conversation
    // setShowTextMode(false); 
  };

  const handleClose = () => {
    closeModal();
    setShowTextMode(false);
    setTextInput('');
  };

  const getStatusColor = () => {
    switch (status) {
      case 'listening':
        return 'bg-red-500 hover:bg-red-600';
      case 'processing':
        return 'bg-blue-500 hover:bg-blue-600';
      case 'navigating':
        return 'bg-green-500 hover:bg-green-600';
      case 'error':
        return 'bg-orange-500 hover:bg-orange-600';
      default:
        // Idle but listening = Blue (Passive)
        if (isListening) return 'bg-blue-400 hover:bg-blue-500';
        return 'bg-gradient-to-r from-purple-500 to-blue-500 hover:from-purple-600 hover:to-blue-600';
    }
  };

  const getStatusIcon = () => {
    switch (status) {
      case 'listening':
        return <AudioWaveform className="h-6 w-6 text-white animate-pulse" />;
      case 'processing':
        return <Loader2 className="h-6 w-6 text-white animate-spin" />;
      case 'error':
        return <MicOff className="h-6 w-6 text-white" />;
      default:
        return <Mic className="h-6 w-6 text-white" />;
    }
  };

  const getStatusText = () => {
    switch (status) {
      case 'listening':
        return isAwake ? 'Listening...' : 'Waiting for "Clinica"...';
      case 'processing':
        return 'Thinking...';
      case 'navigating':
        return 'Navigating...';
      case 'error':
        return 'Error';
      default:
        return 'Voice Assistant';
    }
  };

  return (
    <div className={cn('fixed z-50', positionClasses[position], className)}>
      <Popover open={isModalOpen} onOpenChange={(open) => !open && closeModal()}>
        <PopoverTrigger asChild>
          <div className="relative">
            {/* Pulse animation when Active (Awake) */}
            {isListening && isAwake && (
              <>
                <div className="absolute inset-0 animate-ping rounded-full bg-red-400/50" />
                <div className="absolute inset-0 animate-pulse rounded-full bg-red-400/30" />
              </>
            )}
            
            {/* Subtle Pulse when Passive listening */}
            {isListening && !isAwake && (
               <div className="absolute inset-0 animate-pulse rounded-full bg-blue-400/30 duration-1000" />
            )}
             
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  size="lg"
                  className={cn(
                    'h-14 w-14 rounded-full shadow-lg transition-all duration-300',
                    'hover:scale-110 active:scale-95',
                    getStatusColor(),
                    isListening && isAwake && 'ring-4 ring-red-300 ring-opacity-50'
                  )}
                  onClick={handleMicClick}
                >
                  {getStatusIcon()}
                </Button>
              </TooltipTrigger>
              <TooltipContent side="left">
                <p>{isSupported ? getStatusText() : 'Voice not supported'}</p>
              </TooltipContent>
            </Tooltip>
          </div>
        </PopoverTrigger>

        <PopoverContent 
          side="top" 
          align="end" 
          className="w-96 p-4 max-h-[80vh] flex flex-col"
          sideOffset={8}
        >
          <div className="space-y-4 flex flex-col h-full">
            {/* Header */}
            <div className="flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2">
                <div className="p-1.5 bg-gradient-to-r from-purple-500 to-blue-500 rounded-lg">
                  <Mic className="h-4 w-4 text-white" />
                </div>
                <span className="font-semibold">Clinica Assistant</span>
              </div>
              <Button
                size="icon"
                variant="ghost"
                className="h-6 w-6"
                onClick={handleClose}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>

            {/* Conversation History */}
            <div className="flex-1 overflow-y-auto space-y-3 min-h-[150px] max-h-[300px] p-2 bg-muted/20 rounded-md">
              {conversationHistory.length === 0 ? (
                 <div className="h-full flex flex-col items-center justify-center text-muted-foreground text-sm opacity-60">
                    <AudioWaveform className="h-8 w-8 mb-2 opacity-50" />
                    <p>I'm listening...</p>
                 </div>
              ) : (
                conversationHistory.map((msg, i) => (
                  <div 
                    key={i} 
                    className={cn(
                      "flex flex-col max-w-[85%]", 
                      msg.role === 'user' ? "self-end items-end ml-auto" : "self-start items-start mr-auto"
                    )}
                  >
                    <div className={cn(
                      "px-3 py-2 rounded-lg text-sm",
                      msg.role === 'user' 
                        ? "bg-primary text-primary-foreground rounded-tr-none" 
                        : "bg-muted rounded-tl-none"
                    )}>
                      {msg.text}
                    </div>
                    <span className="text-[10px] text-muted-foreground mt-1 px-1">
                      {msg.role === 'user' ? 'You' : 'Clinica'}
                    </span>
                  </div>
                ))
              )}
              {/* Active Transcript (Live) */}
              {isAwake && transcript && (
                <div className="flex flex-col max-w-[85%] self-end items-end ml-auto">
                   <div className="px-3 py-2 rounded-lg text-sm bg-primary/70 text-primary-foreground rounded-tr-none animate-pulse">
                     {transcript}...
                   </div>
                </div>
              )}
               {/* Processing Indicator */}
               {status === 'processing' && (
                <div className="flex flex-col max-w-[85%] self-start items-start mr-auto">
                   <div className="px-3 py-2 rounded-lg text-sm bg-muted rounded-tl-none flex items-center gap-2">
                     <Loader2 className="h-3 w-3 animate-spin" />
                     Thinking...
                   </div>
                </div>
              )}
            </div>

            {/* Status Footer */}
            <div className="shrink-0 pt-2 border-t">
              <div className="flex gap-2">
                <Button
                    variant="outline"
                    className="flex-1 text-xs h-9"
                    onClick={() => setShowTextMode(!showTextMode)}
                >
                    <Keyboard className="h-3 w-3 mr-2" />
                    {showTextMode ? 'Hide Keyboard' : 'Type Message'}
                </Button>
                {/* Listening Indicator / Status */}
                <div className="flex items-center justify-center bg-muted/50 rounded-md px-3 h-9 min-w-[100px]">
                    {status === 'listening' ? (
                       <span className="flex items-center gap-2 text-xs text-red-500 font-medium">
                          <span className="relative flex h-2 w-2">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                            <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500"></span>
                          </span>
                          Listening
                       </span>
                    ) : (
                       <span className="text-xs text-muted-foreground">{getStatusText()}</span>
                    )}
                </div>
              </div>

              {/* Text Input */}
              {showTextMode && (
                <form onSubmit={handleTextSubmit} className="flex gap-2 mt-3 animate-in fade-in slide-in-from-bottom-2">
                  <Input
                    placeholder="Type your message..."
                    value={textInput}
                    onChange={(e) => setTextInput(e.target.value)}
                    disabled={status === 'processing'}
                    className="flex-1 h-9 text-sm"
                    autoFocus
                  />
                  <Button
                    type="submit"
                    size="icon"
                    className="h-9 w-9"
                    disabled={!textInput.trim() || status === 'processing'}
                  >
                    <Send className="h-4 w-4" />
                  </Button>
                </form>
              )}
            </div>
          </div>
        </PopoverContent>
      </Popover>
    </div>
  );
}
