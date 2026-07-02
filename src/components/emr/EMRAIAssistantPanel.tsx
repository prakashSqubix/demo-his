import React, { useState, useEffect } from 'react';
import { Sparkles, Save, Clock, Bot, User, RotateCcw, CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { format } from 'date-fns';
import { EMRData } from '@/types/emr';
import { cn } from '@/lib/utils';

interface EMRAIAssistantPanelProps {
    data?: EMRData['aiNote'];
    onSave: (note: NonNullable<EMRData['aiNote']>) => void;
    readOnly?: boolean;
    className?: string;
}

export function EMRAIAssistantPanel({ data, onSave, readOnly = false, className }: EMRAIAssistantPanelProps) {
    const [content, setContent] = useState('');
    const [isEditing, setIsEditing] = useState(false);
    const [originalContent, setOriginalContent] = useState('');
    const [lastSaved, setLastSaved] = useState<Date | null>(null);

    useEffect(() => {
        if (data) {
            setContent(data.content);
            setOriginalContent(data.originalContent);
            if (data.timestamp) {
                try {
                    setLastSaved(new Date(data.timestamp));
                } catch (e) {
                    console.error("Invalid date format", e);
                }
            }
        } else {
            // Mock initial AI generation if empty
            const mockAIContent = `**Assessment:**\nPatient presents with symptoms consistent with acute viral upper respiratory infection.\n\n**Recommendations:**\n1. Supportive care: rest, hydration.\n2. Monitor for worsening symptoms (fever > 39C, shortness of breath).\n3. Follow up if no improvement in 5-7 days.`;
            setContent(mockAIContent);
            setOriginalContent(mockAIContent);
            // We don't save immediately, let user review
        }
    }, [data]);

    const handleSave = () => {
        const now = new Date();
        onSave({
            content,
            originalContent: originalContent || content,
            isGenerated: true,
            timestamp: now.toISOString(),
            lastEditedBy: 'CurrentUser', // Ideally passed from auth context
        });
        setLastSaved(now);
        setIsEditing(false);
    };

    const hasChanges = content !== originalContent;

    return (
        <Card className={cn("border-purple-200 shadow-sm overflow-hidden", className)}>
            <CardHeader className="bg-gradient-to-r from-purple-50 to-indigo-50 border-b border-purple-100 py-3">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <div className="p-1.5 bg-gradient-to-br from-purple-500 to-indigo-600 rounded-md shadow-inner">
                            <Sparkles className="h-4 w-4 text-white" />
                        </div>
                        <div>
                            <CardTitle className="text-base font-semibold text-slate-800">AI Clinical Assistant</CardTitle>
                            <div className="flex items-center gap-2 text-xs text-slate-500">
                                <span className="flex items-center gap-1">
                                    <Bot className="h-3 w-3" /> AI Generated
                                </span>
                                {lastSaved && (
                                    <>
                                        <span>•</span>
                                        <span className="flex items-center gap-1">
                                            <Clock className="h-3 w-3" /> {format(lastSaved, 'MMM d, h:mm a')}
                                        </span>
                                    </>
                                )}
                            </div>
                        </div>
                    </div>
                    <div className="flex items-center gap-2">
                        {hasChanges && (
                            <Badge variant="secondary" className="bg-amber-100 text-amber-700 hover:bg-amber-100 border-amber-200">
                                Modified
                            </Badge>
                        )}
                        <Badge variant="outline" className="bg-white/50 backdrop-blur-sm">
                            Beta
                        </Badge>
                    </div>
                </div>
            </CardHeader>

            <CardContent className="p-0">
                <div className="relative group">
                    {isEditing ? (
                        <div className="p-4 bg-white">
                            <Textarea
                                value={content}
                                onChange={(e) => setContent(e.target.value)}
                                className="min-h-[200px] font-mono text-sm leading-relaxed border-purple-100 focus-visible:ring-purple-500 resize-none bg-slate-50/50"
                                placeholder="AI recommendations will appear here..."
                            />
                        </div>
                    ) : (
                        <div
                            className="p-4 min-h-[200px] text-sm leading-relaxed text-slate-700 whitespace-pre-wrap bg-white hover:bg-slate-50 transition-colors cursor-text"
                            onClick={() => !readOnly && setIsEditing(true)}
                        >
                            {content || <span className="text-slate-400 italic">No notes generated yet...</span>}
                        </div>
                    )}

                    {/* Overlay actions for view mode */}
                    {!isEditing && !readOnly && content && (
                        <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
                            <Button
                                size="sm"
                                variant="ghost"
                                className="h-8 w-8 p-0 rounded-full bg-white shadow-sm border"
                                onClick={() => setIsEditing(true)}
                            >
                                <Edit3 className="h-4 w-4 text-slate-500" />
                            </Button>
                        </div>
                    )}
                </div>
            </CardContent>

            {!readOnly && (
                <CardFooter className="bg-slate-50 border-t border-slate-100 py-2 px-4 flex justify-between items-center h-14">
                    <div className="text-xs text-slate-500 flex items-center gap-2">
                        {isEditing ? (
                            <span>Editing mode active</span>
                        ) : (
                            <span>Click text to edit</span>
                        )}
                    </div>

                    <div className="flex gap-2">
                        {isEditing ? (
                            <>
                                <Button
                                    size="sm"
                                    variant="ghost"
                                    onClick={() => {
                                        setContent(originalContent);
                                        setIsEditing(false);
                                    }}
                                >
                                    Cancel
                                </Button>
                                <Button
                                    size="sm"
                                    onClick={handleSave}
                                    className="bg-indigo-600 hover:bg-indigo-700 text-white gap-2 shadow-sm shadow-indigo-200"
                                >
                                    <Save className="h-4 w-4" />
                                    Save Changes
                                </Button>
                            </>
                        ) : (
                            hasChanges && (
                                <Button
                                    size="sm"
                                    variant="outline"
                                    className="gap-2 text-slate-600"
                                    onClick={() => {
                                        setContent(originalContent);
                                        // We might want to trigger a save here if we want to "revert" technically, 
                                        // but mostly this is just UI reset. 
                                        // For now let's just reset local state.
                                    }}
                                >
                                    <RotateCcw className="h-3 w-3" />
                                    Revert to Original
                                </Button>
                            )
                        )}
                    </div>
                </CardFooter>
            )}
        </Card>
    );
}

// Icon helper
function Edit3(props: any) {
    return (
        <svg
            {...props}
            xmlns="http://www.w3.org/2000/svg"
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
        >
            <path d="M12 20h9" />
            <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
        </svg>
    );
}
