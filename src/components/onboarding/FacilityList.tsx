import { useEffect, useState } from 'react';
import { Building2, Loader2, Trash2 } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Button } from '@/components/ui/button';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { facilityApi } from '@/api/modules';
import type { FacilityData } from '@/api/types';

export const FacilityList = () => {
  const [facilities, setFacilities] = useState<FacilityData[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusUpdateLoading, setStatusUpdateLoading] = useState<string | null>(null);
  const [deleteLoading, setDeleteLoading] = useState<string | null>(null);
  const [confirmDialog, setConfirmDialog] = useState<{
    open: boolean;
    type: 'status' | 'delete';
    facilityId: string;
    facilityName: string;
    currentStatus?: boolean;
    newStatus?: boolean;
  } | null>(null);

  useEffect(() => {
    fetchFacilities();
  }, []);

  const fetchFacilities = async () => {
    try {
      setIsLoading(true);
      setError(null);
      const data = await facilityApi.getAll();
      setFacilities(data);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to fetch facilities');
    } finally {
      setIsLoading(false);
    }
  };

  const handleStatusToggle = (facility: FacilityData, newStatus: boolean) => {
    setConfirmDialog({
      open: true,
      type: 'status',
      facilityId: facility._id,
      facilityName: facility.name,
      currentStatus: facility.isActive,
      newStatus,
    });
  };

  const handleDeleteClick = (facility: FacilityData) => {
    setConfirmDialog({
      open: true,
      type: 'delete',
      facilityId: facility._id,
      facilityName: facility.name,
    });
  };

  const confirmAction = async () => {
    if (!confirmDialog) return;

    if (confirmDialog.type === 'status') {
      await confirmStatusUpdate();
    } else if (confirmDialog.type === 'delete') {
      await confirmDelete();
    }
  };

  const confirmStatusUpdate = async () => {
    if (!confirmDialog || confirmDialog.newStatus === undefined) return;

    try {
      setStatusUpdateLoading(confirmDialog.facilityId);
      await facilityApi.updateStatus(
        facilities.find((f) => f._id === confirmDialog.facilityId)?.facilityId || 0,
        confirmDialog.newStatus
      );

      // Update local state
      setFacilities((prev) =>
        prev.map((f) =>
          f._id === confirmDialog.facilityId ? { ...f, isActive: confirmDialog.newStatus } : f
        )
      );
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to update facility status');
    } finally {
      setStatusUpdateLoading(null);
      setConfirmDialog(null);
    }
  };

  const confirmDelete = async () => {
    if (!confirmDialog) return;

    try {
      setDeleteLoading(confirmDialog.facilityId);
      const facility = facilities.find((f) => f._id === confirmDialog.facilityId);
      if (!facility) return;

      await facilityApi.delete(facility.facilityId);

      // Remove from local state
      setFacilities((prev) => prev.filter((f) => f._id !== confirmDialog.facilityId));
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to delete facility');
    } finally {
      setDeleteLoading(null);
      setConfirmDialog(null);
    }
  };

  const cancelAction = () => {
    setConfirmDialog(null);
  };

  if (isLoading) {
    return (
      <Card className="p-8">
        <div className="flex items-center justify-center gap-2 text-muted-foreground">
          <Loader2 className="h-5 w-5 animate-spin" />
          <span>Loading facilities...</span>
        </div>
      </Card>
    );
  }

  if (error) {
    return (
      <Card className="p-6">
        <div className="p-4 bg-destructive/10 border border-destructive rounded-lg">
          <p className="text-sm text-destructive">{error}</p>
        </div>
      </Card>
    );
  }

  if (facilities.length === 0) {
    return (
      <Card className="p-8">
        <div className="text-center text-muted-foreground">
          <Building2 className="h-12 w-12 mx-auto mb-2 opacity-50" />
          <p>No facilities found</p>
        </div>
      </Card>
    );
  }

  return (
    <Card className="p-6">
      <div className="space-y-4">
        <div className="flex items-center justify-between pb-4 border-b">
          <div className="flex items-center gap-3">
            <Building2 className="h-6 w-6 text-primary" />
            <div>
              <h2 className="text-xl font-semibold">All Facilities</h2>
              <p className="text-sm text-muted-foreground">
                {facilities.length} {facilities.length === 1 ? 'facility' : 'facilities'} found
              </p>
            </div>
          </div>
        </div>

        <div className="space-y-2">
          {facilities.map((facility) => (
            <div
              key={facility._id}
              className="p-4 rounded-lg border bg-card hover:bg-accent/50 transition-colors"
            >
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-md bg-primary/10">
                  <Building2 className="h-4 w-4 text-primary" />
                </div>
                <div className="flex-1">
                  <p className="font-medium">{facility.name}</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Status: {facility.isActive ? 'Active' : 'Inactive'}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-2">
                    <Switch
                      checked={facility.isActive}
                      onCheckedChange={(checked) => handleStatusToggle(facility, checked)}
                      disabled={statusUpdateLoading === facility._id || deleteLoading === facility._id}
                      aria-label={`Toggle ${facility.name} status`}
                    />
                    {statusUpdateLoading === facility._id && (
                      <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                    )}
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => handleDeleteClick(facility)}
                    disabled={deleteLoading === facility._id || statusUpdateLoading === facility._id}
                    className="h-8 w-8 text-destructive hover:text-destructive hover:bg-destructive/10"
                    aria-label={`Delete ${facility.name}`}
                  >
                    {deleteLoading === facility._id ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Trash2 className="h-4 w-4" />
                    )}
                  </Button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Confirmation Dialog */}
      <AlertDialog open={confirmDialog?.open || false} onOpenChange={cancelAction}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {confirmDialog?.type === 'delete'
                ? 'Delete Facility'
                : confirmDialog?.newStatus
                  ? 'Activate Facility'
                  : 'Deactivate Facility'}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {confirmDialog?.type === 'delete' ? (
                <>
                  Are you sure you want to delete{' '}
                  <span className="font-semibold">{confirmDialog?.facilityName}</span>?
                  <span className="block mt-2 text-destructive font-medium">
                    This action cannot be undone. All data associated with this facility will be
                    permanently removed.
                  </span>
                </>
              ) : (
                <>
                  Are you sure you want to {confirmDialog?.newStatus ? 'activate' : 'deactivate'}{' '}
                  <span className="font-semibold">{confirmDialog?.facilityName}</span>?
                  {!confirmDialog?.newStatus && (
                    <span className="block mt-2 text-destructive">
                      Deactivating this facility may affect ongoing operations.
                    </span>
                  )}
                </>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={cancelAction}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmAction}
              className={confirmDialog?.type === 'delete' ? 'bg-destructive hover:bg-destructive/90' : ''}
            >
              {confirmDialog?.type === 'delete'
                ? 'Delete'
                : confirmDialog?.newStatus
                  ? 'Activate'
                  : 'Deactivate'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
};
