import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { format } from 'date-fns';
import { Loader2, Trash2, Edit2, Plus } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogFooter,
} from '@/components/ui/dialog';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
    Form,
    FormControl,
    FormField,
    FormItem,
    FormLabel,
    FormMessage,
} from '@/components/ui/form';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Card, CardContent } from '@/components/ui/card';
import { toast } from 'sonner';
import { tenantApi } from '@/api/modules/tenant';
import type { Sequence, UpdateSequenceRequest, CreateSequenceRequest, CreateSequenceQueryParams } from '@/api/types';
import { ConfirmationModal } from '@/components/dashboard/ConfirmationModal';
import { MODULE_MAPPING } from '@/constants/modules';
import { useAuth } from '@/contexts/AuthContext';

interface SequenceConfigModalProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
}

const PERIOD_OPTIONS = [
    { value: 'cy', label: 'Calendar Year' },
    { value: 'fy', label: 'Financial Year' },
    { value: 'dy', label: 'Daily' },
    { value: 'nv', label: 'Never' },
] as const;

const editSchema = z.object({
    resetType: z.string().optional(),
    padding: z.string().refine((val) => !val || /^\d+$/.test(val), {
        message: "Padding must be a number",
    }).optional(),
    prefix: z.string().optional(),
    suffix: z.string().optional(),
});

type EditFormData = z.infer<typeof editSchema>;

const createSchema = z.object({
    module: z.string().min(1, "Module is required"),
    sectionWide: z.string().min(1, "Section Wide is required"),
    facilityId: z.string().optional(),
    resetType: z.string().optional(),
    padding: z.string().refine((val) => !val || /^\d+$/.test(val), {
        message: "Padding must be a number",
    }).optional(),
    prefix: z.string().optional(),
    suffix: z.string().optional(),
});

type CreateFormData = z.infer<typeof createSchema>;


export const SequenceConfigModal = ({
    open,
    onOpenChange,
}: SequenceConfigModalProps) => {
    const { t } = useTranslation();
    const { user } = useAuth();
    const [loading, setLoading] = useState(false);
    const [sequences, setSequences] = useState<Sequence[]>([]);
    const [deleteId, setDeleteId] = useState<string | null>(null);
    const [isDeleting, setIsDeleting] = useState(false);
    const [editingSequence, setEditingSequence] = useState<Sequence | null>(null);
    const [isUpdating, setIsUpdating] = useState(false);
    const [isCreating, setIsCreating] = useState(false);
    const [isSubmittingCreate, setIsSubmittingCreate] = useState(false);

    // Get available facilities from user session
    const availableFacilities = user?.facilities || [];

    const form = useForm<EditFormData>({
        resolver: zodResolver(editSchema),
        defaultValues: {
            resetType: '',
            padding: '',
            prefix: '',
            suffix: '',
        },
    });

    const createForm = useForm<CreateFormData>({
        resolver: zodResolver(createSchema),
        defaultValues: {
            module: '',
            sectionWide: '',
            facilityId: '',
            resetType: '',
            padding: '',
            prefix: '',
            suffix: '',
        },
    });

    // Watch sectionWide and clear facilityId when it changes to 'tenant'
    const sectionWide = createForm.watch('sectionWide');
    useEffect(() => {
        if (sectionWide === 'tenant') {
            createForm.setValue('facilityId', '');
        }
    }, [sectionWide, createForm]);

    useEffect(() => {
        if (open) {
            loadSequences();
        }
    }, [open]);

    useEffect(() => {
        if (editingSequence) {
            form.reset({
                resetType: editingSequence.resetType || '',
                padding: editingSequence.padding?.toString() || '',
                prefix: editingSequence.prefix || '',
                suffix: editingSequence.suffix || '',
            });
        }
    }, [editingSequence, form]);

    const loadSequences = async () => {
        try {
            setLoading(true);
            const response = await tenantApi.listSequences();
            if (response.statusCode >= 400) {
                throw new Error(response.message || 'Failed to load sequences');
            }
            setSequences(response.data.data);
        } catch (error: any) {
            console.error('Failed to load sequences:', error);
            toast.error(t('tenantConfiguration.sequence.fetchError'));
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = async () => {
        if (!deleteId) return;

        try {
            setIsDeleting(true);
            const response = await tenantApi.deleteSequence(deleteId);
            if (response.statusCode >= 400) {
                throw new Error(response.message || 'Failed to delete sequence');
            }
            toast.success(t('tenantConfiguration.sequence.deleteSuccess'));
            // Remove from local state to avoid full reload
            setSequences((prev) => prev.filter((s) => s._id !== deleteId));
            setDeleteId(null);
        } catch (error: any) {
            console.error('Failed to delete sequence:', error);
            toast.error(error?.message || t('tenantConfiguration.sequence.deleteError'));
        } finally {
            setIsDeleting(false);
        }
    };

    const parseSequenceId = (id: string) => {
        // Logic to parse IDs assuming format: module::sectionWide::facilityId OR module::sectionWide
        // Examples: employee::facility::1, service::tenant, bill::691...::6::202512 (complex case)
        // The user request example: POST /tenant/update-sequence?module=xyz&sectionWide=facility&facilityId=6
        // For editing, we need to extract these.
        const parts = id.split('::');
        const module = parts[0];
        const sectionWide = parts[1];
        // Check if third part looks like a facility ID (numeric and short)
        const facilityId = parts[2] && /^\d+$/.test(parts[2]) && parts[2].length < 10 ? parts[2] : undefined;

        return { module, sectionWide, facilityId };
    };

    const handleUpdate = async (data: EditFormData) => {
        if (!editingSequence) return;

        try {
            setIsUpdating(true);
            const updateData: UpdateSequenceRequest = {
                resetType: data.resetType,
                padding: data.padding ? parseInt(data.padding, 10) : undefined,
                prefix: data.prefix,
                suffix: data.suffix,
            };

            const response = await tenantApi.updateSequence(editingSequence._id, updateData);
            if (response.statusCode >= 400) {
                throw new Error(response.message || 'Failed to update sequence');
            }

            toast.success(t('tenantConfiguration.sequence.edit.success'));
            setEditingSequence(null);
            loadSequences(); // Reload to get fresh data
        } catch (error: any) {
            console.error('Failed to update sequence:', error);
            toast.error(error?.message || t('tenantConfiguration.sequence.edit.error'));
        } finally {
            setIsUpdating(false);
        }
    };

    const handleCreate = async (data: CreateFormData) => {
        try {
            setIsSubmittingCreate(true);
            const params: CreateSequenceQueryParams = {
                module: data.module,
                sectionWide: data.sectionWide,
                facilityId: data.facilityId || undefined,
            };
            const body: CreateSequenceRequest = {
                resetType: data.resetType,
                padding: data.padding ? parseInt(data.padding, 10) : undefined,
                prefix: data.prefix,
                suffix: data.suffix,
            };

            const response = await tenantApi.createSequence(params, body);
            if (response.statusCode >= 400) {
                throw new Error(response.message || 'Failed to create sequence');
            }

            toast.success(t('tenantConfiguration.sequence.create.success', { defaultValue: 'Sequence created successfully' }));
            setIsCreating(false);
            createForm.reset();
            loadSequences();
        } catch (error: any) {
            console.error('Failed to create sequence:', error);
            toast.error(error?.message || t('tenantConfiguration.sequence.create.error', { defaultValue: 'Failed to create sequence' }));
        } finally {
            setIsSubmittingCreate(false);
        }
    };

    return (
        <>
            <ConfirmationModal
                open={!!deleteId}
                onOpenChange={(open) => !open && setDeleteId(null)}
                title={t('tenantConfiguration.sequence.deleteConfirmTitle')}
                description={t('tenantConfiguration.sequence.deleteConfirmDesc', { id: deleteId })}
                onConfirm={handleDelete}
                variant="destructive"
            />

            <Dialog open={isCreating} onOpenChange={setIsCreating}>
                <DialogContent className="max-w-[95vw] sm:max-w-lg max-h-[90vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle>{t('tenantConfiguration.sequence.create.title', { defaultValue: 'Create New Sequence' })}</DialogTitle>
                        <DialogDescription>{t('tenantConfiguration.sequence.create.description', { defaultValue: 'Configure a new sequence for a module.' })}</DialogDescription>
                    </DialogHeader>
                    <Form {...createForm}>
                        <form onSubmit={createForm.handleSubmit(handleCreate)} className="space-y-4">
                            <FormField
                                control={createForm.control}
                                name="module"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>{t('tenantConfiguration.sequence.create.module', { defaultValue: 'Module' })}</FormLabel>
                                        <Select onValueChange={field.onChange} value={field.value}>
                                            <FormControl>
                                                <SelectTrigger>
                                                    <SelectValue placeholder="Select a module" />
                                                </SelectTrigger>
                                            </FormControl>
                                            <SelectContent>
                                                {Object.keys(MODULE_MAPPING).map((key) => (
                                                    <SelectItem key={key} value={key}>
                                                        {key.replace(/_/g, ' ')}
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <FormField
                                    control={createForm.control}
                                    name="sectionWide"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>{t('tenantConfiguration.sequence.create.sectionWide', { defaultValue: 'Section Wide' })}</FormLabel>
                                            <Select onValueChange={field.onChange} value={field.value}>
                                                <FormControl>
                                                    <SelectTrigger>
                                                        <SelectValue placeholder="Select scope" />
                                                    </SelectTrigger>
                                                </FormControl>
                                                <SelectContent>
                                                    <SelectItem value="facility">Facility</SelectItem>
                                                    <SelectItem value="tenant">Tenant</SelectItem>
                                                </SelectContent>
                                            </Select>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                                <FormField
                                    control={createForm.control}
                                    name="facilityId"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>{t('tenantConfiguration.sequence.create.facilityId', { defaultValue: 'Facility ID' })}</FormLabel>
                                            <Select
                                                onValueChange={field.onChange}
                                                value={field.value}
                                                disabled={createForm.watch('sectionWide') !== 'facility'}
                                            >
                                                <FormControl>
                                                    <SelectTrigger>
                                                        <SelectValue placeholder="Select facility" />
                                                    </SelectTrigger>
                                                </FormControl>
                                                <SelectContent>
                                                    {availableFacilities.map((facility) => (
                                                        <SelectItem
                                                            key={facility.facilityId}
                                                            value={facility.facilityId.toString()}
                                                        >
                                                            {facility.name}
                                                        </SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                            </div>
                            <FormField
                                control={createForm.control}
                                name="prefix"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>{t('tenantConfiguration.sequence.edit.prefix')}</FormLabel>
                                        <FormControl>
                                            <Input {...field} placeholder="e.g. INV-" />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={createForm.control}
                                name="suffix"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>{t('tenantConfiguration.sequence.edit.suffix')}</FormLabel>
                                        <Select onValueChange={field.onChange} value={field.value}>
                                            <FormControl>
                                                <SelectTrigger>
                                                    <SelectValue placeholder="Select suffix type" />
                                                </SelectTrigger>
                                            </FormControl>
                                            <SelectContent>
                                                {PERIOD_OPTIONS.map((opt) => (
                                                    <SelectItem key={opt.value} value={opt.value}>
                                                        {opt.label}
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <FormField
                                    control={createForm.control}
                                    name="padding"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>{t('tenantConfiguration.sequence.edit.padding')}</FormLabel>
                                            <FormControl>
                                                <Input {...field} placeholder="e.g. 5" />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                                <FormField
                                    control={createForm.control}
                                    name="resetType"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>{t('tenantConfiguration.sequence.edit.resetType')}</FormLabel>
                                            <Select onValueChange={field.onChange} value={field.value}>
                                                <FormControl>
                                                    <SelectTrigger>
                                                        <SelectValue placeholder="Select reset type" />
                                                    </SelectTrigger>
                                                </FormControl>
                                                <SelectContent>
                                                    {PERIOD_OPTIONS.map((opt) => (
                                                        <SelectItem key={opt.value} value={opt.value}>
                                                            {opt.label}
                                                        </SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                            </div>
                            <DialogFooter className="flex-col sm:flex-row gap-2">
                                <Button type="button" variant="outline" onClick={() => setIsCreating(false)} className="w-full sm:w-auto">
                                    {t('tenantConfiguration.sequence.edit.cancel')}
                                </Button>
                                <Button type="submit" disabled={isSubmittingCreate} className="w-full sm:w-auto">
                                    {isSubmittingCreate && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                    {t('tenantConfiguration.sequence.create.submit', { defaultValue: 'Create' })}
                                </Button>
                            </DialogFooter>
                        </form>
                    </Form>
                </DialogContent>
            </Dialog>

            <Dialog open={!!editingSequence} onOpenChange={(open) => !open && setEditingSequence(null)}>
                <DialogContent className="max-w-[95vw] sm:max-w-lg max-h-[90vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle>{t('tenantConfiguration.sequence.edit.title')}</DialogTitle>
                        <DialogDescription>{t('tenantConfiguration.sequence.edit.description')}</DialogDescription>
                    </DialogHeader>
                    {editingSequence && (
                        <div className="mb-4 p-3 bg-muted rounded-md space-y-2 text-sm">
                            <div className="flex flex-col sm:flex-row sm:justify-between gap-1">
                                <span className="font-medium">Module:</span>
                                <span className="text-muted-foreground break-all">{parseSequenceId(editingSequence._id).module}</span>
                            </div>
                            <div className="flex flex-col sm:flex-row sm:justify-between gap-1">
                                <span className="font-medium">Section Wide:</span>
                                <span className="text-muted-foreground">{parseSequenceId(editingSequence._id).sectionWide}</span>
                            </div>
                            {parseSequenceId(editingSequence._id).facilityId && (
                                <div className="flex flex-col sm:flex-row sm:justify-between gap-1">
                                    <span className="font-medium">Facility ID:</span>
                                    <span className="text-muted-foreground">{parseSequenceId(editingSequence._id).facilityId}</span>
                                </div>
                            )}
                        </div>
                    )}
                    <Form {...form}>
                        <form onSubmit={form.handleSubmit(handleUpdate)} className="space-y-4">
                            <FormField
                                control={form.control}
                                name="prefix"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>{t('tenantConfiguration.sequence.edit.prefix')}</FormLabel>
                                        <FormControl>
                                            <Input {...field} placeholder="e.g. INV-" />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control}
                                name="suffix"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>{t('tenantConfiguration.sequence.edit.suffix')}</FormLabel>
                                        <Select onValueChange={field.onChange} value={field.value}>
                                            <FormControl>
                                                <SelectTrigger>
                                                    <SelectValue placeholder="Select suffix type" />
                                                </SelectTrigger>
                                            </FormControl>
                                            <SelectContent>
                                                {PERIOD_OPTIONS.map((opt) => (
                                                    <SelectItem key={opt.value} value={opt.value}>
                                                        {opt.label}
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <FormField
                                    control={form.control}
                                    name="padding"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>{t('tenantConfiguration.sequence.edit.padding')}</FormLabel>
                                            <FormControl>
                                                <Input {...field} placeholder="e.g. 5" />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                                <FormField
                                    control={form.control}
                                    name="resetType"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>{t('tenantConfiguration.sequence.edit.resetType')}</FormLabel>
                                            <Select onValueChange={field.onChange} value={field.value}>
                                                <FormControl>
                                                    <SelectTrigger>
                                                        <SelectValue placeholder="Select reset type" />
                                                    </SelectTrigger>
                                                </FormControl>
                                                <SelectContent>
                                                    {PERIOD_OPTIONS.map((opt) => (
                                                        <SelectItem key={opt.value} value={opt.value}>
                                                            {opt.label}
                                                        </SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                            </div>
                            <DialogFooter className="flex-col sm:flex-row gap-2">
                                <Button type="button" variant="outline" onClick={() => setEditingSequence(null)} className="w-full sm:w-auto">
                                    {t('tenantConfiguration.sequence.edit.cancel')}
                                </Button>
                                <Button type="submit" disabled={isUpdating} className="w-full sm:w-auto">
                                    {isUpdating && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                    {t('tenantConfiguration.sequence.edit.save')}
                                </Button>
                            </DialogFooter>
                        </form>
                    </Form>
                </DialogContent>
            </Dialog>

            <Dialog open={open} onOpenChange={onOpenChange}>
                <DialogContent className="max-w-[95vw] sm:max-w-5xl max-h-[90vh] overflow-hidden flex flex-col">
                    <DialogHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                        <div className="space-y-1">
                            <DialogTitle>{t('tenantConfiguration.sequence.title')}</DialogTitle>
                            <DialogDescription>
                                {t('tenantConfiguration.sequence.description')}
                            </DialogDescription>
                        </div>
                        <Button onClick={() => setIsCreating(true)} className="gap-2 w-full sm:w-auto">
                            <Plus className="h-4 w-4" />
                            <span className="hidden sm:inline">{t('tenantConfiguration.sequence.create.button', { defaultValue: 'Create New Sequence' })}</span>
                            <span className="sm:hidden">Create</span>
                        </Button>
                    </DialogHeader>

                    <div className="flex-1 overflow-auto mt-4">
                        <Card>
                            <CardContent className="p-0">
                                <div className="overflow-x-auto max-h-[calc(90vh-200px)] overflow-y-auto">
                                    <Table>
                                        <TableHeader className="sticky top-0 bg-background z-10">
                                            <TableRow>
                                                <TableHead className="min-w-[150px] sm:w-[200px]">
                                                    {t('tenantConfiguration.sequence.table.id')}
                                                </TableHead>
                                                <TableHead className="hidden sm:table-cell">
                                                    {t('tenantConfiguration.sequence.table.prefix')}
                                                </TableHead>
                                                <TableHead className="hidden sm:table-cell">
                                                    {t('tenantConfiguration.sequence.table.suffix')}
                                                </TableHead>
                                                <TableHead className="hidden md:table-cell">
                                                    {t('tenantConfiguration.sequence.table.padding')}
                                                </TableHead>
                                                <TableHead className="hidden md:table-cell min-w-[100px]">
                                                    {t('tenantConfiguration.sequence.table.resetType')}
                                                </TableHead>
                                                <TableHead className="hidden lg:table-cell min-w-[120px]">
                                                    {t('tenantConfiguration.sequence.table.createdAt')}
                                                </TableHead>
                                                <TableHead className="w-[80px] sm:w-[100px]">
                                                    {t('tenantConfiguration.sequence.table.actions')}
                                                </TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {loading ? (
                                                <TableRow>
                                                    <TableCell colSpan={7} className="h-24 text-center">
                                                        <div className="flex items-center justify-center gap-2">
                                                            <Loader2 className="h-4 w-4 animate-spin" />
                                                            <span>{t('tenantConfiguration.sequence.loading')}</span>
                                                        </div>
                                                    </TableCell>
                                                </TableRow>
                                            ) : sequences.length === 0 ? (
                                                <TableRow>
                                                    <TableCell colSpan={7} className="h-24 text-center">
                                                        {t('tenantConfiguration.sequence.noSequences')}
                                                    </TableCell>
                                                </TableRow>
                                            ) : (
                                                sequences.map((seq) => (
                                                    <TableRow key={seq._id}>
                                                        <TableCell className="font-medium">
                                                            <div className="max-w-[150px] sm:max-w-none truncate" title={seq._id}>
                                                                {seq._id}
                                                            </div>
                                                        </TableCell>
                                                        <TableCell className="hidden sm:table-cell">{seq.prefix || '-'}</TableCell>
                                                        <TableCell className="hidden sm:table-cell">{seq.suffix || '-'}</TableCell>
                                                        <TableCell className="hidden md:table-cell">{seq.padding || '-'}</TableCell>
                                                        <TableCell className="hidden md:table-cell min-w-[100px]">{seq.resetType || '-'}</TableCell>
                                                        <TableCell className="hidden lg:table-cell min-w-[120px]">
                                                            {seq.createdAt
                                                                ? format(new Date(seq.createdAt), 'dd MMM yyyy')
                                                                : '-'}
                                                        </TableCell>
                                                        <TableCell>
                                                            <div className="flex items-center gap-1 sm:gap-2">
                                                                <Button
                                                                    variant="ghost"
                                                                    size="icon"
                                                                    className="h-8 w-8 text-primary hover:text-primary/90 hover:bg-primary/10"
                                                                    onClick={() => setEditingSequence(seq)}
                                                                >
                                                                    <Edit2 className="h-4 w-4" />
                                                                </Button>
                                                                <Button
                                                                    variant="ghost"
                                                                    size="icon"
                                                                    className="h-8 w-8 text-destructive hover:text-destructive/90 hover:bg-destructive/10"
                                                                    onClick={() => setDeleteId(seq._id)}
                                                                >
                                                                    <Trash2 className="h-4 w-4" />
                                                                </Button>
                                                            </div>
                                                        </TableCell>
                                                    </TableRow>
                                                ))
                                            )}
                                        </TableBody>
                                    </Table>
                                </div>
                            </CardContent>
                        </Card>
                    </div>
                </DialogContent>
            </Dialog>
        </>
    );
};
