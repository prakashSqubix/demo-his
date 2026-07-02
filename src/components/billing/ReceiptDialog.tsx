/**
 * Receipt Dialog
 * Shows payment receipt with print option
 */

import { useRef } from 'react';
import { Printer, Download, X } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { PaymentReceipt } from './PaymentReceipt';
import { toast } from 'sonner';

interface ReceiptDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  receiptData: {
    receiptNumber: string;
    date: string;
    patient: {
      name: string;
      mrn: string;
      phone: string;
    };
    facility: {
      name: string;
      address: string;
      phone: string;
    };
    payment: {
      method: string;
      amount: number;
      cardLastFour?: string;
      upiId?: string;
    };
    billSummary: {
      grossTotal: number;
      discount: number;
      netTotal: number;
      previouslyPaid: number;
      currentPayment: number;
      balanceDue: number;
    };
  } | null;
}

export function ReceiptDialog({ open, onOpenChange, receiptData }: ReceiptDialogProps) {
  const receiptRef = useRef<HTMLDivElement>(null);

  const handlePrint = () => {
    if (!receiptRef.current) return;

    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      toast.error('Please allow popups to print receipt');
      return;
    }

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Payment Receipt - ${receiptData?.receiptNumber}</title>
          <style>
            * {
              margin: 0;
              padding: 0;
              box-sizing: border-box;
            }
            body {
              font-family: 'Courier New', monospace;
              font-size: 12px;
              padding: 20px;
              max-width: 300px;
              margin: 0 auto;
            }
            .text-center { text-align: center; }
            .text-right { text-align: right; }
            .font-bold { font-weight: bold; }
            .text-lg { font-size: 14px; }
            .text-xs { font-size: 10px; }
            .mb-2 { margin-bottom: 8px; }
            .mb-4 { margin-bottom: 16px; }
            .mt-1 { margin-top: 4px; }
            .mt-4 { margin-top: 16px; }
            .p-3 { padding: 12px; }
            .rounded { border-radius: 4px; }
            .border-2 { border: 2px solid black; }
            .px-4 { padding-left: 16px; padding-right: 16px; }
            .py-1 { padding-top: 4px; padding-bottom: 4px; }
            hr {
              border: none;
              border-top: 1px dashed #000;
              margin: 12px 0;
            }
            .flex {
              display: flex;
              justify-content: space-between;
            }
            .bg-gray {
              background-color: #f0f0f0;
            }
            .text-red { color: #dc2626; }
            .text-green { color: #16a34a; }
            @media print {
              body { padding: 0; }
            }
          </style>
        </head>
        <body>
          ${receiptRef.current.innerHTML}
        </body>
      </html>
    `);

    printWindow.document.close();
    printWindow.focus();
    
    setTimeout(() => {
      printWindow.print();
      printWindow.close();
    }, 250);

    toast.success('Receipt sent to printer');
  };

  if (!receiptData) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Payment Receipt</DialogTitle>
        </DialogHeader>

        <div className="border rounded-lg overflow-hidden">
          <PaymentReceipt
            ref={receiptRef}
            receiptNumber={receiptData.receiptNumber}
            date={receiptData.date}
            patient={receiptData.patient}
            facility={receiptData.facility}
            payment={receiptData.payment}
            billSummary={receiptData.billSummary}
          />
        </div>

        <div className="flex gap-3 mt-4">
          <Button
            variant="outline"
            className="flex-1"
            onClick={() => onOpenChange(false)}
          >
            <X className="h-4 w-4 mr-2" />
            Close
          </Button>
          <Button className="flex-1" onClick={handlePrint}>
            <Printer className="h-4 w-4 mr-2" />
            Print Receipt
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
