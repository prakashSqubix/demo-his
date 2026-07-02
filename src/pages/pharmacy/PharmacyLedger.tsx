import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  History,
  BookOpen,
  ArrowUpRight,
  ArrowDownRight,
  Activity,
  ArrowLeft,
  RefreshCw
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useTranslation } from 'react-i18next';
import { pharmacyApi } from '@/api/modules/pharmacy';

const PharmacyLedger = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();

  const [ledgerMovements, setLedgerMovements] = useState<any[]>([]);
  const [ledgerPage, setLedgerPage] = useState(1);
  const [ledgerLimit, setLedgerLimit] = useState(25);
  const [ledgerTotalPages, setLedgerTotalPages] = useState(1);
  const [ledgerTotalItems, setLedgerTotalItems] = useState(0);
  const [isLedgerLoading, setIsLedgerLoading] = useState(false);

  useEffect(() => {
    fetchLedgerMovements();
  }, [ledgerPage, ledgerLimit]);

  const fetchLedgerMovements = async () => {
    setIsLedgerLoading(true);
    try {
      const res: any = await pharmacyApi.getGlobalMovements({ page: ledgerPage, limit: ledgerLimit });
      const dataArray = res?.data || res || [];
      setLedgerMovements(dataArray);
      if (res?.pagination) {
        setLedgerTotalPages(res.pagination.totalPages || 1);
        setLedgerTotalItems(res.pagination.totalItems || 0);
      }
    } catch (error) {
      console.error("Failed to fetch ledger movements", error);
    } finally {
      setIsLedgerLoading(false);
    }
  };

  return (
    <div className="h-full bg-slate-50/50 animate-in fade-in duration-500">
      <div className="max-w-[1400px] mx-auto space-y-6">
        
        <div className="flex items-center gap-4 mb-6">
          <Button variant="ghost" className="h-9 px-2 text-slate-500" onClick={() => navigate('/pharmacy')}>
            <ArrowLeft size={16} className="mr-2" /> Back to Dashboard
          </Button>
        </div>

        <Card className="border-slate-200/60 shadow-sm overflow-hidden flex flex-col min-h-[600px] bg-white">
          <CardHeader className="bg-white border-b border-slate-100 py-5">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-xl flex items-center gap-2 text-slate-800">
                  <History className="text-emerald-600" size={24} />
                  Global Stock Ledger
                </CardTitle>
                <CardDescription className="mt-1 text-sm">
                  Comprehensive audit trail of all inbound and outbound pharmacy stock movements.
                </CardDescription>
              </div>
              <Button variant="outline" size="sm" className="gap-2 h-9" onClick={() => fetchLedgerMovements()}>
                <RefreshCw size={16} className={isLedgerLoading ? 'animate-spin' : ''} />
                Refresh
              </Button>
            </div>
          </CardHeader>
          
          <div className="flex-1 overflow-auto bg-slate-50/30">
            <table className="w-full text-sm text-left whitespace-nowrap min-w-[800px]">
              <thead className="text-[12px] text-slate-500 uppercase bg-slate-50 sticky top-0 z-10 border-b border-slate-200">
                <tr>
                  <th className="px-6 py-4 font-semibold">Date & Time</th>
                  <th className="px-6 py-4 font-semibold">Transaction ID</th>
                  <th className="px-6 py-4 font-semibold">Item & Batch</th>
                  <th className="px-6 py-4 font-semibold text-center">Type</th>
                  <th className="px-6 py-4 font-semibold text-right">Quantity</th>
                  <th className="px-6 py-4 font-semibold text-right">Opening</th>
                  <th className="px-6 py-4 font-semibold text-right">Closing</th>
                  <th className="px-6 py-4 font-semibold">Recorded By</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {isLedgerLoading ? (
                  <tr>
                    <td colSpan={8} className="px-6 py-16 text-center text-sm text-slate-400">
                      <Activity className="animate-spin mx-auto text-emerald-400 mb-3" size={28} />
                      Loading ledger entries...
                    </td>
                  </tr>
                ) : ledgerMovements.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-6 py-16 text-center text-sm text-slate-400">
                      <BookOpen className="mx-auto text-slate-300 mb-3" size={40} />
                      No stock movements found in this period.
                    </td>
                  </tr>
                ) : ledgerMovements.map((mov, i) => (
                  <tr key={mov._id || i} className="hover:bg-slate-50/80 transition-colors bg-white">
                    <td className="px-6 py-4">
                      <div className="text-slate-800 font-medium">{new Date(mov.createdAt).toLocaleDateString()}</div>
                      <div className="text-xs text-slate-400 mt-0.5">{new Date(mov.createdAt).toLocaleTimeString()}</div>
                    </td>
                    <td className="px-6 py-4 text-slate-600 font-mono text-[12px] uppercase">
                      {mov.referenceId || mov._id?.substring(0, 8)}
                    </td>
                    <td className="px-6 py-4">
                      <div className="font-semibold text-slate-800">{mov.medicineName || 'Unknown Medicine'}</div>
                      <div className="text-[11px] text-slate-500 font-mono mt-1">Batch: {mov.batchNumber || mov.batchId || 'N/A'}</div>
                    </td>
                    <td className="px-6 py-4 text-center">
                      <Badge variant="outline" className={`text-[11px] shadow-sm px-2.5 py-0.5 ${mov.type === 'IN' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-rose-50 text-rose-700 border-rose-200'}`}>
                        {mov.type === 'IN' ? <ArrowDownRight size={14} className="mr-1" /> : <ArrowUpRight size={14} className="mr-1" />}
                        {mov.type || 'OUT'}
                      </Badge>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <span className={`font-bold text-sm ${mov.type === 'IN' ? 'text-emerald-600' : 'text-slate-700'}`}>
                        {mov.type === 'IN' ? '+' : ''}{mov.quantity}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <span className="text-slate-600 font-medium">
                        {mov.prevStock ?? '-'}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <span className="text-slate-800 font-bold">
                        {mov.newStock ?? '-'}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-slate-500 text-sm font-medium">
                      {mov.createdByName || mov.createdBy || 'System'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          
          {/* Pagination Controls */}
          {ledgerMovements.length > 0 && (
            <div className="flex items-center justify-between px-6 py-4 border-t border-slate-100 bg-slate-50 text-sm text-slate-500">
              <div className="flex items-center gap-3">
                <span className="font-medium">Rows per page:</span>
                <Select value={ledgerLimit.toString()} onValueChange={(val) => { setLedgerLimit(Number(val)); setLedgerPage(1); }}>
                  <SelectTrigger className="h-9 w-20 bg-white border-slate-200">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="25">25</SelectItem>
                    <SelectItem value="50">50</SelectItem>
                    <SelectItem value="100">100</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="flex items-center gap-6">
                <span className="font-medium">Showing {(ledgerPage - 1) * ledgerLimit + 1} to {Math.min(ledgerPage * ledgerLimit, ledgerTotalItems)} of {ledgerTotalItems > 0 ? ledgerTotalItems : 'many'}</span>
                <div className="flex items-center gap-2">
                  <Button 
                    variant="outline" 
                    size="sm" 
                    onClick={() => setLedgerPage(prev => Math.max(1, prev - 1))}
                    disabled={ledgerPage === 1 || isLedgerLoading}
                    className="h-9 px-4 bg-white hover:bg-slate-100"
                  >
                    Previous
                  </Button>
                  <Button 
                    variant="outline" 
                    size="sm" 
                    onClick={() => setLedgerPage(prev => Math.min(ledgerTotalPages, prev + 1))}
                    disabled={ledgerPage === ledgerTotalPages || isLedgerLoading}
                    className="h-9 px-4 bg-white hover:bg-slate-100"
                  >
                    Next
                  </Button>
                </div>
              </div>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
};

export default PharmacyLedger;
