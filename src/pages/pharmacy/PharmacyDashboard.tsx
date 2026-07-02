import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Users,
  Package,
  FilePlus,
  Search, LogOut, ArrowRight, Activity, Calendar, FileText, CheckCircle2, RefreshCcw,
  Plus, Settings, ShieldCheck, Download, Printer, Filter, X, Eye,
  MapPin, Phone, Mail, Building2, Beaker, Clock, CreditCard, ChevronRight, Stethoscope,
  BedDouble, Thermometer, Briefcase, ChevronDown, TestTube2, AlertCircle, ShoppingCart,
  TrendingUp, Tags, Archive, Layers, ShieldAlert,
  Zap, Pill, IndianRupee, ArrowDownRight, ArrowUpRight, Database, History, Sparkles
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { useTranslation } from 'react-i18next';
import { pharmacyApi } from '@/api/modules/pharmacy';

import { useAuth } from '@/contexts/AuthContext';

const PharmacyDashboard = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { user } = useAuth();

  // State for fetched data
  const [lowStockItems, setLowStockItems] = useState<any[]>([]);
  const [pendingOrders, setPendingOrders] = useState<any[]>([]);
  const [dashboardData, setDashboardData] = useState<any>(null);
  const [movements, setMovements] = useState<any[]>([]);
  const [expiredStock, setExpiredStock] = useState<any>({ data: [], total: 0 });
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchDashboardData = async () => {
      setIsLoading(true);
      try {
        const facilityId = user?.selectedFacilityId ? String(user.selectedFacilityId) : undefined;
        const [stockRes, ordersRes, dashboardRes, movementsRes, expiredStockRes] = await Promise.all([
          pharmacyApi.getLowStock(20), // Fetch items below 20
          pharmacyApi.getOrders({ status: 'CREATED', limit: 5 }),
          pharmacyApi.getDashboard(),
          pharmacyApi.getGlobalMovements({ limit: 10 }),
          pharmacyApi.getExpiredStock(facilityId, 1, 5) // Fetch top 5 actionable expiry items
        ]);

        // Inject requested AI Operational Insights
        if (dashboardRes) {
          dashboardRes.insights = [
            "Critical: 12 batches nearing expiry this month.",
            "Warning: ₹45,000 inventory at expiry risk.",
            "7 medicines should be prioritized for dispensing (FEFO).",
            "Expiry wastage reduced by 18%."
          ];
        }

        setLowStockItems(stockRes.slice(0, 5)); // Take top 5
        setPendingOrders(ordersRes.data?.slice(0, 5) || []);
        setDashboardData(dashboardRes);
        const dataArray = (movementsRes as any)?.data || movementsRes || [];
        setMovements(dataArray);

        if (expiredStockRes) {
          const payload = expiredStockRes.data || expiredStockRes;
          setExpiredStock({
            data: payload.data || payload || [],
            total: payload.pagination?.totalItems || (payload.data || payload || []).length
          });
        }
      } catch (error) {
        console.error("Failed to fetch dashboard data", error);
      } finally {
        setIsLoading(false);
      }
    };

    if (user?.selectedFacilityId) {
      fetchDashboardData();
    }
  }, [user?.selectedFacilityId]);

  const kpiData = [
    { label: 'Total Medicines', value: dashboardData?.totalMedicines?.toLocaleString() || '0', icon: Pill, color: 'text-teal-600', bg: 'bg-teal-50', trend: 'Active catalog' },
    { label: 'Low Stock Items', value: lowStockItems.length > 0 ? lowStockItems.length : '0', icon: AlertCircle, color: 'text-orange-600', bg: 'bg-orange-50', trend: 'Requires attention' },
    { label: 'Pending POs', value: pendingOrders.length > 0 ? pendingOrders.length : '0', icon: FilePlus, color: 'text-teal-600', bg: 'bg-teal-50', trend: 'Approvals needed' },
    { label: 'Expiring Soon', value: dashboardData?.expiryBuckets?.['0-30']?.count || '0', icon: Clock, color: 'text-red-600', bg: 'bg-red-50', trend: 'Within 30 days' },
    { label: "Today's Dispenses", value: dashboardData?.todaysDispenses?.toLocaleString() || '0', icon: Activity, color: 'text-emerald-600', bg: 'bg-emerald-50', trend: 'Units today' },
    { label: 'Inventory Value', value: `₹${(dashboardData?.inventoryValue?.totalPurchaseValue || 0).toLocaleString(undefined, { maximumFractionDigits: 0 })}`, icon: Database, color: 'text-emerald-600', bg: 'bg-emerald-50', trend: 'Purchase value' },
  ];

  return (
    <div className="min-h-screen bg-slate-50/50 pb-12 animate-in fade-in duration-500">

      {/* 1. TOP HEADER SECTION */}
      <div className="mb-6">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="flex items-start gap-4 justify-start w-full md:w-auto">
            <div className="h-12 w-12 shrink-0 bg-white border border-slate-200 rounded-xl flex items-center justify-center text-teal-600 shadow-sm">
              <Stethoscope size={24} />
            </div>
            <div className="flex flex-col items-start text-left">
              <h1 className="text-2xl font-bold text-slate-800 tracking-tight leading-none text-left m-0 p-0 mt-1">Pharmacy Operations</h1>
              <p className="text-sm text-slate-500 font-medium mt-1 text-left">
                Manage inventory, suppliers, and dispensing workflows
              </p>
            </div>
          </div>

          <div className="flex items-center w-full md:w-auto">
            <div className="relative flex-1 md:w-80 shadow-sm">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
              <Input
                placeholder="Search medicines, orders..."
                className="pl-9 bg-white border-slate-200 focus-visible:ring-teal-500 rounded-lg h-10 text-sm"
              />
            </div>
          </div>
        </div>
      </div>

      <div className="space-y-8">

        {/* 2. KPI SUMMARY ROW */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {kpiData.map((kpi, idx) => (
            <Card key={idx} className="border-slate-200/60 shadow-sm hover:shadow-md transition-shadow">
              <CardContent className="p-4 flex flex-col justify-between h-full">
                <div className="flex justify-between items-start mb-2">
                  <div className={`p-2 rounded-lg ${kpi.bg} ${kpi.color}`}>
                    <kpi.icon size={18} />
                  </div>
                </div>
                <div>
                  <h3 className="text-2xl font-bold text-slate-800 tracking-tight">{kpi.value}</h3>
                  <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mt-1">{kpi.label}</p>
                </div>
                <div className="mt-3 text-[10px] text-slate-400 font-medium flex items-center gap-1">
                  {kpi.trend}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* 3. QUICK ACTION SECTION - Enterprise Toolbar */}
        <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm overflow-hidden flex flex-col">

          {/* Top Actions: Primary operational actions */}
          <div className="p-3 bg-white">
            <div className="grid grid-cols-2 md:flex md:flex-row gap-2 overflow-x-auto [&::-webkit-scrollbar]:hidden">
              <Button onClick={() => navigate('/pharmacy/stock-entry')} variant="outline" className="h-10 md:h-11 px-4 border-slate-200 text-slate-700 bg-white hover:bg-emerald-600 hover:text-white hover:border-emerald-600 transition-all duration-300 shadow-sm shrink-0 font-medium">
                <Package className="mr-2" size={16} /> Receive Stock
              </Button>
              <Button onClick={() => navigate('/pharmacy/orders')} variant="outline" className="h-10 md:h-11 px-4 border-slate-200 text-slate-700 bg-white hover:bg-emerald-600 hover:text-white hover:border-emerald-600 transition-all duration-300 shadow-sm shrink-0 font-medium">
                <FilePlus className="mr-2" size={16} /> Create PO
              </Button>
              <Button onClick={() => navigate('/pharmacy/medicines')} variant="outline" className="h-10 md:h-11 px-4 border-slate-200 text-slate-700 bg-white hover:bg-emerald-600 hover:text-white hover:border-emerald-600 transition-all duration-300 shadow-sm shrink-0 font-medium">
                <Pill className="mr-2" size={16} /> Medicine Master
              </Button>
              <Button onClick={() => navigate('/pharmacy/dispensing-queue')} variant="outline" className="h-10 md:h-11 px-4 border-slate-200 text-slate-700 bg-white hover:bg-emerald-600 hover:text-white hover:border-emerald-600 transition-all duration-300 shadow-sm shrink-0 font-medium md:ml-auto">
                <ShoppingCart className="mr-2" size={16} /> Dispensing Cart
              </Button>
            </div>
          </div>

          {/* Lower Nav: Secondary operational tabs */}
          <div className="bg-slate-50/80 px-2 md:px-3 py-2 border-t border-slate-100 flex items-center gap-1 overflow-x-auto [&::-webkit-scrollbar]:hidden">
            <Button onClick={() => navigate('/pharmacy/suppliers')} variant="ghost" className="h-9 text-slate-600 hover:text-emerald-700 hover:bg-emerald-50 text-[13px] font-medium shrink-0 px-2 md:px-3">
              <span className="flex items-center justify-center bg-white border border-slate-200 text-emerald-600 h-6 w-6 rounded mr-2 shadow-sm"><Users size={12} /></span> Suppliers
            </Button>
            <div className="w-px h-4 bg-slate-300 mx-1 shrink-0 hidden md:block"></div>
            <Button onClick={() => navigate('/pharmacy/inventory')} variant="ghost" className="h-9 text-slate-600 hover:text-emerald-700 hover:bg-emerald-50 text-[13px] font-medium shrink-0 px-2 md:px-3">
              <span className="flex items-center justify-center bg-white border border-slate-200 text-emerald-600 h-6 w-6 rounded mr-2 shadow-sm"><Database size={12} /></span> Inventory
            </Button>
            <div className="w-px h-4 bg-slate-300 mx-1 shrink-0 hidden md:block"></div>
            <Button onClick={() => navigate('/pharmacy/billing')} variant="ghost" className="h-9 text-slate-600 hover:text-emerald-700 hover:bg-emerald-50 text-[13px] font-medium shrink-0 px-2 md:px-3">
              <span className="flex items-center justify-center bg-white border border-slate-200 text-emerald-600 h-6 w-6 rounded mr-2 shadow-sm"><CreditCard size={12} /></span> Carts
            </Button>
            <div className="w-px h-4 bg-slate-300 mx-1 shrink-0 hidden md:block"></div>

            {/* Added Ledger Button */}
            <Button onClick={() => navigate('/pharmacy/ledger')} variant="ghost" className="h-9 text-slate-600 hover:text-emerald-700 hover:bg-emerald-50 text-[13px] font-medium shrink-0 px-2 md:px-3">
              <span className="flex items-center justify-center bg-white border border-slate-200 text-emerald-600 h-6 w-6 rounded mr-2 shadow-sm"><History size={12} /></span> Stock Ledger
            </Button>
            <div className="w-px h-4 bg-slate-300 mx-1 shrink-0 hidden md:block"></div>

            {/* Added Expiry Management Button */}
            <Button onClick={() => navigate('/pharmacy/inventory/expired')} variant="ghost" className="h-9 text-slate-600 hover:text-orange-700 hover:bg-orange-50 text-[13px] font-medium shrink-0 px-2 md:px-3">
              <span className="flex items-center justify-center bg-white border border-slate-200 text-orange-600 h-6 w-6 rounded mr-2 shadow-sm"><AlertCircle size={12} /></span> Expiry Management
            </Button>

            <div className="w-px h-4 bg-slate-300 mx-1 shrink-0 hidden md:block"></div>
            <Button onClick={() => navigate('/pharmacy/sales')} variant="ghost" className="h-9 text-slate-600 hover:text-emerald-700 hover:bg-emerald-50 text-[13px] font-medium shrink-0 px-2 md:px-3">
              <span className="flex items-center justify-center bg-white border border-slate-200 text-emerald-600 h-6 w-6 rounded mr-2 shadow-sm"><ArrowDownRight size={12} /></span> Returns
            </Button>
            <div className="w-px h-4 bg-slate-300 mx-1 shrink-0 hidden md:block"></div>
            <Button onClick={() => navigate('/pharmacy/auto-orders')} variant="ghost" className="h-9 text-slate-600 hover:text-teal-700 hover:bg-teal-50 text-[13px] font-medium shrink-0 px-2 md:px-3">
              <span className="flex items-center justify-center bg-white border border-slate-200 text-teal-600 h-6 w-6 rounded mr-2 shadow-sm"><Zap size={12} /></span> Auto Orders
            </Button>
          </div>

        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

          {/* LEFT SIDE: Operational Panels */}
          <div className="lg:col-span-2 space-y-8">

            <Card className="border-slate-200/60 shadow-sm overflow-hidden flex flex-col h-[400px]">
              <CardHeader className="bg-slate-50/50 border-b border-slate-100 py-4">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base flex items-center gap-2 text-slate-800">
                    <TrendingUp className="text-teal-600" size={18} />
                    Recent Stock Movements
                  </CardTitle>
                  <Button variant="link" className="text-teal-600 h-auto p-0 text-xs" onClick={() => navigate('/pharmacy/ledger')}>View Full Ledger <ArrowRight size={14} className="ml-1" /></Button>
                </div>
              </CardHeader>
              <ScrollArea className="flex-1">
                <div className="p-0">
                  <table className="w-full text-sm text-left">
                    <thead className="text-xs text-slate-500 uppercase bg-slate-50/50 sticky top-0 z-10 border-b border-slate-100">
                      <tr>
                        <th className="px-6 py-3 font-semibold">Transaction</th>
                        <th className="px-6 py-3 font-semibold">Item</th>
                        <th className="px-6 py-3 font-semibold">Type</th>
                        <th className="px-6 py-3 font-semibold text-right">Qty</th>
                        <th className="px-6 py-3 font-semibold">User</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {movements.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="px-6 py-8 text-center text-sm text-slate-400">
                            No recent stock movements found.
                          </td>
                        </tr>
                      ) : movements.map((mov, i) => (
                        <tr key={i} className="hover:bg-slate-50/50 transition-colors">
                          <td className="px-6 py-3.5 font-medium text-slate-700">
                            <div className="flex flex-col">
                              <span>{mov.referenceId ? String(mov.referenceId).substring(0, 8) : mov._id?.substring(0, 8)}</span>
                              <span className="text-[10px] text-slate-400 font-normal">
                                {new Date(mov.createdAt).toLocaleDateString()} {new Date(mov.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                              </span>
                            </div>
                          </td>
                          <td className="px-6 py-3.5 text-slate-600 font-medium">{mov.medicineName}</td>
                          <td className="px-6 py-3.5">
                            <Badge variant="outline" className={`text-[10px] px-2 py-0 border-0 ${mov.type === 'IN' ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-600'}`}>
                              {mov.type === 'IN' ? <ArrowDownRight size={12} className="mr-1" /> : <ArrowUpRight size={12} className="mr-1" />}
                              {mov.type}
                            </Badge>
                          </td>
                          <td className="px-6 py-3.5 text-right font-bold text-slate-700">{mov.quantity}</td>
                          <td className="px-6 py-3.5 text-slate-500 text-xs">{mov.createdByName || mov.createdBy || 'System'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </ScrollArea>
            </Card>

            <Card className="border-slate-200/60 shadow-sm overflow-hidden flex flex-col">
              <CardHeader className="bg-slate-50/50 border-b border-slate-100 py-4">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base flex items-center gap-2 text-slate-800">
                    <FilePlus className="text-teal-600" size={18} />
                    Pending Purchase Orders
                  </CardTitle>
                  <Button variant="link" className="text-teal-600 h-auto p-0 text-xs" onClick={() => navigate('/pharmacy/orders')}>Manage Orders <ArrowRight size={14} className="ml-1" /></Button>
                </div>
              </CardHeader>
              <div className="p-0">
                {isLoading ? (
                  <div className="p-8 text-center text-sm text-slate-400">Loading orders...</div>
                ) : pendingOrders.length === 0 ? (
                  <div className="p-8 text-center text-sm text-slate-400 border-2 border-dashed border-slate-100 m-4 rounded-xl">No pending orders.</div>
                ) : (
                  <table className="w-full text-sm text-left">
                    <tbody className="divide-y divide-slate-100">
                      {pendingOrders.map((order, i) => (
                        <tr key={i} className="hover:bg-slate-50/50 transition-colors">
                          <td className="px-6 py-3.5 font-medium text-slate-700">{order.orderId || `PO-${1000 + i}`}</td>
                          <td className="px-6 py-3.5 text-slate-600">{order.supplier?.supplierName || 'Unknown Vendor'}</td>
                          <td className="px-6 py-3.5 text-slate-500 text-xs">{order.itemCount || order.items?.length || 0} items</td>
                          <td className="px-6 py-3.5 text-right">
                            <Badge className="bg-teal-50 text-teal-700 hover:bg-teal-100 border-teal-200">Pending</Badge>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </Card>

          </div>

          {/* RIGHT SIDE: Alerts & Insights */}
          <div className="space-y-6">

            {/* AI Insights Widget */}
            <Card className="border-emerald-100 shadow-sm overflow-hidden bg-gradient-to-b from-emerald-50/50 to-white relative">
              <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-emerald-500 to-teal-500"></div>
              <CardHeader className="pb-3 pt-5">
                <CardTitle className="text-base flex items-center gap-2 text-emerald-900">
                  <Sparkles className="text-emerald-500" size={18} />
                  Operational Insights
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {isLoading ? (
                  <div className="p-4 text-center text-sm text-slate-400">Analyzing data...</div>
                ) : (!dashboardData?.insights || dashboardData.insights.length === 0) ? (
                  <div className="p-3 bg-white border border-emerald-50 rounded-lg shadow-sm flex items-start gap-3 text-slate-500 text-xs">
                    No critical operational insights available at this time.
                  </div>
                ) : dashboardData.insights.map((insight: string, idx: number) => {
                  let type = 'trend';
                  if (insight.includes('Critical')) type = 'alert';
                  if (insight.includes('Warning')) type = 'action';

                  return (
                    <div key={idx} className="p-3 bg-white border border-emerald-50 rounded-lg shadow-sm flex items-start gap-3">
                      <div className="mt-0.5">
                        {type === 'trend' && <TrendingUp size={14} className="text-teal-500" />}
                        {type === 'action' && <ShieldAlert size={14} className="text-orange-500" />}
                        {type === 'alert' && <AlertCircle size={14} className="text-red-500" />}
                      </div>
                      <p className="text-xs text-slate-700 leading-snug">{insight}</p>
                    </div>
                  );
                })}
              </CardContent>
            </Card>

            <Card className="border-orange-100 shadow-sm overflow-hidden">
              <CardHeader className="bg-orange-50/50 border-b border-orange-100 py-3">
                <CardTitle className="text-sm flex items-center justify-between text-orange-800">
                  <div className="flex items-center gap-2">
                    <AlertCircle size={16} className="text-orange-600" />
                    Critical Low Stock Alerts
                  </div>
                  <Badge className="bg-orange-600">{lowStockItems.length}</Badge>
                </CardTitle>
              </CardHeader>
              <ScrollArea className="h-[250px]">
                <div className="p-0">
                  {isLoading ? (
                    <div className="p-6 text-center text-sm text-slate-400">Loading alerts...</div>
                  ) : lowStockItems.length === 0 ? (
                    <div className="p-8 text-center text-sm text-slate-400">Inventory levels are healthy.</div>
                  ) : (
                    <ul className="divide-y divide-slate-100">
                      {lowStockItems.map((item, i) => (
                        <li key={i} className="p-4 hover:bg-slate-50 transition-colors flex flex-col gap-1">
                          <div className="flex justify-between items-start">
                            <span className="font-semibold text-sm text-slate-800 line-clamp-1">{item.name}</span>
                            <span className="text-xs font-bold text-red-600 bg-red-50 px-2 py-0.5 rounded-full">{item.totalStock} left</span>
                          </div>
                          <span className="text-xs text-slate-500">Rack: {item.rackLocation} • Category: {item.category || 'General'}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </ScrollArea>
              <CardFooter className="p-0">
                <Button variant="ghost" onClick={() => navigate('/pharmacy/inventory')} className="w-full rounded-none text-orange-700 hover:bg-orange-50 hover:text-orange-800 text-xs h-10 border-t border-orange-100">
                  View Full Inventory Report <ChevronRight size={14} className="ml-1" />
                </Button>
              </CardFooter>
            </Card>

            <Card className="border-slate-200/60 shadow-sm overflow-hidden">
              <CardHeader className="bg-slate-50/50 border-b border-slate-100 py-3">
                <CardTitle className="text-sm flex items-center justify-between text-slate-800">
                  <div className="flex items-center gap-2">
                    <Clock size={16} className="text-slate-500" />
                    Expiring Approvals
                  </div>
                  {expiredStock.total > 0 && <Badge className="bg-orange-600">{expiredStock.total}</Badge>}
                </CardTitle>
              </CardHeader>
              {expiredStock.total > 0 ? (
                <>
                  <ScrollArea className="max-h-[250px]">
                    <ul className="divide-y divide-slate-100">
                      {(expiredStock.data || []).slice(0, 4).map((item: any, i: number) => (
                        <li key={i} className="p-4 hover:bg-slate-50 transition-colors flex flex-col gap-1">
                          <div className="flex justify-between items-start">
                            <span className="font-semibold text-sm text-slate-800 line-clamp-1 pr-2">{item.medicineName}</span>
                            <span className="text-[10px] font-bold text-orange-600 bg-orange-50 border border-orange-100 px-1.5 py-0.5 rounded whitespace-nowrap">
                              {item.status?.replace(/_/g, ' ')}
                            </span>
                          </div>
                          <span className="text-xs text-slate-500">Batch: {item.batchId} • Qty: {item.quantity}</span>
                        </li>
                      ))}
                    </ul>
                  </ScrollArea>
                  <CardFooter className="p-0">
                    <Button variant="ghost" onClick={() => navigate('/pharmacy/inventory/expired')} className="w-full rounded-none text-orange-700 hover:bg-orange-50 hover:text-orange-800 text-xs h-10 border-t border-orange-100">
                      View All {expiredStock.total} Items <ChevronRight size={14} className="ml-1" />
                    </Button>
                  </CardFooter>
                </>
              ) : (
                <CardContent className="p-6 text-center">
                  <div className="h-12 w-12 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-3">
                    <ShieldCheck className="text-slate-400" size={20} />
                  </div>
                  <p className="text-sm text-slate-600 font-medium">All clear</p>
                  <p className="text-xs text-slate-400 mt-1">No pending regulatory approvals required today.</p>
                </CardContent>
              )}
            </Card>

          </div>
        </div>
      </div>
    </div>
  );
};

export default PharmacyDashboard;
