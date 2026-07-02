/**
 * AI Dosage Suggestions Component
 * 
 * Displays AI-suggested dosages for medicines as editable hints.
 * This is reference-only clinical decision support.
 * Doctor-in-the-loop is enforced by design.
 * 
 * The doctor can:
 * ✅ Edit values locally in the card
 * ✅ Accept → copies (potentially edited) suggestion into editable fields
 * ✅ Modify → doctor dismisses suggestion and edits purely manually
 * ✅ Ignore → suggestion dismissed, no side effects
 * 
 * ❌ No auto-fill. Ever.
 */

import { useState } from 'react';
import { Sparkles, Check, X, Edit2, AlertTriangle } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Separator } from '@/components/ui/separator';
import { Input } from '@/components/ui/input';
import { DosageSuggestion } from '@/api/modules/dosageRecommendation';
import { Medication } from '@/types/emr';
import { FrequencySelect } from '@/components/emr/FrequencySelect';
import { DurationInput } from '@/components/emr/DurationInput';

const DOSAGE_UNIT_OPTIONS = ['mg', 'mcg', 'g', 'ml', 'IU', 'tablet', 'capsule'] as const;

interface AIDosageSuggestionsProps {
    /**
     * Array of AI-generated dosage suggestions
     * This should be kept in SEPARATE state from prescription data
     */
    suggestions: DosageSuggestion[];

    /**
     * Current pharmacy/medications array from EMR
     * Used to match suggestions to medicines
     */
    currentMedications: Medication[];

    /**
     * Callback when doctor accepts a suggestion
     * This should copy the suggestion into editable fields
     */
    onAccept: (medicineName: string, suggestion: DosageSuggestion) => void;

    /**
     * Callback when doctor dismisses a suggestion
     * Removes the suggestion from UI
     */
    onDismiss: (medicineName: string) => void;

    /**
     * Optional: Callback when doctor wants to modify
     * Can be used to focus the relevant input fields
     */
    onModify?: (medicineName: string) => void;
}

export function AIDosageSuggestions({
    suggestions,
    currentMedications,
    onAccept,
    onDismiss,
    onModify,
}: AIDosageSuggestionsProps) {
    // Track which suggestions have been dismissed
    const [dismissedSuggestions, setDismissedSuggestions] = useState<Set<string>>(new Set());

    // Filter out dismissed suggestions
    const activeSuggestions = suggestions.filter(
        (suggestion) => !dismissedSuggestions.has(suggestion.medicineName)
    );

    // Don't render if no active suggestions
    if (activeSuggestions.length === 0) {
        return null;
    }

    const handleDismiss = (medicineName: string) => {
        setDismissedSuggestions((prev) => new Set(prev).add(medicineName));
        onDismiss(medicineName);
    };

    return (
        <Card className="border-purple-200 bg-purple-50/30">
            <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                    <div className="flex items-center gap-2">
                        <div className="p-1.5 bg-gradient-to-r from-purple-500 to-blue-500 rounded-md">
                            <Sparkles className="h-4 w-4 text-white" />
                        </div>
                        <div>
                            <CardTitle className="text-base">AI Dosage Suggestions</CardTitle>
                            <CardDescription className="text-xs mt-0.5">
                                AI-suggested dosage for clinician review only
                            </CardDescription>
                        </div>
                    </div>
                    <Badge variant="outline" className="text-xs">
                        {activeSuggestions.length} {activeSuggestions.length === 1 ? 'suggestion' : 'suggestions'}
                    </Badge>
                </div>
            </CardHeader>

            <CardContent className="space-y-3">
                {/* Critical Disclaimer */}
                <Alert className="bg-amber-50 border-amber-200">
                    <AlertTriangle className="h-4 w-4 text-amber-600" />
                    <AlertDescription className="text-xs text-amber-800">
                        <strong>Clinical Decision Support:</strong> These are AI-generated suggestions only.
                        You must review, verify, and approve each recommendation before use.
                        The system suggests, you decide.
                    </AlertDescription>
                </Alert>

                <Separator />

                {/* Suggestion Cards */}
                <div className="space-y-3">
                    {activeSuggestions.map((suggestion, index) => (
                        <SuggestionCard
                            key={`${suggestion.medicineName}-${index}`}
                            suggestion={suggestion}
                            onAccept={(updatedSuggestion) => {
                                onAccept(updatedSuggestion.medicineName, updatedSuggestion);
                                handleDismiss(updatedSuggestion.medicineName);
                            }}
                            onDismiss={() => handleDismiss(suggestion.medicineName)}
                            onModify={() => {
                                if (onModify) onModify(suggestion.medicineName);
                                handleDismiss(suggestion.medicineName);
                            }}
                        />
                    ))}
                </div>

                {/* Bottom Disclaimer */}
                <div className="text-xs text-center text-muted-foreground italic pt-2 border-t">
                    All dosage recommendations are for reference only and must be verified by the prescribing clinician
                </div>
            </CardContent>
        </Card>
    );
}

/**
 * Individual Suggestion Card with Local Edit State
 */
function SuggestionCard({
    suggestion,
    onAccept,
    onDismiss,
    onModify
}: {
    suggestion: DosageSuggestion;
    onAccept: (s: DosageSuggestion) => void;
    onDismiss: () => void;
    onModify: () => void;
}) {
    const toOptionalFieldValue = (value: string | number) => value === '' ? undefined : value;

    // Local state for editing the suggestion before acceptance
    const [editValues, setEditValues] = useState({
        amount: suggestion.suggestedDosageAmount ?? '',
        unit: suggestion.suggestedDosageUnit ?? '',
        frequency: suggestion.suggestedFrequency ?? '',
        duration: suggestion.suggestedDuration ?? '',
        durationType: suggestion.suggestedDurationType ?? '',
        instructions: suggestion.suggestedInstructions ?? '',
    });

    const hasChanges =
        editValues.amount != (suggestion.suggestedDosageAmount ?? '') ||
        editValues.unit != (suggestion.suggestedDosageUnit ?? '') ||
        editValues.frequency != (suggestion.suggestedFrequency ?? '') ||
        editValues.duration != (suggestion.suggestedDuration ?? '') ||
        editValues.durationType != (suggestion.suggestedDurationType ?? '') ||
        editValues.instructions != (suggestion.suggestedInstructions ?? '');

    const handleAcceptClick = () => {
        // Construct updated suggestion object
        const updated: DosageSuggestion = {
            ...suggestion,
            suggestedDosageAmount: toOptionalFieldValue(editValues.amount),
            suggestedDosageUnit: toOptionalFieldValue(editValues.unit) as string | undefined,
            suggestedFrequency: toOptionalFieldValue(editValues.frequency) as string | undefined,
            suggestedDuration: toOptionalFieldValue(editValues.duration),
            suggestedDurationType: toOptionalFieldValue(editValues.durationType) as string | undefined,
            suggestedInstructions: toOptionalFieldValue(editValues.instructions) as string | undefined,
        };
        onAccept(updated);
    };

    return (
        <Card className="border-purple-100">
            <CardContent className="p-4 space-y-3">
                {/* Header */}
                <div className="flex items-start justify-between">
                    <div>
                        <p className="font-semibold text-sm">{suggestion.medicineName}</p>
                        {suggestion.confidence && (
                            <Badge
                                variant="outline"
                                className={`text-xs mt-1 ${suggestion.confidence === 'high'
                                    ? 'border-green-300 text-green-700'
                                    : suggestion.confidence === 'medium'
                                        ? 'border-yellow-300 text-yellow-700'
                                        : 'border-gray-300 text-gray-700'
                                    }`}
                            >
                                {suggestion.confidence} confidence
                            </Badge>
                        )}
                    </div>
                </div>

                {/* Editable Fields */}
                <div className="bg-white rounded-md p-3 space-y-2 border border-dashed border-purple-200">
                    <p className="text-xs font-medium text-purple-700 italic flex items-center gap-1 justify-between">
                        <span className="flex items-center gap-1"><Sparkles className="h-3 w-3" /> Suggested Dosage</span>
                        <span className="text-[10px] text-muted-foreground font-normal not-italic">Editable</span>
                    </p>

                    <div className="grid grid-cols-12 gap-2 text-xs">
                        {/* Amount & Unit */}
                        <div className="col-span-6">
                            <label className="text-[10px] text-muted-foreground block mb-0.5">Amount</label>
                            <div className="flex gap-1 rounded-md border bg-background px-1">
                                <Input
                                    value={editValues.amount}
                                    onChange={(e) => setEditValues(prev => ({ ...prev, amount: e.target.value }))}
                                    placeholder="Amount"
                                    type="number"
                                    className="border-0 shadow-none focus-visible:ring-1 h-8 p-2 w-20 text-sm"
                                />
                                <select
                                    value={editValues.unit}
                                    onChange={(e) => setEditValues(prev => ({ ...prev, unit: e.target.value }))}
                                    className="h-8 text-sm bg-transparent border-0 focus:ring-1 focus:ring-ring rounded-md"
                                    aria-label="Dosage Unit"
                                >
                                    <option value="">Unit</option>
                                    {DOSAGE_UNIT_OPTIONS.map((unit) => (
                                        <option key={unit} value={unit}>{unit}</option>
                                    ))}
                                </select>
                            </div>
                        </div>

                        {/* Frequency */}
                        <div className="col-span-6">
                            <label className="text-[10px] text-muted-foreground block mb-0.5">Frequency</label>
                            <div className="rounded-md border bg-background px-1">
                                <FrequencySelect
                                    value={String(editValues.frequency)}
                                    onChange={(value) => setEditValues(prev => ({ ...prev, frequency: value }))}
                                    className="h-8"
                                    placeholder="Frequency"
                                />
                            </div>
                        </div>

                        {/* Duration */}
                        <div className="col-span-6">
                            <label className="text-[10px] text-muted-foreground block mb-0.5">Duration</label>
                            <div className="rounded-md border bg-background px-1">
                                <DurationInput
                                    duration={String(editValues.duration)}
                                    durationType={String(editValues.durationType)}
                                    onChangeDuration={(value) => setEditValues(prev => ({ ...prev, duration: value }))}
                                    onChangeDurationType={(value) => setEditValues(prev => ({ ...prev, durationType: value }))}
                                    className="h-8"
                                />
                            </div>
                        </div>
                        <div className="col-span-6">
                            <label className="text-[10px] text-muted-foreground block mb-0.5">Instructions</label>
                            <Input
                                value={editValues.instructions}
                                onChange={(e) => setEditValues(prev => ({ ...prev, instructions: e.target.value }))}
                                className="h-8 text-sm"
                                placeholder="Special Instructions"
                            />
                        </div>
                    </div>
                </div>

                {/* Rationale (if provided) */}
                {suggestion.rationale && (
                    <div className="bg-blue-50 rounded p-2">
                        <p className="text-xs text-blue-900">
                            <strong>Rationale:</strong> {suggestion.rationale}
                        </p>
                    </div>
                )}

                {/* Warnings (if any) */}
                {suggestion.warnings && suggestion.warnings.length > 0 && (
                    <Alert variant="destructive" className="py-2">
                        <AlertTriangle className="h-3 w-3" />
                        <AlertDescription className="text-xs">
                            <strong>Warnings:</strong>
                            <ul className="list-disc list-inside mt-1">
                                {suggestion.warnings.map((warning, idx) => (
                                    <li key={idx}>{warning}</li>
                                ))}
                            </ul>
                        </AlertDescription>
                    </Alert>
                )}

                {/* Action Buttons */}
                <div className="flex gap-2 pt-2 border-t">
                    <Button
                        size="sm"
                        variant="default"
                        className="flex-1 bg-green-600 hover:bg-green-700"
                        onClick={handleAcceptClick}
                    >
                        <Check className="h-3 w-3 mr-1" />
                        {hasChanges ? 'Accept Changes' : 'Accept'}
                    </Button>

                    <Button
                        size="sm"
                        variant="outline"
                        className="flex-1"
                        onClick={onModify}
                    >
                        <Edit2 className="h-3 w-3 mr-1" />
                        Manual
                    </Button>

                    <Button
                        size="sm"
                        variant="ghost"
                        className="flex-1 text-gray-600 hover:text-gray-900"
                        onClick={onDismiss}
                    >
                        <X className="h-3 w-3 mr-1" />
                        Ignore
                    </Button>
                </div>
            </CardContent>
        </Card>
    );
}
