import React, { useState, useEffect } from 'react';
import { ShieldCheck, Banknote, Activity, CheckCircle2, RefreshCw } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { pharmacyApi } from '@/api/modules/pharmacy';

interface PharmacyBillingModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  draftBill: any;
  onPaymentSuccess: (bill: any) => void;
}

const PharmacyBillingModal: React.FC<PharmacyBillingModalProps> = ({
  open,
  onOpenChange,
  draftBill,
  onPaymentSuccess,
}) => {
  const [isProcessing, setIsProcessing] = useState(false);

  // Credit Note State
  const [isFetchingCreditNotes, setIsFetchingCreditNotes] = useState(false);
  const [availableCreditNotes, setAvailableCreditNotes] = useState<any[]>([]);
  const [selectedCreditNotes, setSelectedCreditNotes] = useState<string[]>([]);
  const [activeCreditNote, setActiveCreditNote] = useState<any | null>(null);
  const [creditApplied, setCreditApplied] = useState<number>(0);

  // Payment Breakdown State
  // Payment Breakdown State
  const [paymentBreakdown, setPaymentBreakdown] = useState<{ mode: string; amount: number; referenceNumber?: string; cashDetails?: any }[]>([]);
  const [pendingPaymentMode, setPendingPaymentMode] = useState<string>('CASH');
  const [pendingPaymentAmount, setPendingPaymentAmount] = useState<string>('');
  const [pendingPaymentRef, setPendingPaymentRef] = useState<string>('');
  const [paymentNotes, setPaymentNotes] = useState('');

  // Cash Calculator State
  const [tenderedAmount, setTenderedAmount] = useState<string>('');

  const grandTotal = draftBill?.totalAmount || 0;

  const fetchCredits = () => {
    if (draftBill?.patientPhone) {
      setIsFetchingCreditNotes(true);
      pharmacyApi.getCustomerCredits(draftBill.patientPhone)
        .then((credits) => {
          setAvailableCreditNotes(credits || []);
          if (activeCreditNote && !credits?.find((c: any) => c._id === activeCreditNote._id)) {
            setActiveCreditNote(null);
            setSelectedCreditNotes([]);
            setCreditApplied(0);
          }
        })
        .catch((err) => {
          console.error('Failed to fetch credit notes:', err);
          setAvailableCreditNotes([]);
        })
        .finally(() => setIsFetchingCreditNotes(false));
    } else {
      setAvailableCreditNotes([]);
    }
  };

  // Reset states when modal opens
  useEffect(() => {
    if (open && draftBill) {
      setCreditApplied(0);
      setPaymentBreakdown([]);
      setPaymentNotes('');
      setSelectedCreditNotes([]);
      setActiveCreditNote(null);
      setPendingPaymentMode('CASH');
      setPendingPaymentAmount('');
      setPendingPaymentRef('');
      setTenderedAmount('');

      // Do not auto-set payment breakdown; let the user do it manually.
      // if (grandTotal > 0) {
      //   setPaymentBreakdown([{ mode: 'CASH', amount: grandTotal }]);
      // }

      fetchCredits();
    }
  }, [open, draftBill, grandTotal]);

  const handleAddPayment = () => {
    const amt = parseFloat(pendingPaymentAmount);
    if (isNaN(amt) || amt <= 0) {
      toast.error('Please enter a valid amount');
      return;
    }

    let cashDetails = undefined;
    if (pendingPaymentMode === 'CASH') {
      const tendered = parseFloat(tenderedAmount) || 0;
      if (tendered < amt) {
        toast.error('Tendered amount must be greater than or equal to payment amount');
        return;
      }
      
      const expectedChange = tendered - amt;

      cashDetails = {
        tenderedAmount: tendered,
        changeAmount: expectedChange,
      };
    }

    setPaymentBreakdown([...paymentBreakdown, { mode: pendingPaymentMode, amount: amt, referenceNumber: pendingPaymentRef, cashDetails }]);
    setPendingPaymentAmount('');
    setPendingPaymentRef('');
    setTenderedAmount('');
  };

  const handleCompleteBilling = async () => {
    if (!draftBill) return;

    if (pendingPaymentAmount && parseFloat(pendingPaymentAmount) > 0) {
      toast.error('You have entered a payment amount. Please click "Add Payment" first.');
      return;
    }

    const totalPayments = paymentBreakdown.reduce((sum, p) => sum + p.amount, 0);
    const totalSettled = creditApplied + totalPayments;

    if (Math.abs(totalSettled - grandTotal) > 0.05) {
      toast.error(`Settlement mismatch. Expected ₹${grandTotal}, Got ₹${totalSettled}`);
      return;
    }

    try {
      setIsProcessing(true);
      const payload = {
        invoiceId: draftBill.billNumber || draftBill._id,
        grandTotal: grandTotal,
        creditNotes: selectedCreditNotes.map((id) => ({ creditNoteId: id, appliedAmount: creditApplied })),
        payments: paymentBreakdown,
        totalCreditApplied: creditApplied,
        totalAdditionalPayment: totalPayments,
        totalSettledAmount: totalSettled,
        settlementStatus: 'PAID',
        notes: paymentNotes || undefined,
      };

      const result = await pharmacyApi.completePharmacyBilling(payload);
      toast.success('Billing completed successfully');
      onPaymentSuccess(result.data || result);
    } catch (error: any) {
      console.error('Payment Error:', error);
      toast.error(error?.response?.data?.message || 'Failed to complete billing');
    } finally {
      setIsProcessing(false);
    }
  };

  if (!draftBill) return null;

  return (
    <Dialog open={open} onOpenChange={(val) => !isProcessing && onOpenChange(val)}>
      <DialogContent className="max-w-3xl w-[95vw] p-0 flex flex-col rounded-xl overflow-hidden bg-slate-50 border-slate-200">
        {/* Header */}
        <div className="bg-white px-5 py-4 border-b border-slate-200 flex items-center justify-between shrink-0">
          <div>
            <DialogTitle className="text-lg font-bold text-slate-800">Complete Billing</DialogTitle>
            <DialogDescription className="text-xs text-slate-500 mt-1">
              {draftBill.patientName || 'Walk-in Patient'} • Bill {draftBill.billNumber || 'DRAFT'}
            </DialogDescription>
          </div>
          <div className="text-right">
            <div className="text-xs text-slate-500 font-bold uppercase tracking-wider">Total Payable</div>
            <div className="text-xl font-black text-emerald-700">₹{grandTotal.toFixed(2)}</div>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-auto p-4 flex flex-col gap-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            
            {/* Credit Note Section */}
            <Card className="shadow-sm border-slate-200">
              <CardHeader className="pb-3 bg-slate-50/50 border-b border-slate-100 flex flex-row items-center justify-between">
                <CardTitle className="text-sm font-bold flex items-center gap-2 m-0">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  Apply Credit Note
                </CardTitle>
                <Button 
                  variant="ghost" 
                  size="sm" 
                  className="h-6 w-6 p-0 text-slate-500 hover:text-emerald-600 hover:bg-emerald-50 rounded-full"
                  onClick={fetchCredits}
                  disabled={isFetchingCreditNotes}
                  title="Refresh Credit Notes"
                >
                  <RefreshCw className={cn("w-3.5 h-3.5", isFetchingCreditNotes && "animate-spin")} />
                </Button>
              </CardHeader>
              <CardContent className="pt-4 space-y-4">
                {isFetchingCreditNotes ? (
                  <div className="flex items-center justify-center p-4 text-slate-500 text-sm gap-2">
                    <Activity className="w-4 h-4 animate-spin" /> Fetching credits...
                  </div>
                ) : availableCreditNotes.length > 0 ? (
                  <div className="space-y-3">
                    <Select
                      value={selectedCreditNotes[0] || ''}
                      onValueChange={(val) => {
                        setSelectedCreditNotes([val]);
                        const cnote = availableCreditNotes.find((c) => c._id === val);
                        setActiveCreditNote(cnote);
                        if (cnote) {
                          const maxToApply = Math.min(cnote.remainingAmount, grandTotal);
                          setCreditApplied(maxToApply);
                          // Auto-adjust breakdown
                          const newBalance = grandTotal - maxToApply;
                          const currentPayments = paymentBreakdown.reduce((sum, p) => sum + p.amount, 0);
                          if (currentPayments > newBalance) {
                            // If existing payments exceed new balance, clear them to let user re-enter
                            setPaymentBreakdown([]);
                          }
                        }
                      }}
                    >
                      <SelectTrigger className="h-10 border-emerald-300 bg-emerald-50 focus:ring-emerald-500">
                        <SelectValue placeholder="Select Credit Note" />
                      </SelectTrigger>
                      <SelectContent>
                        {availableCreditNotes.map((cnote) => (
                          <SelectItem key={cnote._id} value={cnote._id}>
                            {cnote.creditNoteNumber} - Balance: ₹{cnote.remainingAmount.toFixed(2)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>

                    {activeCreditNote && (
                      <div className="bg-slate-50 rounded-lg p-3 border border-slate-200 text-sm space-y-2">
                        <div className="flex justify-between text-emerald-700 font-bold">
                          <span>Applied to Bill:</span>
                          <span>₹{creditApplied.toFixed(2)}</span>
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="text-sm text-slate-500 bg-slate-50 p-3 rounded-lg border border-dashed border-slate-200 text-center">
                    No active credit notes found.
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Bill Summary Section */}
            <Card className="shadow-sm border-slate-200">
              <CardHeader className="pb-3 bg-slate-50/50 border-b border-slate-100">
                <CardTitle className="text-sm font-bold flex items-center gap-2">
                  <Banknote className="w-4 h-4 text-emerald-600" />
                  Bill Summary
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-4 space-y-3">
                <div className="flex justify-between items-center bg-slate-50 p-2 rounded-lg border border-slate-100">
                  <span className="text-slate-600 font-medium text-sm">Invoice Total</span>
                  <span className="font-bold text-base">₹{grandTotal.toFixed(2)}</span>
                </div>
                {creditApplied > 0 && (
                  <div className="flex justify-between items-center bg-emerald-50 p-2 rounded-lg border border-emerald-100 text-emerald-700">
                    <span className="font-medium text-sm">Credit Applied</span>
                    <span className="font-bold text-base">- ₹{creditApplied.toFixed(2)}</span>
                  </div>
                )}
                <div
                  className={cn(
                    'flex justify-between items-center p-3 rounded-xl border-2',
                    grandTotal - creditApplied === 0
                      ? 'bg-emerald-100 border-emerald-200 text-emerald-800'
                      : 'bg-amber-50 border-amber-200 text-amber-800'
                  )}
                >
                  <span className="font-bold text-sm">Balance Payable</span>
                  <span className="font-black text-xl">₹{Math.max(0, grandTotal - creditApplied).toFixed(2)}</span>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Payment Breakdown Section */}
          {grandTotal - creditApplied > 0 && (
            <Card className="shadow-sm border-emerald-200">
              <CardHeader className="pb-3 bg-emerald-50/50 border-b border-emerald-100">
                <CardTitle className="text-sm font-bold">Collect Payment</CardTitle>
              </CardHeader>
              <CardContent className="pt-4 space-y-4">
                {/* Active Payments List */}
                {paymentBreakdown.length > 0 && (
                  <div className="space-y-2">
                    {paymentBreakdown.map((pb, idx) => (
                      <div key={idx} className="flex items-center gap-2 bg-slate-50 p-2 rounded-lg border border-slate-200">
                        <Badge variant="outline" className="bg-white shrink-0 text-[10px]">
                          {pb.mode}
                        </Badge>
                        <span className="font-bold flex-1 text-right text-sm">₹{pb.amount.toFixed(2)}</span>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-6 w-6 p-0 rounded-full text-red-500 hover:bg-red-50"
                          onClick={() => {
                            const newBreakdown = [...paymentBreakdown];
                            newBreakdown.splice(idx, 1);
                            setPaymentBreakdown(newBreakdown);
                          }}
                        >
                          ✕
                        </Button>
                      </div>
                    ))}
                  </div>
                )}

                {/* Add new payment logic */}
                {(() => {
                  const remaining = grandTotal - creditApplied - paymentBreakdown.reduce((sum, p) => sum + p.amount, 0);
                  if (remaining <= 0) return null;

                  return (
                    <div className="flex flex-col gap-3 pt-2">
                      <div className="flex gap-2">
                        <Select value={pendingPaymentMode} onValueChange={setPendingPaymentMode}>
                          <SelectTrigger className="w-1/3 h-9 text-sm">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="CASH">Cash</SelectItem>
                            <SelectItem value="UPI">UPI</SelectItem>
                            <SelectItem value="CARD">Card</SelectItem>
                            <SelectItem value="BANK_TRANSFER">Bank</SelectItem>
                            <SelectItem value="WALLET">Wallet</SelectItem>
                          </SelectContent>
                        </Select>
                        <div className="relative flex-1">
                          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 font-bold">₹</span>
                          <Input
                            type="number"
                            placeholder="Amount"
                            className="pl-8 h-9 text-sm"
                            value={pendingPaymentAmount}
                            onChange={(e) => setPendingPaymentAmount(e.target.value)}
                          />
                        </div>
                      </div>
                      {pendingPaymentMode !== 'CASH' && (
                        <Input
                          placeholder="Reference / Transaction ID"
                          className="h-9 text-sm"
                          value={pendingPaymentRef}
                          onChange={(e) => setPendingPaymentRef(e.target.value)}
                        />
                      )}

                      {pendingPaymentMode === 'CASH' && (
                        <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 space-y-3 mt-2">
                          <div className="flex gap-4 items-center">
                            <div className="flex-1">
                              <Label className="text-xs text-slate-500">Tendered Amount (₹)</Label>
                              <Input 
                                type="number" 
                                className="h-8 mt-1" 
                                value={tenderedAmount} 
                                onChange={(e) => setTenderedAmount(e.target.value)} 
                                placeholder="Customer gave..." 
                              />
                            </div>
                            <div className="flex-1">
                              <Label className="text-xs text-slate-500">Change to Return (₹)</Label>
                              <div className="h-8 mt-1 flex items-center px-3 bg-slate-100 border border-slate-200 rounded-md font-bold text-slate-700">
                                {tenderedAmount && !isNaN(parseFloat(tenderedAmount)) && parseFloat(tenderedAmount) >= (parseFloat(pendingPaymentAmount) || remaining) ? (parseFloat(tenderedAmount) - (parseFloat(pendingPaymentAmount) || remaining)).toFixed(2) : '0.00'}
                              </div>
                            </div>
                          </div>
                        </div>
                      )}
                      <div className="flex justify-between items-center">
                        <span className="text-xs text-slate-500">
                          Remaining: <span className="font-bold text-slate-800">₹{remaining.toFixed(2)}</span>
                        </span>
                        <Button variant="outline" size="sm" className="h-8 text-xs border-emerald-200 text-emerald-600 hover:bg-emerald-50" onClick={handleAddPayment}>
                          Add Payment
                        </Button>
                      </div>
                    </div>
                  );
                })()}
              </CardContent>
            </Card>
          )}

          <div className="mt-2 space-y-1">
            <Label className="text-xs text-slate-600">Payment Notes (Optional)</Label>
            <Textarea
              placeholder="Any comments regarding this billing..."
              value={paymentNotes}
              onChange={(e) => setPaymentNotes(e.target.value)}
              className="resize-none h-16 text-sm"
            />
          </div>
        </div>

        {/* Footer */}
        <div className="bg-white px-5 py-4 border-t border-slate-200 flex items-center justify-between shrink-0">
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={isProcessing}>
            Cancel
          </Button>
          <Button
            className="bg-emerald-600 hover:bg-emerald-700 text-white min-w-[120px]"
            onClick={handleCompleteBilling}
            disabled={isProcessing}
          >
            {isProcessing ? (
              <><Activity size={16} className="mr-2 animate-spin" /> Processing...</>
            ) : (
              <><CheckCircle2 size={16} className="mr-2" /> Complete Bill</>
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default PharmacyBillingModal;
