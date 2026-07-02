import { useState, useRef } from 'react';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Loader2, Upload, ScanLine, Wand2 } from 'lucide-react';
import { extractIdentityDetails } from '@/lib/squmedAi';
import { toast } from '@/hooks/use-toast';
import { Badge } from '@/components/ui/badge';

interface AiExtractionDialogProps {
    onDataExtracted: (data: any, file: File, idType: string) => void;
    trigger?: React.ReactNode;
}

export function AiExtractionDialog({ onDataExtracted, trigger }: AiExtractionDialogProps) {
    const [open, setOpen] = useState(false);
    const [loading, setLoading] = useState(false);
    const [idType, setIdType] = useState<string>('Aadhar Card'); // Default to Aadhar
    const [file, setFile] = useState<File | null>(null);
    const [preview, setPreview] = useState<string | null>(null);

    const fileInputRef = useRef<HTMLInputElement>(null);

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            const selectedFile = e.target.files[0];
            setFile(selectedFile);

            // Create preview
            const reader = new FileReader();
            reader.onloadend = () => {
                setPreview(reader.result as string);
            };
            reader.readAsDataURL(selectedFile);
        }
    };

    const handleExtract = async () => {
        if (!file || !preview) return;

        setLoading(true);
        try {
            // Support Aadhaar and PAN
            if (idType === 'Aadhar Card' || idType === 'PAN Card') {
                const response = await extractIdentityDetails(preview, idType);

                if (response.ok && response.result) {
                    onDataExtracted(response.result.fields, file, idType);
                    setOpen(false);
                    toast({
                        title: "Extraction Successful",
                        description: `Form filled with details from ${idType}.`,
                    });
                } else {
                    throw new Error("Failed to extract details");
                }
            } else {
                // Mock or handle other types in future
                toast({
                    title: "Not Supported",
                    description: "AI extraction for this ID type is coming soon.",
                    variant: "destructive"
                });
            }
        } catch (error: any) {
            console.error('Extraction error:', error);
            toast({
                title: "Extraction Failed",
                description: error.message || "Could not extract details from the image.",
                variant: "destructive",
            });
        } finally {
            setLoading(false);
        }
    };

    const resetState = () => {
        setFile(null);
        setPreview(null);
        setLoading(false);
        if (fileInputRef.current) fileInputRef.current.value = '';
    };

    return (
        <Dialog open={open} onOpenChange={(val) => {
            setOpen(val);
            if (!val) resetState();
        }}>
            <DialogTrigger asChild>
                {trigger || (
                    <Button variant="outline" className="gap-2 bg-gradient-to-r from-violet-500/10 to-fuchsia-500/10 hover:from-violet-500/20 hover:to-fuchsia-500/20 border-violet-200 dark:border-violet-800 text-violet-700 dark:text-violet-300">
                        <Wand2 className="h-4 w-4" />
                        Fill using AI
                    </Button>
                )}
            </DialogTrigger>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <Wand2 className="h-5 w-5 text-violet-500" />
                        AI Identity Extraction
                        <Badge variant="secondary" className="text-xs font-normal">Tesseract</Badge>
                    </DialogTitle>
                    <DialogDescription>
                        Upload an identity document to automatically fill patient details.
                    </DialogDescription>
                </DialogHeader>

                <div className="space-y-4 py-4">
                    <div className="space-y-2">
                        <Label>Select ID Type</Label>
                        <Select value={idType} onValueChange={setIdType}>
                            <SelectTrigger>
                                <SelectValue placeholder="Select ID Type" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="Aadhar Card">Aadhar Card</SelectItem>
                                <SelectItem value="PAN Card">PAN Card</SelectItem>
                                <SelectItem value="Driving License" disabled>Driving License (Coming Soon)</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>

                    <div className="space-y-2">
                        <Label>Upload Image</Label>
                        <div
                            className={`border-2 border-dashed rounded-lg p-6 flex flex-col items-center justify-center cursor-pointer transition-colors ${preview ? 'border-primary/50 bg-primary/5' : 'border-muted hover:border-primary/50 hover:bg-muted/50'
                                }`}
                            onClick={() => fileInputRef.current?.click()}
                        >
                            {preview ? (
                                <div className="relative w-full aspect-video rounded-md overflow-hidden">
                                    <img src={preview} alt="Preview" className="w-full h-full object-contain" />
                                    <div className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 hover:opacity-100 transition-opacity">
                                        <span className="text-white text-sm font-medium">Click to change</span>
                                    </div>
                                </div>
                            ) : (
                                <>
                                    <Upload className="h-8 w-8 text-muted-foreground mb-2" />
                                    <span className="text-sm text-muted-foreground text-center">
                                        Click to upload or drag and drop<br />
                                        <span className="text-xs text-muted-foreground/70">JPG, PNG supported</span>
                                    </span>
                                </>
                            )}
                            <Input
                                ref={fileInputRef}
                                type="file"
                                className="hidden"
                                accept="image/*"
                                onChange={handleFileChange}
                            />
                        </div>
                    </div>
                </div>

                <DialogFooter className="sm:justify-end">
                    <Button variant="ghost" onClick={() => setOpen(false)} disabled={loading}>
                        Cancel
                    </Button>
                    <Button
                        onClick={handleExtract}
                        disabled={!file || loading}
                        className="bg-violet-600 hover:bg-violet-700 text-white"
                    >
                        {loading ? (
                            <>
                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                Extracting...
                            </>
                        ) : (
                            <>
                                <ScanLine className="mr-2 h-4 w-4" />
                                Extract & Fill
                            </>
                        )}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
