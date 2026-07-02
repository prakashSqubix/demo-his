/**
 * Payment Collection Dialog
 * Allows collecting payments with multiple methods (Cash, Card, UPI)
 */

import { useState } from 'react';
import { CreditCard, Banknote, Smartphone, X } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Separator } from '@/components/ui/separator';
import { toast } from 'sonner';

export interface PaymentData {
  id: string;
  date: string;
  method: 'Cash' | 'Card' | 'UPI';
  amount: number;
  reference: string;
  cardLastFour?: string;
  upiId?: string;
}

interface PaymentCollectionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  balanceDue: number;
  patientName: string;
  uhid: string;
  onPaymentComplete: (payment: PaymentData) => void;
}

export function PaymentCollectionDialog({
  open,
  onOpenChange,
  balanceDue,
  patientName,
  uhid,
  onPaymentComplete,
}: PaymentCollectionDialogProps) {
  const [paymentMethod, setPaymentMethod] = useState<'Cash' | 'Card' | 'UPI'>('Cash');
  const [amount, setAmount] = useState(balanceDue.toString());
  const [cardLastFour, setCardLastFour] = useState('');
  const [upiId, setUpiId] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 2,
    }).format(value);
  };

  const generateReceiptNumber = () => {
    const timestamp = Date.now().toString(36).toUpperCase();
    const random = Math.random().toString(36).substring(2, 6).toUpperCase();
    return `RCP-${timestamp}-${random}`;
  };

  const handleSubmit = async () => {
    const paymentAmount = parseFloat(amount);

    if (isNaN(paymentAmount) || paymentAmount <= 0) {
      toast.error('Please enter a valid amount');
      return;
    }

    if (paymentAmount > balanceDue) {
      toast.error('Payment amount cannot exceed balance due');
      return;
    }

    if (paymentMethod === 'Card' && cardLastFour.length !== 4) {
      toast.error('Please enter last 4 digits of card');
      return;
    }

    if (paymentMethod === 'UPI' && !upiId.trim()) {
      toast.error('Please enter UPI ID');
      return;
    }

    setIsProcessing(true);

    // Simulate payment processing
    await new Promise(resolve => setTimeout(resolve, 1500));

    const payment: PaymentData = {
      id: generateReceiptNumber(),
      date: new Date().toISOString(),
      method: paymentMethod,
      amount: paymentAmount,
      reference: generateReceiptNumber(),
      ...(paymentMethod === 'Card' && { cardLastFour }),
      ...(paymentMethod === 'UPI' && { upiId }),
    };

    onPaymentComplete(payment);
    setIsProcessing(false);
    onOpenChange(false);

    // Reset form
    setAmount(balanceDue.toString());
    setCardLastFour('');
    setUpiId('');
    setPaymentMethod('Cash');
  };

  const handleQuickAmount = (percentage: number) => {
    const quickAmount = Math.round(balanceDue * percentage);
    setAmount(quickAmount.toString());
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Collect Payment</DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Patient Info */}
          <div className="bg-muted/50 rounded-lg p-3">
            <p className="font-medium">{patientName}</p>
            <p className="text-sm text-muted-foreground">{uhid}</p>
            <p className="text-lg font-bold text-destructive mt-1">
              Balance Due: {formatCurrency(balanceDue)}
            </p>
          </div>

          {/* Payment Method Selection */}
          <div className="space-y-3">
            <Label>Payment Method</Label>
            <RadioGroup
              value={paymentMethod}
              onValueChange={(value) => setPaymentMethod(value as 'Cash' | 'Card' | 'UPI')}
              className="grid grid-cols-3 gap-3"
            >
              <div>
                <RadioGroupItem value="Cash" id="cash" className="peer sr-only" />
                <Label
                  htmlFor="cash"
                  className="flex flex-col items-center justify-center rounded-lg border-2 border-muted bg-popover p-4 hover:bg-accent hover:text-accent-foreground peer-data-[state=checked]:border-primary [&:has([data-state=checked])]:border-primary cursor-pointer"
                >
                  <Banknote className="mb-2 h-6 w-6" />
                  <span className="text-sm font-medium">Cash</span>
                </Label>
              </div>
              <div>
                <RadioGroupItem value="Card" id="card" className="peer sr-only" />
                <Label
                  htmlFor="card"
                  className="flex flex-col items-center justify-center rounded-lg border-2 border-muted bg-popover p-4 hover:bg-accent hover:text-accent-foreground peer-data-[state=checked]:border-primary [&:has([data-state=checked])]:border-primary cursor-pointer"
                >
                  <CreditCard className="mb-2 h-6 w-6" />
                  <span className="text-sm font-medium">Card</span>
                </Label>
              </div>
              <div>
                <RadioGroupItem value="UPI" id="upi" className="peer sr-only" />
                <Label
                  htmlFor="upi"
                  className="flex flex-col items-center justify-center rounded-lg border-2 border-muted bg-popover p-4 hover:bg-accent hover:text-accent-foreground peer-data-[state=checked]:border-primary [&:has([data-state=checked])]:border-primary cursor-pointer"
                >
                  <Smartphone className="mb-2 h-6 w-6" />
                  <span className="text-sm font-medium">UPI</span>
                </Label>
              </div>
            </RadioGroup>
          </div>

          {/* Amount Input */}
          <div className="space-y-2">
            <Label htmlFor="amount">Amount</Label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">₹</span>
              <Input
                id="amount"
                type="number"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="pl-8 text-lg font-semibold"
                placeholder="Enter amount"
              />
            </div>
            {/* Quick Amount Buttons */}
            <div className="flex gap-2 mt-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => handleQuickAmount(0.25)}
              >
                25%
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => handleQuickAmount(0.5)}
              >
                50%
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => handleQuickAmount(0.75)}
              >
                75%
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => handleQuickAmount(1)}
              >
                Full
              </Button>
            </div>
          </div>

          {/* Card Details */}
          {paymentMethod === 'Card' && (
            <div className="space-y-2">
              <Label htmlFor="cardLastFour">Last 4 Digits of Card</Label>
              <Input
                id="cardLastFour"
                value={cardLastFour}
                onChange={(e) => setCardLastFour(e.target.value.replace(/\D/g, '').slice(0, 4))}
                placeholder="1234"
                maxLength={4}
              />
            </div>
          )}

          {/* UPI Details */}
          {paymentMethod === 'UPI' && (
            <div className="space-y-2">
              <Label htmlFor="upiId">UPI ID / Transaction Reference</Label>
              <Input
                id="upiId"
                value={upiId}
                onChange={(e) => setUpiId(e.target.value)}
                placeholder="example@upi"
              />
            </div>
          )}

          <Separator />

          {/* Actions */}
          <div className="flex gap-3">
            <Button
              variant="outline"
              className="flex-1"
              onClick={() => onOpenChange(false)}
              disabled={isProcessing}
            >
              Cancel
            </Button>
            <Button
              className="flex-1"
              onClick={handleSubmit}
              disabled={isProcessing}
            >
              {isProcessing ? 'Processing...' : `Pay ${formatCurrency(parseFloat(amount) || 0)}`}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
