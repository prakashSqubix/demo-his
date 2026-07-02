import React, { useState, useCallback, useRef, Suspense } from 'react';
import { useTranslation } from 'react-i18next';
import { createPortal } from 'react-dom';
import { exportToBlob } from "@excalidraw/excalidraw";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { MedicalIllustration } from "@/types/emr";
import { Plus, Trash2, Pencil, Save, X, Maximize2, Image as ImageIcon, Loader2 } from "lucide-react";
import { v4 as uuidv4 } from 'uuid';
import { toast } from 'sonner';

// Lazy load Excalidraw wrapper to ensure CSS loads correctly and isolate bundle
const ExcalidrawWrapper = React.lazy(() => import('./ExcalidrawWrapper'));

interface MedicalIllustrationsTabProps {
    illustrations?: MedicalIllustration[];
    isEditing: boolean;
    onUpdate: (illustrations: MedicalIllustration[]) => void;
}

export const MedicalIllustrationsTab: React.FC<MedicalIllustrationsTabProps> = ({
    illustrations = [],
    isEditing,
    onUpdate
}) => {
    const { t } = useTranslation();
    const [isEditorOpen, setIsEditorOpen] = useState(false);
    const [currentIllustration, setCurrentIllustration] = useState<MedicalIllustration | null>(null);
    const [illustrationName, setIllustrationName] = useState("");
    const [excalidrawAPI, setExcalidrawAPI] = useState<any>(null);

    const handleAddNew = () => {
        const newId = uuidv4();
        const newIllustration: MedicalIllustration = {
            id: newId,
            name: `Illustration ${illustrations.length + 1}`,
            data: '[]', // Empty scene
        };
        setCurrentIllustration(newIllustration);
        setIllustrationName(newIllustration.name);
        setIsEditorOpen(true);
    };

    const handleEdit = (illustration: MedicalIllustration) => {
        setCurrentIllustration(illustration);
        setIllustrationName(illustration.name);
        setIsEditorOpen(true);
    };

    const handleDelete = (id: string) => {
        if (confirm(t('emr.illustrations.deleteConfirm'))) {
            const updated = illustrations.filter(i => i.id !== id);
            onUpdate(updated);
            toast.success(t('emr.illustrations.deleted'));
        }
    };

    const handleSave = async () => {
        if (!excalidrawAPI || !currentIllustration) return;

        const elements = excalidrawAPI.getSceneElements();
        const appState = excalidrawAPI.getAppState();

        // We only need specific parts of appState
        // Serialize appropriately
        const data = JSON.stringify({
            elements,
            appState: {
                viewBackgroundColor: appState.viewBackgroundColor,
                currentItemFontFamily: appState.currentItemFontFamily,
                // Add other necessary state properties
            }
        });

        // Generate thumbnail
        let thumbnail = undefined;
        try {
            const blob = await exportToBlob({
                elements,
                mimeType: "image/jpeg",
                appState,
                files: excalidrawAPI.getFiles(),
            });
            // Convert blob to base64
            thumbnail = await new Promise<string>((resolve) => {
                const reader = new FileReader();
                reader.onloadend = () => resolve(reader.result as string);
                reader.readAsDataURL(blob);
            });
        } catch (e) {
            console.error("Failed to generate thumbnail", e);
        }

        const updatedIllustration: MedicalIllustration = {
            ...currentIllustration,
            name: illustrationName,
            data,
            thumbnail,
            updatedAt: new Date().toISOString(),
        };

        const existingIndex = illustrations.findIndex(i => i.id === updatedIllustration.id);
        let updatedList;
        if (existingIndex >= 0) {
            updatedList = [...illustrations];
            updatedList[existingIndex] = updatedIllustration;
        } else {
            updatedList = [...illustrations, updatedIllustration];
        }

        onUpdate(updatedList);
        setIsEditorOpen(false);
        setCurrentIllustration(null);
        setExcalidrawAPI(null);
        toast.success(t('emr.illustrations.saved'));
    };

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold flex items-center gap-2">
                    <ImageIcon className="h-5 w-5 text-primary" />
                    {t('emr.illustrations.title')}
                </h3>
                {isEditing && (
                    <Button onClick={handleAddNew} size="sm">
                        <Plus className="h-4 w-4 mr-2" />
                        {t('emr.illustrations.new')}
                    </Button>
                )}
            </div>

            {illustrations.length === 0 ? (
                <div className="text-center py-12 border-2 border-dashed rounded-xl bg-muted/20">
                    <ImageIcon className="h-12 w-12 mx-auto text-muted-foreground opacity-50 mb-3" />
                    <p className="text-muted-foreground">{t('emr.illustrations.empty')}</p>
                    {isEditing && (
                        <Button variant="link" onClick={handleAddNew} className="mt-2">
                            {t('emr.illustrations.createFirst')}
                        </Button>
                    )}
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {illustrations.map((illustration) => (
                        <Card key={illustration.id} className="overflow-hidden group hover:shadow-md transition-all">
                            <div
                                className="aspect-video bg-muted relative flex items-center justify-center cursor-pointer overflow-hidden border-b"
                                onClick={() => handleEdit(illustration)}
                            >
                                {illustration.thumbnail ? (
                                    <img
                                        src={illustration.thumbnail}
                                        alt={illustration.name}
                                        className="w-full h-full object-cover transition-transform group-hover:scale-105"
                                    />
                                ) : (
                                    <ImageIcon className="h-10 w-10 text-muted-foreground opacity-30" />
                                )}

                                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                                    <Button variant="secondary" size="sm" onClick={(e) => { e.stopPropagation(); handleEdit(illustration); }}>
                                        {isEditing ? <Pencil className="h-4 w-4 mr-2" /> : <Maximize2 className="h-4 w-4 mr-2" />}
                                        {isEditing ? t('emr.illustrations.edit') : t('emr.illustrations.view')}
                                    </Button>
                                </div>
                            </div>
                            <CardContent className="p-3">
                                <div className="flex items-center justify-between">
                                    <div className="font-medium truncate" title={illustration.name}>
                                        {illustration.name}
                                    </div>
                                    {isEditing && (
                                        <Button
                                            variant="ghost"
                                            size="icon"
                                            className="h-7 w-7 text-muted-foreground hover:text-destructive"
                                            onClick={() => handleDelete(illustration.id)}
                                        >
                                            <Trash2 className="h-4 w-4" />
                                        </Button>
                                    )}
                                </div>
                                <div className="text-xs text-muted-foreground mt-1">
                                    {illustration.updatedAt ? new Date(illustration.updatedAt).toLocaleDateString() : 'New'}
                                </div>
                            </CardContent>
                        </Card>
                    ))}
                </div>
            )}

            {/* Excalidraw Editor Modal - Direct Portal for Styling Isolation */}
            {isEditorOpen && createPortal(
                <div className="fixed inset-0 z-[9999] bg-background flex flex-col">
                    <div className="flex items-center justify-between p-4 border-b bg-background z-10">
                        <div className="flex items-center gap-4">
                            <h2 className="text-lg font-semibold leading-none tracking-tight">{t('emr.illustrations.editorTitle')}</h2>
                            <Input
                                value={illustrationName}
                                onChange={(e) => setIllustrationName(e.target.value)}
                                className="w-64 h-8"
                                placeholder={t('emr.illustrations.namePlaceholder')}
                                disabled={!isEditing}
                            />
                        </div>
                        <div className="flex items-center gap-2">
                            {isEditing && (
                                <Button onClick={handleSave} size="sm" className="gap-2">
                                    <Save className="h-4 w-4" />
                                    {t('emr.illustrations.saveChanges')}
                                </Button>
                            )}
                            <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => {
                                    setIsEditorOpen(false);
                                    setExcalidrawAPI(null);
                                }}
                            >
                                <X className="h-4 w-4" />
                            </Button>

                        </div>
                    </div>

                    <div className="flex-1 w-full relative min-h-0 bg-white">
                        <Suspense fallback={<div className="flex items-center justify-center w-full h-full text-muted-foreground gap-2"><Loader2 className="animate-spin" /> {t('emr.illustrations.loading')}</div>}>
                            <ExcalidrawWrapper
                                onApiInit={(api) => setExcalidrawAPI(api)}
                                initialData={
                                    currentIllustration && currentIllustration.data !== '[]'
                                        ? JSON.parse(currentIllustration.data)
                                        : null
                                }
                                viewModeEnabled={!isEditing}
                            />
                        </Suspense>
                    </div>
                </div>,
                document.body
            )}
        </div>
    );
};
