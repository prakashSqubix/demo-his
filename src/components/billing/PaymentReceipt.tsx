/**
 * Payment Receipt Component
 * Generates a printable payment receipt
 */

import { forwardRef } from 'react';
import { Separator } from '@/components/ui/separator';

interface PaymentReceiptProps {
  receiptNumber: string;
  date: string;
  patient: {
    name: string;
    uhid: string;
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
}

export const PaymentReceipt = forwardRef<HTMLDivElement, PaymentReceiptProps>(
  ({ receiptNumber, date, patient, facility, payment, billSummary }, ref) => {
    const formatCurrency = (value: number) => {
      return new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR',
        maximumFractionDigits: 2,
      }).format(value);
    };

    const formatDate = (dateString: string) => {
      return new Date(dateString).toLocaleString('en-IN', {
        dateStyle: 'medium',
        timeStyle: 'short',
      });
    };

    return (
      <div
        ref={ref}
        className="bg-white text-black p-8 max-w-md mx-auto font-mono text-sm"
        style={{ width: '300px' }}
      >
        {/* Header */}
        <div className="text-center mb-4">
          <h1 className="text-lg font-bold">{facility.name}</h1>
          <p className="text-xs">{facility.address}</p>
          <p className="text-xs">Tel: {facility.phone}</p>
        </div>

        <Separator className="my-3 bg-black" />

        {/* Receipt Info */}
        <div className="text-center mb-4">
          <h2 className="font-bold">PAYMENT RECEIPT</h2>
          <p className="text-xs">{receiptNumber}</p>
          <p className="text-xs">{formatDate(date)}</p>
        </div>

        <Separator className="my-3 bg-black" />

        {/* Patient Info */}
        <div className="mb-4">
          <p><strong>Patient:</strong> {patient.name}</p>
          <p><strong>UHID:</strong> {patient.uhid}</p>
          <p><strong>Phone:</strong> {patient.phone}</p>
        </div>

        <Separator className="my-3 bg-black" />

        {/* Bill Summary */}
        <div className="mb-4 space-y-1">
          <div className="flex justify-between">
            <span>Gross Total:</span>
            <span>{formatCurrency(billSummary.grossTotal)}</span>
          </div>
          {billSummary.discount > 0 && (
            <div className="flex justify-between">
              <span>Discount:</span>
              <span>-{formatCurrency(billSummary.discount)}</span>
            </div>
          )}
          <div className="flex justify-between font-bold">
            <span>Net Total:</span>
            <span>{formatCurrency(billSummary.netTotal)}</span>
          </div>
          <div className="flex justify-between text-xs">
            <span>Previously Paid:</span>
            <span>{formatCurrency(billSummary.previouslyPaid)}</span>
          </div>
        </div>

        <Separator className="my-3 bg-black" />

        {/* Payment Details */}
        <div className="mb-4 bg-gray-100 p-3 rounded">
          <div className="text-center mb-2">
            <span className="font-bold">PAYMENT RECEIVED</span>
          </div>
          <div className="flex justify-between text-lg font-bold">
            <span>Amount:</span>
            <span>{formatCurrency(payment.amount)}</span>
          </div>
          <div className="flex justify-between text-xs mt-1">
            <span>Method:</span>
            <span>{payment.method}</span>
          </div>
          {payment.cardLastFour && (
            <div className="flex justify-between text-xs">
              <span>Card:</span>
              <span>****{payment.cardLastFour}</span>
            </div>
          )}
          {payment.upiId && (
            <div className="flex justify-between text-xs">
              <span>UPI:</span>
              <span>{payment.upiId}</span>
            </div>
          )}
        </div>

        {/* Balance */}
        <div className="mb-4">
          <div className="flex justify-between font-bold text-lg">
            <span>Balance Due:</span>
            <span className={billSummary.balanceDue > 0 ? 'text-red-600' : 'text-green-600'}>
              {formatCurrency(billSummary.balanceDue)}
            </span>
          </div>
        </div>

        <Separator className="my-3 bg-black" />

        {/* Footer */}
        <div className="text-center text-xs space-y-2">
          <p>Thank you for your payment!</p>
          <p>This is a computer generated receipt.</p>
          <p>Please retain for your records.</p>
        </div>

        {/* Barcode placeholder */}
        <div className="text-center mt-4">
          <div className="inline-block border-2 border-black px-4 py-1">
            <span className="font-mono text-xs">{receiptNumber}</span>
          </div>
        </div>
      </div>
    );
  }
);

PaymentReceipt.displayName = 'PaymentReceipt';
