import React, { useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Search, Plus, Trash2, ArrowRight, Wallet, CheckCircle2, ShoppingCart, RefreshCcw, Tag, ArrowLeftRight } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

// Mock Exchange Page mapping to Screen 5 (Exchange/Adjusted Billing) & Screen 6 (Payment Collection)
const PharmacyExchange = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const invoiceRef = searchParams.get('invoiceId') || 'INV-12345';
  const creditAmount = parseFloat(searchParams.get('credit') || '0') || 500.00; // Mock default

  const [cartItems, setCartItems] = useState([
    { id: '1', name: 'Paracetamol 500mg', qty: 2, price: 50.00, total: 100.00 },
    { id: '2', name: 'Vitamin C', qty: 1, price: 150.00, total: 150.00 }
  ]);
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [paymentMode, setPaymentMode] = useState('CASH');
  
  const subtotal = cartItems.reduce((acc, item) => acc + item.total, 0);
  const discount = 10.00; // Mock
  const newCartTotal = subtotal - discount;
  const finalPayable = Math.max(0, newCartTotal - creditAmount);
  const remainingCredit = Math.max(0, creditAmount - newCartTotal);

  return (
    <div className="h-[calc(100vh-4rem)] flex flex-col bg-slate-50/50">
      {/* Top Section */}
      <div className="bg-white border-b border-slate-200 px-4 md:px-6 py-4 flex items-center justify-between sticky top-0 z-10 shadow-sm">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => navigate('/pharmacy/sales')} className="text-slate-500 hover:text-slate-800">
            <ArrowLeft size={20} />
          </Button>
          <div>
            <h1 className="text-xl font-bold text-slate-800 flex items-center gap-2">
              <RefreshCcw className="text-purple-600" size={24} />
              Exchange Billing
            </h1>
            <p className="text-sm text-slate-500 mt-1">Ref: {invoiceRef} • Credit Note Applied</p>
          </div>
        </div>
        
        <div className="flex gap-4 items-center">
          <div className="text-right">
            <div className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Available Credit</div>
            <div className="text-lg font-bold text-purple-700">₹{creditAmount.toFixed(2)}</div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 overflow-auto p-4 md:p-6 flex flex-col lg:flex-row gap-6">
        
        {/* Left: Cart Table */}
        <div className="flex-1 flex flex-col bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
            <h2 className="font-bold text-slate-700 flex items-center gap-2">
              <ShoppingCart size={18} className="text-emerald-600" /> New Medicines Cart
            </h2>
            <div className="relative w-64">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <Input placeholder="Search medicine..." className="pl-9 h-9 text-sm" />
            </div>
          </div>
          
          <div className="flex-1 overflow-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-[11px] text-slate-500 uppercase bg-slate-50/80 border-b border-slate-200 sticky top-0">
                <tr>
                  <th className="px-4 py-3 font-semibold">Medicine</th>
                  <th className="px-4 py-3 font-semibold text-center">Qty</th>
                  <th className="px-4 py-3 font-semibold text-right">Unit Price</th>
                  <th className="px-4 py-3 font-semibold text-right">Total</th>
                  <th className="px-4 py-3 font-semibold text-center w-12"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {cartItems.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/50">
                    <td className="px-4 py-3 font-medium text-slate-800">{item.name}</td>
                    <td className="px-4 py-3 text-center">
                      <Input type="number" value={item.qty} className="w-16 h-8 text-center mx-auto" readOnly />
                    </td>
                    <td className="px-4 py-3 text-right text-slate-600">₹{item.price.toFixed(2)}</td>
                    <td className="px-4 py-3 text-right font-bold text-slate-800">₹{item.total.toFixed(2)}</td>
                    <td className="px-4 py-3 text-center">
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-red-500 hover:bg-red-50">
                        <Trash2 size={16} />
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right: Adjustment Summary */}
        <div className="w-full lg:w-96 flex flex-col gap-4">
          <Card className="border-slate-200 shadow-sm border-t-4 border-t-purple-500">
            <CardHeader className="pb-3 bg-slate-50/50 border-b border-slate-100">
              <CardTitle className="text-lg flex items-center justify-between">
                <span>Adjustment Summary</span>
                <Badge variant="outline" className="bg-purple-50 text-purple-700 border-purple-200 font-mono">
                  CRN-ADJUST
                </Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-4 space-y-3 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>Cart Total</span>
                <span className="font-semibold text-slate-800">₹{subtotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Discount</span>
                <span className="text-emerald-600">-₹{discount.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-slate-600 border-b border-slate-100 pb-3">
                <span>New Payable</span>
                <span className="font-bold text-slate-800">₹{newCartTotal.toFixed(2)}</span>
              </div>
              
              <div className="flex justify-between text-purple-700 font-medium pt-1">
                <span className="flex items-center gap-1"><Tag size={14}/> Credit Applied</span>
                <span>-₹{Math.min(creditAmount, newCartTotal).toFixed(2)}</span>
              </div>
              
              <div className="pt-3 border-t border-slate-200 mt-2">
                <div className="flex justify-between items-center mb-1">
                  <span className="text-base font-bold text-slate-800">Final Payable</span>
                  <span className="text-2xl font-black tracking-tight text-slate-900">₹{finalPayable.toFixed(2)}</span>
                </div>
                {remainingCredit > 0 && (
                  <div className="text-right text-xs font-semibold text-emerald-600">
                    Remaining Credit Note: ₹{remainingCredit.toFixed(2)}
                  </div>
                )}
              </div>
            </CardContent>
            <CardFooter className="p-4 pt-0 bg-white">
              <Button 
                onClick={() => setIsPaymentModalOpen(true)}
                className="w-full h-12 text-base font-bold bg-slate-900 hover:bg-slate-800 text-white shadow-md rounded-xl"
              >
                Collect Payment <ArrowRight size={18} className="ml-2" />
              </Button>
            </CardFooter>
          </Card>
        </div>
      </div>

      {/* Screen 6: Payment Collection Modal */}
      <Dialog open={isPaymentModalOpen} onOpenChange={setIsPaymentModalOpen}>
        <DialogContent className="max-w-3xl flex flex-col p-0 overflow-hidden bg-slate-50">
          <DialogHeader className="p-5 bg-slate-900 text-white">
            <div className="flex justify-between items-center">
              <DialogTitle className="text-xl flex items-center gap-2">
                <Wallet size={20} className="text-emerald-400" /> Payment Collection
              </DialogTitle>
              <div className="text-right">
                <div className="text-xs text-slate-400 uppercase tracking-wide">Final Payable</div>
                <div className="text-2xl font-black tracking-tight">₹{finalPayable.toFixed(2)}</div>
              </div>
            </div>
          </DialogHeader>

          <div className="p-6 flex gap-6">
            <div className="flex-1 space-y-4">
              <h3 className="font-semibold text-slate-700 text-sm mb-2">Select Payment Mode</h3>
              <div className="grid grid-cols-2 gap-3">
                {['CASH', 'UPI', 'CARD', 'SPLIT'].map(mode => (
                  <Button
                    key={mode}
                    variant={paymentMode === mode ? 'default' : 'outline'}
                    className={cn("h-14 justify-start px-4 text-sm font-bold transition-all", paymentMode === mode ? "bg-emerald-600 hover:bg-emerald-700 shadow-md scale-[1.02]" : "bg-white text-slate-600")}
                    onClick={() => setPaymentMode(mode)}
                  >
                    {mode === 'CASH' && <Wallet size={18} className="mr-3 opacity-80" />}
                    {mode === 'SPLIT' && <ArrowLeftRight size={18} className="mr-3 opacity-80" />}
                    {mode}
                  </Button>
                ))}
              </div>
              
              {paymentMode === 'SPLIT' && (
                <div className="mt-4 space-y-3 bg-white p-4 rounded-xl border border-slate-200">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-slate-600">Cash Amount</span>
                    <Input type="number" className="w-32 h-9 text-right font-bold" placeholder="0.00" />
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-slate-600">UPI Amount</span>
                    <Input type="number" className="w-32 h-9 text-right font-bold" placeholder="0.00" />
                  </div>
                </div>
              )}
            </div>

            <div className="w-72 bg-white rounded-xl border border-slate-200 p-5 flex flex-col">
              <h4 className="font-semibold text-slate-700 text-sm mb-4">Transaction Summary</h4>
              <div className="space-y-3 text-sm flex-1">
                <div className="flex justify-between text-slate-600">
                  <span>Cart Total</span>
                  <span>₹{newCartTotal.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-purple-700 font-medium">
                  <span>Credit Applied</span>
                  <span>-₹{Math.min(creditAmount, newCartTotal).toFixed(2)}</span>
                </div>
                <div className="pt-2 border-t border-slate-100 flex justify-between font-bold text-slate-800 text-base">
                  <span>Total Due</span>
                  <span>₹{finalPayable.toFixed(2)}</span>
                </div>
              </div>
              <Button className="w-full h-12 mt-4 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-base shadow-lg rounded-xl">
                <CheckCircle2 size={18} className="mr-2" /> Complete Bill
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default PharmacyExchange;
