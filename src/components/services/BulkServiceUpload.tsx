
import { useState, useRef } from 'react';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
    DialogFooter,
} from '@/components/ui/dialog';
import { Upload, X, FileSpreadsheet, CheckCircle, AlertCircle, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { parseServiceExcel } from '@/utils/bulkUploadUtils';
import { servicesApi } from '@/api/modules/services';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';

interface BulkUploadProps {
    onSuccess: () => void;
    trigger?: React.ReactNode;
}

export function BulkServiceUpload({ onSuccess, trigger }: BulkUploadProps) {
    const [open, setOpen] = useState(false);
    const [file, setFile] = useState<File | null>(null);
    const [isParsing, setIsParsing] = useState(false);
    const [isUploading, setIsUploading] = useState(false);
    const [parsedData, setParsedData] = useState<any[]>([]);
    const [parseErrors, setParseErrors] = useState<string[]>([]);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const selectedFile = e.target.files?.[0];
        if (!selectedFile) return;

        if (!selectedFile.name.endsWith('.xlsx') && !selectedFile.name.endsWith('.xls')) {
            toast.error('Please upload a valid Excel file (.xlsx or .xls)');
            return;
        }

        setFile(selectedFile);
        setIsParsing(true);
        setParseErrors([]);
        setParsedData([]);

        try {
            const { data, errors } = await parseServiceExcel(selectedFile);

            if (errors.length > 0) {
                setParseErrors(errors);
                toast.error('File parsing failed with errors');
            } else {
                setParsedData(data);
                toast.success(`Successfully parsed ${data.length} records`);
            }
        } catch (error) {
            console.error('Parse error:', error);
            toast.error('Failed to parse file');
            setParseErrors(['Failed to read file content']);
        } finally {
            setIsParsing(false);
        }
    };

    const handleUpload = async () => {
        if (parsedData.length === 0) return;

        try {
            setIsUploading(true);

            // Payload structure as requested: { "services": [ ... ] }
            await servicesApi.bulkCreateServices({ services: parsedData });

            toast.success(`Successfully imported ${parsedData.length} services`);
            setOpen(false);
            onSuccess();

            // Reset state
            setFile(null);
            setParsedData([]);
        } catch (error: any) {
            console.error('Bulk upload error:', error);
            toast.error(error?.response?.data?.message || 'Failed to upload services');
        } finally {
            setIsUploading(false);
        }
    };

    const clearFile = () => {
        setFile(null);
        setParsedData([]);
        setParseErrors([]);
        if (fileInputRef.current) {
            fileInputRef.current.value = '';
        }
    };

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                {trigger || (
                    <Button variant="outline">
                        <Upload className="mr-2 h-4 w-4" />
                        Bulk Upload
                    </Button>
                )}
            </DialogTrigger>
            <DialogContent className="sm:max-w-[600px]">
                <DialogHeader>
                    <DialogTitle>Bulk Service Upload</DialogTitle>
                    <DialogDescription>
                        Upload an Excel sheet to bulk create services. Ensure columns match the required format.
                    </DialogDescription>
                </DialogHeader>

                <div className="space-y-4 py-4">
                    {!file ? (
                        <div
                            className="border-2 border-dashed rounded-lg p-8 flex flex-col items-center justify-center cursor-pointer hover:bg-muted/50 transition-colors"
                            onClick={() => fileInputRef.current?.click()}
                        >
                            <FileSpreadsheet className="h-10 w-10 text-muted-foreground mb-4" />
                            <div className="text-center">
                                <p className="font-medium">Click to upload or drag and drop</p>
                                <p className="text-sm text-muted-foreground mt-1">Excel files only (.xlsx, .xls)</p>
                            </div>
                            <input
                                type="file"
                                ref={fileInputRef}
                                className="hidden"
                                accept=".xlsx,.xls"
                                onChange={handleFileChange}
                            />
                        </div>
                    ) : (
                        <div className="space-y-4">
                            <div className="flex items-center justify-between p-3 border rounded-lg bg-muted/20">
                                <div className="flex items-center space-x-3">
                                    <FileSpreadsheet className="h-8 w-8 text-green-600" />
                                    <div>
                                        <p className="font-medium line-clamp-1">{file.name}</p>
                                        <p className="text-xs text-muted-foreground">
                                            {(file.size / 1024).toFixed(1)} KB
                                        </p>
                                    </div>
                                </div>
                                <Button variant="ghost" size="icon" onClick={clearFile}>
                                    <X className="h-4 w-4" />
                                </Button>
                            </div>

                            {isParsing ? (
                                <div className="flex items-center justify-center p-4">
                                    <Loader2 className="h-6 w-6 animate-spin text-primary" />
                                    <span className="ml-2 text-sm text-muted-foreground">Parsing file...</span>
                                </div>
                            ) : parseErrors.length > 0 ? (
                                <Alert variant="destructive">
                                    <AlertCircle className="h-4 w-4" />
                                    <AlertTitle>Validation Error</AlertTitle>
                                    <AlertDescription>
                                        <ul className="list-disc pl-4 mt-2 space-y-1 text-xs">
                                            {parseErrors.map((err, i) => (
                                                <li key={i}>{err}</li>
                                            ))}
                                        </ul>
                                    </AlertDescription>
                                </Alert>
                            ) : (
                                <div className="space-y-2">
                                    <Alert className="bg-green-50 border-green-200">
                                        <CheckCircle className="h-4 w-4 text-green-600" />
                                        <AlertTitle className="text-green-800">Ready to Upload</AlertTitle>
                                        <AlertDescription className="text-green-700">
                                            Found {parsedData.length} valid records.
                                        </AlertDescription>
                                    </Alert>

                                    <div className="bg-muted p-3 rounded-md">
                                        <p className="text-xs font-medium mb-2">Preview (First record)</p>
                                        <ScrollArea className="h-[100px] w-full border rounded bg-background p-2">
                                            <pre className="text-[10px] leading-tight text-muted-foreground">
                                                {JSON.stringify(parsedData[0], null, 2)}
                                            </pre>
                                        </ScrollArea>
                                    </div>
                                </div>
                            )}
                        </div>
                    )}
                </div>

                <DialogFooter>
                    <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
                    <Button
                        onClick={handleUpload}
                        disabled={!file || isParsing || parseErrors.length > 0 || isUploading}
                    >
                        {isUploading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        Import {parsedData.length > 0 && `(${parsedData.length})`}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
