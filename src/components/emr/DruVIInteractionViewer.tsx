import {
    Sheet,
    SheetContent,
    SheetDescription,
    SheetHeader,
    SheetTitle,
} from "@/components/ui/sheet";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
    Accordion,
    AccordionContent,
    AccordionItem,
    AccordionTrigger
} from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { CheckCircle2, AlertTriangle, AlertOctagon, Info, ExternalLink } from "lucide-react";
import { DruVICheckResponse, DrugInteractionDetail } from "@/api/modules/druvi";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";

interface DruVIInteractionViewerProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    data: DruVICheckResponse | null;
}

export function DruVIInteractionViewer({ open, onOpenChange, data }: DruVIInteractionViewerProps) {
    if (!data) return null;

    const interactions = data.interactions?.["drug-drug"] || [];
    const foodInteractions = data.interactions?.["drug-food"] || []; // Assuming generic for now
    const hasInteractions = interactions.length > 0 || foodInteractions.length > 0;

    const getSeverityColor = (severity: string) => {
        switch (severity?.toLowerCase()) {
            case 'major':
            case 'severe':
            case 'contraindicated':
                return 'destructive'; // Red
            case 'moderate':
                return 'warning'; // Yellow/Orange often mapped to secondary or specific warning class
            case 'minor':
            case 'mild':
                return 'secondary'; // Grey/Blue
            default:
                return 'outline';
        }
    };

    const getSeverityIcon = (severity: string) => {
        switch (severity?.toLowerCase()) {
            case 'major':
            case 'severe':
            case 'contraindicated':
                return <AlertOctagon className="h-4 w-4 text-destructive" />;
            case 'moderate':
                return <AlertTriangle className="h-4 w-4 text-warning" />; // Ensure text-warning class exists or use style
            case 'minor':
            case 'mild':
                return <Info className="h-4 w-4 text-muted-foreground" />;
            default:
                return <CheckCircle2 className="h-4 w-4 text-green-500" />;
        }
    };

    return (
        <Sheet open={open} onOpenChange={onOpenChange}>
            <SheetContent className="w-[400px] sm:w-[600px] overflow-y-auto">
                <SheetHeader className="mb-6">
                    <div className="flex items-center gap-2">
                        {hasInteractions ? (
                            <AlertTriangle className="h-6 w-6 text-destructive" />
                        ) : (
                            <CheckCircle2 className="h-6 w-6 text-green-500" />
                        )}
                        <SheetTitle>Interaction Analysis</SheetTitle>
                    </div>
                    <SheetDescription>
                        Review potential drug-drug and drug-food interactions.
                    </SheetDescription>
                </SheetHeader>

                {!hasInteractions ? (
                    <div className="flex flex-col items-center justify-center p-8 text-center border-2 border-dashed rounded-lg bg-muted/20">
                        <CheckCircle2 className="w-12 h-12 text-green-500 mb-4" />
                        <h3 className="text-lg font-semibold mb-2">No Interactions Found</h3>
                        <p className="text-muted-foreground text-sm">
                            No significant interactions were detected among the prescribed medications.
                        </p>
                        {data.message && <p className="text-xs text-muted-foreground mt-4 italic">{data.message}</p>}
                    </div>
                ) : (
                    <ScrollArea className="h-[calc(100vh-150px)] pr-4">
                        <div className="space-y-6">
                            {/* Summary Stats */}
                            <div className="grid grid-cols-2 gap-4">
                                <Card>
                                    <CardHeader className="p-4 pb-2">
                                        <CardTitle className="text-sm font-medium text-muted-foreground">Total Interactions</CardTitle>
                                    </CardHeader>
                                    <CardContent className="p-4 pt-0">
                                        <div className="text-2xl font-bold">{data.interaction_counts?.total || 0}</div>
                                    </CardContent>
                                </Card>
                                <Card>
                                    <CardHeader className="p-4 pb-2">
                                        <CardTitle className="text-sm font-medium text-muted-foreground">Highest Severity</CardTitle>
                                    </CardHeader>
                                    <CardContent className="p-4 pt-0">
                                        <div className="text-2xl font-bold capitalize">
                                            {data.severity_counts?.Major ? "Major" :
                                                data.severity_counts?.Moderate ? "Moderate" :
                                                    data.severity_counts?.Minor ? "Minor" : "None"}
                                        </div>
                                    </CardContent>
                                </Card>
                            </div>

                            {/* Drug-Drug Interactions */}
                            {interactions.length > 0 && (
                                <div className="space-y-4">
                                    <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">Drug-Drug Interactions</h3>
                                    <Accordion type="single" collapsible className="w-full">
                                        {interactions.map((interaction, index) => (
                                            <AccordionItem key={index} value={`item-${index}`} className="border rounded-lg px-4 mb-2">
                                                <AccordionTrigger className="hover:no-underline py-4">
                                                    <div className="flex flex-col items-start text-left gap-2 w-full">
                                                        <div className="flex items-center gap-2 w-full justify-between pr-4">
                                                            <span className="font-semibold text-base">
                                                                {interaction.drug_a} + {interaction.drug_b}
                                                            </span>
                                                            <Badge variant={getSeverityColor(interaction.severity) as any} className="ml-auto shrink-0 uppercase text-[10px]">
                                                                {interaction.severity}
                                                            </Badge>
                                                        </div>
                                                        <div className="text-xs text-muted-foreground line-clamp-2">
                                                            {interaction.summary}
                                                        </div>
                                                    </div>
                                                </AccordionTrigger>
                                                <AccordionContent className="pb-4">
                                                    <div className="space-y-4 text-sm">
                                                        <Alert variant={interaction.severity === 'Major' ? 'destructive' : 'default'} className="bg-muted/50 border-0">
                                                            <AlertTitle className="flex items-center gap-2">
                                                                {getSeverityIcon(interaction.severity)}
                                                                Clinical Advice
                                                            </AlertTitle>
                                                            <AlertDescription className="mt-2 text-foreground/80">
                                                                {interaction.clinical_advice}
                                                            </AlertDescription>
                                                        </Alert>

                                                        {interaction.mechanism && (
                                                            <div>
                                                                <h4 className="font-semibold mb-1">Mechanism</h4>
                                                                <p className="text-muted-foreground leading-relaxed">{interaction.mechanism}</p>
                                                            </div>
                                                        )}

                                                        {interaction.precautions && interaction.precautions.length > 0 && (
                                                            <div>
                                                                <h4 className="font-semibold mb-1">Precautions</h4>
                                                                <ul className="list-disc pl-4 text-muted-foreground space-y-1">
                                                                    {interaction.precautions.map((p, i) => (
                                                                        <li key={i}>{p}</li>
                                                                    ))}
                                                                </ul>
                                                            </div>
                                                        )}

                                                        <div className="flex items-center gap-2 pt-2">
                                                            <Badge variant="outline" className="text-xs">
                                                                Confidence: {Math.round(interaction.confidence * 100)}%
                                                            </Badge>
                                                            <Badge variant="outline" className="text-xs">
                                                                Evidence: {interaction.evidence}
                                                            </Badge>
                                                        </div>
                                                    </div>
                                                </AccordionContent>
                                            </AccordionItem>
                                        ))}
                                    </Accordion>
                                </div>
                            )}
                        </div>
                    </ScrollArea>
                )}
            </SheetContent>
        </Sheet>
    );
}
