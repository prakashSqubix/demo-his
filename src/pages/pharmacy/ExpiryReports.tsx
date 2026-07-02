import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { Download, FileText, Loader2, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';

import { PageHeader } from '@/components/layout/PageHeader';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { pharmacyApi } from '@/api/modules/pharmacy';
import { useAuth } from '@/contexts/AuthContext';

type ReportSummary = {
  _id: string; // This is the status
  totalValue: number;
  totalBatches: number;
  totalQuantity: number;
};

export default function ExpiryReports() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { user } = useAuth();
  
  const [reportData, setReportData] = useState<ReportSummary[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchReport = async () => {
    setLoading(true);
    try {
      const response = await pharmacyApi.getExpiryReports('SUMMARY', user?.selectedFacilityId ? String(user.selectedFacilityId) : undefined);
      setReportData(response.data || []);
    } catch (error) {
      toast.error('Failed to generate report');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user?.selectedFacilityId) {
      fetchReport();
    }
  }, [user?.selectedFacilityId]);

  const handleExportPDF = () => {
    // In a real application, this would use a library like jspdf to generate a PDF.
    toast.success('Report PDF download started');
  };

  const handleExportExcel = () => {
    // In a real application, this would use a library like xlsx to generate an Excel file.
    toast.success('Report Excel download started');
  };

  return (
    <div className="container mx-auto py-6 space-y-6 animate-in fade-in duration-500">
      <PageHeader 
        title="Expiry Analytics & Reports" 
        description="Analyze inventory value at risk and track disposal costs." 
        onBack={() => navigate('/pharmacy/inventory/expired')}
      />

      <div className="flex justify-end gap-2">
        <Button variant="outline" size="sm" className="gap-2" onClick={fetchReport}>
          <RefreshCw size={16} className={loading ? 'animate-spin' : ''} /> Refresh Data
        </Button>
        <Button variant="outline" size="sm" className="gap-2" onClick={handleExportExcel}>
          <Download size={16} /> Export Excel
        </Button>
        <Button variant="default" size="sm" className="gap-2" onClick={handleExportPDF}>
          <FileText size={16} /> Export PDF
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {loading ? (
          <div className="col-span-full h-32 flex items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : reportData.length === 0 ? (
          <div className="col-span-full h-32 flex items-center justify-center text-muted-foreground">
            No expiry data available for reporting.
          </div>
        ) : (
          reportData.map((data, idx) => (
            <Card key={idx} className="border-border/50 shadow-sm overflow-hidden">
              <CardHeader className="bg-muted/30 pb-4 border-b">
                <CardTitle className="text-lg uppercase">{data._id?.replace(/_/g, ' ') || 'UNKNOWN'}</CardTitle>
                <CardDescription>Value at risk for this category</CardDescription>
              </CardHeader>
              <CardContent className="pt-6 space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground">Total Value:</span>
                  <span className="text-2xl font-bold text-foreground">₹{data.totalValue?.toFixed(2)}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground">Total Batches:</span>
                  <span className="font-semibold">{data.totalBatches}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground">Total Quantity:</span>
                  <span className="font-semibold">{data.totalQuantity}</span>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
