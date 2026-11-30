'use client';

import { useEffect, useMemo, useRef, useState, createContext, useContext } from 'react';
import { useRouter } from 'next/navigation';
import { Search, Plus, Minus, Check, UserPlus, ChevronDown, X, MessageSquare, ChevronUp } from 'lucide-react';
import { createClient } from '@/utils/supabase/client';
import { persist, newId } from '@/lib/outbox';
import { useCachedList } from '@/hooks/useCachedList';
import { useShop } from '@/lib/shop';
import { useApp } from '@/components/AppProviders';
import { toast } from '@/lib/toast';

type Product = { id: string; name: string; category: string; stock_qty: number; low_stock: number; unit: string; sell_price: number };
type Customer = { id: string; name: string; phone: string; balance_due: number };

// Context for unsaved sale navigation guard
interface SaleGuardContextType {
  hasUnsavedSale: boolean;
  setHasUnsavedSale: (value: boolean) => void;
  confirmNavigation: (onConfirm: () => void) => void;
  clearSale: () => void;
}

const SaleGuardContext = createContext<SaleGuardContextType | null>(null);

export function useSaleGuard() {
  const ctx = useContext(SaleGuardContext);
  if (!ctx) {
    return {
      hasUnsavedSale: false,
      setHasUnsavedSale: (_value: boolean) => {},
      confirmNavigation: (onConfirm: () => void) => onConfirm(),
      clearSale: () => {},
    };
  }
  return ctx;
}

export function SaleGuardProvider({ children }: { children: React.ReactNode }) {
  const [hasUnsavedSale, setHasUnsavedSale] = useState(false);
  const [pendingNavigation, setPendingNavigation] = useState<(() => void) | null>(null);
  const { t } = useApp();

  const confirmNavigation = (onConfirm: () => void) => {
    if (!hasUnsavedSale) {
      onConfirm();
      return;
    }
    setPendingNavigation(() => onConfirm);
  };

  const clearSale = () => {
    // Clear sessionStorage draft
    if (typeof window !== 'undefined') {
      sessionStorage.removeItem('qpos_sale_draft');
    }
    setHasUnsavedSale(false);
    // The NewSaleCart component will handle clearing its own state
    // via the onClearSale callback
    window.dispatchEvent(new CustomEvent('qpos:clear-sale'));
  };

  return (
    <SaleGuardContext.Provider value={{ hasUnsavedSale, setHasUnsavedSale, confirmNavigation, clearSale }}>
      {children}
      {pendingNavigation && (
        <div className="fixed inset-0 z-50 bg-on-surface/40 flex items-center justify-center p-gutter-lg">
          <div role="dialog" aria-modal="true" aria-labelledby="unsaved-title" className="w-full max-w-md bg-surface border border-outline-variant rounded-xl p-gutter-lg flex flex-col gap-gutter-md max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between gap-gutter-sm pb-gutter-sm border-b border-outline-variant">
              <h3 id="unsaved-title" className="font-headline text-title-md text-on-surface">{t('saleCart.unsavedSaleTitle')}</h3>
            </div>
            <p className="font-body text-body-md text-on-surface-variant">{t('saleCart.unsavedSaleMessage')}</p>
            <div className="grid grid-cols-2 gap-gutter-sm pt-gutter-xs">
              <button
                type="button"
                onClick={() => {
                  clearSale();
                  pendingNavigation();
                  setPendingNavigation(null);
                }}
                className="py-gutter-md rounded-md border border-outline-variant bg-surface text-on-surface font-label text-label-lg"
              >
                {t('saleCart.discardSale')}
              </button>
              <button
                type="button"
                onClick={() => setPendingNavigation(null)}
                className="py-gutter-md rounded-md bg-primary text-on-primary hover:bg-primary-hover font-label text-label-lg"
              >
                {t('saleCart.completeSaleFirst')}
              </button>
            </div>
          </div>
        </div>
      )}
    </SaleGuardContext.Provider>
  );
}

async function fetchProducts(shopId: string): Promise<Product[]> {
  const supabase = createClient();
  const { data, error } = await supabase.from('products').select('*').eq('shop_id', shopId).eq('archived', false).order('name');
  if (error) throw error;
  return (data as Product[] | null) ?? [];
}
async function fetchCustomers(shopId: string): Promise<Customer[]> {
  const supabase = createClient();
  const { data, error } = await supabase.from('customers').select('*').eq('shop_id', shopId).order('name');
  if (error) throw error;
  return (data as Customer[] | null) ?? [];
}

function money(amount: number): string {
  return '৳ ' + amount.toLocaleString('en-IN');
}

function sanitizeDecimal(s: string): string {
  const cleaned = s.replace(/[^0-9.]/g, '');
  const [first, ...rest] = cleaned.split('.');
  return rest.length ? `${first}.${rest.join('')}` : first;
}

export default function NewSaleCart() {
  const supabase = createClient();
  const router = useRouter();
  const { shop, loading: shopLoading } = useShop();
  const { t, lang } = useApp();
  const { setHasUnsavedSale } = useSaleGuard();
  const shopId = shop?.id ?? '';
  const { data: products } = useCachedList<Product[]>(`products:${shopId}`, [], () => fetchProducts(shopId));
  const { data: customers } = useCachedList<Customer[]>(`customers:${shopId}`, [], () => fetchCustomers(shopId));

  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');
  const [cart, setCart] = useState<Record<string, number>>({});
  const [customerId, setCustomerId] = useState('');
  const [customerSearch, setCustomerSearch] = useState('');
  const [customerPickerOpen, setCustomerPickerOpen] = useState(false);
  const [remarks, setRemarks] = useState<Record<string, string>>({});
  const [remarkTargetId, setRemarkTargetId] = useState<string | null>(null);
  const [remarkText, setRemarkText] = useState('');
  const [showAllProducts, setShowAllProducts] = useState(false);

  // Long-press timer for mobile remark input
  const longPressTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const startLongPress = (id: string) => {
    longPressTimer.current = setTimeout(() => {
      setRemarkTargetId(id);
      setRemarkText(remarks[id] || '');
    }, 500);
  };
  const clearLongPress = () => {
    if (longPressTimer.current) {
      clearTimeout(longPressTimer.current);
      longPressTimer.current = null;
    }
  };

  const openRemark = (id: string) => {
    setRemarkTargetId(id);
    setRemarkText(remarks[id] || '');
  };

  const saveRemark = () => {
    if (remarkTargetId === null) return;
    setRemarks(prev => ({ ...prev, [remarkTargetId]: remarkText.trim() }));
    setRemarkTargetId(null);
    setRemarkText('');
  };

  const cancelRemark = () => {
    setRemarkTargetId(null);
    setRemarkText('');
  };

  const removeRemark = (id: string) => {
    setRemarks(prev => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
    if (remarkTargetId === id) {
      setRemarkTargetId(null);
      setRemarkText('');
    }
  };

  const remarkInputOpen = remarkTargetId !== null;
  const [discount, setDiscount] = useState('0');
  const [discountOpen, setDiscountOpen] = useState(false);
  const [received, setReceived] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [showDueModal, setShowDueModal] = useState(false);
  const [dueCustomerId, setDueCustomerId] = useState('');
  const [draftReady, setDraftReady] = useState(false);

  // Pick up a customer passed via ?customer= id when returning from "Add customer"
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem('qpos_sale_draft');
      if (raw) {
        const d = JSON.parse(raw);
        if (d && typeof d === 'object') {
          if (d.cart && typeof d.cart === 'object') setCart(d.cart);
          if (typeof d.discount === 'string') setDiscount(d.discount);
          if (typeof d.received === 'string') setReceived(d.received);
          if (typeof d.paymentMethod === 'string') setPaymentMethod(d.paymentMethod);
          if (d.discountOpen) setDiscountOpen(true);
          if (typeof d.customerId === 'string') setCustomerId(d.customerId);
          // Remarks are session-only - not restored from draft
        }
        sessionStorage.removeItem('qpos_sale_draft');
      }
      const params = new URLSearchParams(window.location.search);
      const added = params.get('customer');
      if (added) setCustomerId(added);
    } catch {
      // ignore malformed drafts
    }
    setDraftReady(true);
  }, []);

  // Auto-save the in-progress sale (cart, customer, totals)
  // so a page refresh or an accidental navigation doesn't lose the entry.
  // Remarks are session-only and not persisted.
  useEffect(() => {
    if (!draftReady) return;
    try {
      sessionStorage.setItem(
        'qpos_sale_draft',
        JSON.stringify({ cart, customerId, discount, received, paymentMethod, discountOpen }),
      );
    } catch {
      // ignore storage failures
    }
  }, [draftReady, cart, customerId, discount, received, paymentMethod, discountOpen]);

  const INITIAL_PRODUCT_LIMIT = 6;

  // Track unsaved sale state for navigation guard
  useEffect(() => {
    setHasUnsavedSale(Object.keys(cart).length > 0);
  }, [cart, setHasUnsavedSale]);

  // Listen for clear-sale event from navigation guard
  useEffect(() => {
    const handleClearSale = () => {
      setCart({});
      setCustomerId('');
      setDiscount('0');
      setReceived('');
      setPaymentMethod('cash');
      setDiscountOpen(false);
      setRemarks({});
      setCustomerSearch('');
      setCustomerPickerOpen(false);
      setShowAllProducts(false);
    };
    window.addEventListener('qpos:clear-sale', handleClearSale);
    return () => window.removeEventListener('qpos:clear-sale', handleClearSale);
  }, []);

  const categories = useMemo(() => {
    const set = new Set(products.map(p => p.category).filter(Boolean) as string[]);
    return ['All', ...Array.from(set).slice(0, 4)];
  }, [products]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    let filtered = products.filter(p => {
      if (category !== 'All' && p.category !== category) return false;
      if (q && !p.name.toLowerCase().includes(q)) return false;
      return Number(p.stock_qty) > 0;
    });
    if (!showAllProducts) {
      filtered = filtered.slice(0, INITIAL_PRODUCT_LIMIT);
    }
    return filtered;
  }, [products, query, category, showAllProducts]);

  const add = (id: string) => setCart(c => ({ ...c, [id]: (c[id] || 0) + 1 }));
  const dec = (id: string) =>
    setCart(c => {
      const next = { ...c };
      next[id] = Math.max(0, (next[id] || 0) - 1);
      if (next[id] === 0) delete next[id];
      return next;
    });
  const setQty = (id: string, val: number) =>
    setCart(c => {
      const next = { ...c };
      const v = Math.max(0, val);
      if (v === 0) delete next[id];
      else next[id] = v;
      return next;
    });

  const lines = useMemo(
    () =>
      Object.entries(cart)
        .map(([id, qty]) => {
          const p = products.find(x => x.id === id);
          return p ? { product: p, qty } : null;
        })
        .filter(Boolean) as { product: Product; qty: number }[],
    [cart, products]
  );

  const subtotal = lines.reduce((s, l) => s + Number(l.product.sell_price || 0) * l.qty, 0);
  const itemCount = lines.length;
  const dueCustomers = customers.filter(c => Number(c.balance_due || 0) > 0);
  const selectedCustomer = customers.find(c => c.id === customerId);
  const filteredCustomers = customers.filter(c => {
    const q = customerSearch.trim().toLowerCase();
    if (!q) return true;
    return `${c.name} ${c.phone || ''}`.toLowerCase().includes(q);
  });
  const disc = Math.max(0, parseInt(discount || '0', 10) || 0);
  const total = Math.max(0, subtotal - disc);
  const receivedNum = received.trim() === '' ? total : Math.max(0, Number(received) || 0);
  const due = Math.max(0, total - receivedNum);
  const change = Math.max(0, receivedNum - total);

  const saveDraft = () => {
    try {
      sessionStorage.setItem(
        'qpos_sale_draft',
        JSON.stringify({ cart, customerId, discount, received, paymentMethod, discountOpen }),
      );
    } catch {
      // ignore storage failures
    }
  };

  const startAddCustomer = () => {
    saveDraft();
    router.push('/customers/new?from=sale');
  };

  const startAddProduct = () => {
    saveDraft();
    router.push('/products/new?from=sale');
  };

  const complete = async (overrideCustomerId?: string) => {
    if (lines.length === 0 || busy) return;
    
    // Validate received amount is entered
    if (received.trim() === '') {
      setError(t('saleCart.amountReceivedRequired'));
      return;
    }
    
    const receivedValue = Math.max(0, Number(received) || 0);
    if (receivedValue <= 0) {
      setError(t('saleCart.amountReceivedPositive'));
      return;
    }
    
    const cid = overrideCustomerId ?? customerId;
    const customer = customers.find(c => c.id === cid);

    // Walk-in with an outstanding due must be assigned to a customer first.
    if (due > 0 && !customer) {
      setDueCustomerId('');
      setShowDueModal(true);
      return;
    }

    setBusy(true);
    setError('');

    const saleId = newId();
    const saleRow = {
      id: saleId,
      shop_id: shopId,
      customer_id: customer?.id || null,
      customer_name: customer?.name || t('saleCart.walkIn'),
      total_amount: total,
      amount_given: receivedNum,
      change_due: change,
      item_count: itemCount,
      payment_status: due > 0 ? 'due' : 'paid',
    };
    const itemRows = lines.map(l => ({
      id: newId(),
      sale_id: saleId,
      product_id: l.product.id,
      name: l.product.name,
      quantity: l.qty,
      price: Number(l.product.sell_price || 0),
      line_total: Number(l.product.sell_price || 0) * l.qty,
      remark: remarks[l.product.id] || null,
    }));
    const paymentRow = receivedNum > 0 ? { id: newId(), sale_id: saleId, method: paymentMethod, amount: receivedNum } : null;
    const stockRows = lines.map(l => ({ id: l.product.id, delta: l.qty }));
    const duePayload = due > 0 && customer ? { customerId: customer.id, balanceDelta: due } : null;
    const payload = { sale: saleRow, items: itemRows, payment: paymentRow, stock: stockRows, due: duePayload };

    const reset = () => {
      setCart({});
      setCustomerId('');
      setDiscount('0');
      setReceived('');
      setPaymentMethod('cash');
      setDiscountOpen(false);
      setRemarks({});
      setCustomerSearch('');
      setCustomerPickerOpen(false);
    };

    try {
      const res = await persist('sale', payload, async () => {
        const { data, error } = await supabase.rpc('replay_sale', {
          p_op_id: saleId,
          p_shop_id: shopId,
          p_sale: saleRow,
          p_items: itemRows,
          p_payment: paymentRow,
          p_stock: stockRows,
          p_customer_id: duePayload?.customerId || null,
          p_customer_delta: duePayload?.balanceDelta || 0,
        });
        return { data, error };
      });

      reset();
      setBusy(false);
      toast(t('saleCart.completed'));
      if (res.queued) return; // saved offline; SyncStatus banner will show pending
      router.push(`/sales/${saleId}`);
      router.refresh();
    } catch (e: any) {
      setError(e.message || t('saleCart.couldNotComplete'));
      setBusy(false);
    }
  };

  if (shopLoading || !shopId) {
    return <div className="bg-surface border border-outline-variant rounded-lg text-center py-12 text-on-surface-variant">{t('saleCart.loading')}</div>;
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
      {/* Product picker */}
      <section className="lg:col-span-7 flex flex-col gap-gutter-md">
        <div className="flex items-center gap-gutter-sm">
          <label className="relative flex items-center flex-1">
            <Search className="w-4 h-4 absolute left-gutter-md text-on-surface-variant pointer-events-none" aria-hidden="true" />
            <input
              type="search"
              placeholder={t('saleCart.searchProduct')}
              value={query}
              onChange={e => setQuery(e.target.value)}
              className="w-full rounded-md border border-outline-variant bg-surface pl-10 pr-gutter-md py-gutter-md text-body-md text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-colors duration-state-change"
            />
          </label>
          <button
            type="button"
            onClick={startAddProduct}
            className="inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-md rounded-md border border-outline-variant bg-surface-container-low font-label text-label-md text-on-surface hover:border-primary hover:text-primary transition-colors duration-state-change shrink-0"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>{t('saleCart.product')}</span>
          </button>
        </div>

        <div className="flex items-center gap-gutter-sm overflow-x-auto">
          {categories.map(c => (
            <button
              key={c}
              type="button"
              onClick={() => setCategory(c)}
              className={`px-gutter-md py-gutter-xs rounded-full font-label text-label-md transition-colors duration-state-change ${
                category === c
                  ? 'bg-accent text-on-accent'
                  : 'bg-surface border border-outline-variant text-on-surface-variant hover:text-on-surface'
              }`}
            >
              {c}
            </button>
          ))}
        </div>

        {visible.length === 0 ? (
          <div className="bg-surface border border-outline-variant rounded-lg text-center py-12 text-on-surface-variant">
            {t('products.noFound')}
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-gutter-md items-stretch">
              {visible.map(p => {
                const low = Number(p.stock_qty) <= Number(p.low_stock ?? 5);
                const hasRemark = Boolean(remarks[p.id]);
                return (
                  <div
                    key={p.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => add(p.id)}
                    onKeyDown={e => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        add(p.id);
                      }
                    }}
                    onPointerDown={() => startLongPress(p.id)}
                    onPointerUp={clearLongPress}
                    onPointerLeave={clearLongPress}
                    className="text-left bg-surface border border-outline-variant hover:border-primary rounded-lg p-gutter-md flex flex-col justify-between gap-gutter-sm transition-colors duration-state-change h-full relative group cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-gutter-xs w-full">
                      <span className={`font-label text-label-sm ${low ? 'text-error' : 'text-on-surface-variant'}`}>{p.stock_qty} {t('saleCart.stockLeft')}</span>
                      <span className={`w-2 h-2 rounded-full ${low ? 'bg-error' : 'bg-accent'}`} aria-hidden="true" />
                      {hasRemark && (
                        <span className="w-2 h-2 rounded-full bg-warning text-on-warning" aria-label={t('saleCart.remarkAdded')} />
                      )}
                    </div>
                    <span className="font-title text-title-md text-on-surface block truncate">{p.name}</span>
                    <div className="flex items-center justify-between gap-gutter-xs w-full pt-gutter-xs">
                      <span className="font-label text-label-lg text-primary tabular-nums">{money(Number(p.sell_price || 0))}{p.unit === 'kg' ? '/kg' : ''}</span>
                      <span className="w-7 h-7 rounded-md bg-primary-container text-on-primary-container flex items-center justify-center">
                        <Plus className="w-4 h-4" aria-hidden="true" />
                      </span>
                    </div>
                    {/* Remark button — desktop only */}
                    <button
                      type="button"
                      onClick={e => {
                        e.stopPropagation();
                        openRemark(p.id);
                      }}
                      className={`absolute top-gutter-xs right-gutter-xs p-1 rounded-md transition-colors duration-state-change ${hasRemark ? 'bg-warning text-on-warning' : 'bg-surface-container-low border border-outline-variant text-on-surface-variant hover:bg-primary hover:text-on-primary'} opacity-0 group-hover:opacity-100 md:opacity-100`}
                      aria-label={hasRemark ? t('saleCart.editRemark') : t('saleCart.addRemark')}
                    >
                      <MessageSquare className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                );
              })}
            </div>
            {products.filter(p => Number(p.stock_qty) > 0).length > INITIAL_PRODUCT_LIMIT && (
              <button
                type="button"
                onClick={() => setShowAllProducts(v => !v)}
                className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-md rounded-md bg-surface border border-outline-variant text-on-surface hover:border-primary hover:bg-surface-container transition-colors duration-state-change"
              >
                <ChevronDown className={`w-4 h-4 transition-transform duration-state-change ${showAllProducts ? 'rotate-180' : ''}`} aria-hidden="true" />
                <span>{showAllProducts ? t('saleCart.showLessProducts') : t('saleCart.showAllProducts')}</span>
              </button>
            )}
          </>
        )}
      </section>

      {/* Cart panel */}
      <section className="lg:col-span-5 bg-surface border border-outline-variant rounded-xl p-gutter-lg flex flex-col gap-gutter-lg lg:sticky lg:top-24">
        <div className="flex items-center justify-between gap-gutter-sm pb-gutter-md border-b border-outline-variant">
          <h2 className="font-headline text-title-lg text-on-surface">{t('saleCart.cart')}</h2>
          <span className="inline-flex items-center px-gutter-sm py-gutter-xs rounded-full bg-accent-container text-on-accent-container font-label text-label-sm tabular-nums">
            {itemCount} {itemCount === 1 ? t('common.item') : t('common.items')}
          </span>
        </div>

        {error && (
          <div role="alert" className="p-gutter-md rounded-md bg-error-container border border-error/20 text-on-error-container text-body-sm">
            {error}
          </div>
        )}

        <div className="flex flex-col gap-gutter-md">
          {lines.length === 0 ? (
            <p className="text-center text-on-surface-variant py-6 font-body text-body-md">{t('saleCart.emptyCart')}</p>
          ) : (
            lines.map(l => (
              <div key={l.product.id} className="flex items-center justify-between gap-gutter-sm">
                <div className="flex flex-col min-w-0">
                  <span className="font-title text-title-md text-on-surface truncate">{l.product.name}</span>
                  {remarks[l.product.id] && (
                    <span className="font-body text-body-xs text-on-warning-container bg-warning-container/20 px-gutter-sm py-gutter-xs rounded-md break-words truncate max-w-[200px] block mt-gutter-xs" title={remarks[l.product.id]}>
                      {remarks[l.product.id]}
                    </span>
                  )}
                  <span className="font-body text-body-sm text-on-surface-variant tabular-nums">
                    {money(Number(l.product.sell_price || 0))}{l.product.unit === 'kg' ? ' /kg' : ''}
                  </span>
                </div>
                {l.product.unit === 'kg' ? (
                  <div className="flex flex-col items-end gap-gutter-sm shrink-0">
                    <div className="flex items-center gap-gutter-sm">
                      <button type="button" onClick={() => setQty(l.product.id, Math.max(0, Math.round((l.qty - 0.5) * 100) / 100))} aria-label={t('saleCart.decreaseWeight')} className="w-7 h-7 rounded-md border border-outline-variant bg-surface-container-low flex items-center justify-center hover:bg-surface-container">
                        <Minus className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                      <input
                        type="text"
                        inputMode="decimal"
                        aria-label={`${t('saleCart.weightInKgFor')} ${l.product.name}`}
                        value={l.qty}
                        onChange={e => setQty(l.product.id, Number(sanitizeDecimal(e.target.value)) || 0)}
                        className="w-14 text-right rounded-md border border-outline-variant bg-surface px-gutter-xs py-gutter-xs font-mono text-body-sm text-on-surface tabular-nums focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
                      />
                      <span className="font-body text-body-sm text-on-surface-variant">kg</span>
                      <button type="button" onClick={() => setQty(l.product.id, Math.round((l.qty + 0.5) * 100) / 100)} aria-label={t('saleCart.increaseWeight')} className="w-7 h-7 rounded-md border border-outline-variant bg-surface-container-low flex items-center justify-center hover:bg-surface-container">
                        <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                    <div className="flex items-center gap-gutter-sm">
                      {([
                        { label: '250g', value: 0.25 },
                        { label: '500g', value: 0.5 },
                        { label: '1kg', value: 1 },
                      ] as const).map(q => (
                        <button
                          key={q.label}
                          type="button"
                          onClick={() => setQty(l.product.id, q.value)}
                          className="px-gutter-md py-gutter-xs rounded-md border border-accent bg-accent-container text-on-accent-container font-label text-label-md hover:bg-accent hover:text-on-accent transition-colors duration-state-change"
                        >
                          {q.label}
                        </button>
                      ))}
                      <button type="button" onClick={() => setQty(l.product.id, 0)} aria-label={t('saleCart.removeItem')} className="w-7 h-7 rounded-md border border-outline-variant bg-surface-container-low flex items-center justify-center hover:bg-surface-container">
                        <X className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center gap-gutter-sm shrink-0">
                    <button type="button" onClick={() => dec(l.product.id)} aria-label={t('saleCart.decreaseQty')} className="w-8 h-8 rounded-md border border-outline-variant bg-surface-container-low flex items-center justify-center hover:bg-surface-container">
                      <Minus className="w-4 h-4" aria-hidden="true" />
                    </button>
                    <span className="font-mono text-mono-md text-on-surface tabular-nums w-6 text-center">{l.qty}</span>
                    <button type="button" onClick={() => add(l.product.id)} aria-label={t('saleCart.increaseQty')} className="w-8 h-8 rounded-md border border-outline-variant bg-surface-container-low flex items-center justify-center hover:bg-surface-container">
                      <Plus className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>

        <div className="flex flex-col gap-gutter-sm pt-gutter-md border-t border-outline-variant">
          {customerPickerOpen ? (
            <div className="flex flex-col gap-gutter-sm rounded-xl border-2 border-primary/20 bg-surface p-gutter-md">
              <div className="flex items-center justify-between gap-gutter-sm">
                <label htmlFor="customer-search" className="font-headline text-title-md text-on-surface">{t('saleCart.chooseCustomer')}</label>
                <button
                  type="button"
                  onClick={() => { setCustomerPickerOpen(false); setCustomerSearch(''); }}
                  aria-label={t('saleCart.closeCustomerSearch')}
                  className="w-9 h-9 rounded-lg border border-outline-variant bg-surface flex items-center justify-center text-on-surface-variant hover:border-primary"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>

              <div className="relative">
                <Search className="w-5 h-5 absolute left-gutter-md top-1/2 -translate-y-1/2 text-primary pointer-events-none" aria-hidden="true" />
                <input
                  id="customer-search"
                  type="search"
                  autoFocus
                  placeholder={t('saleCart.searchCustomer')}
                  value={customerSearch}
                  onChange={e => setCustomerSearch(e.target.value)}
                  className="w-full h-12 rounded-lg border-2 border-outline-variant bg-surface pl-12 pr-gutter-md text-body-md font-semibold text-on-surface placeholder:text-on-surface-variant placeholder:font-normal focus:border-primary focus:ring-4 focus:ring-primary/15 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-[1fr_auto] gap-gutter-xs">
                <button
                  type="button"
                  onClick={() => { setCustomerId(''); setCustomerPickerOpen(false); setCustomerSearch(''); }}
                  className={`h-10 rounded-lg border-2 font-label text-label-md font-bold transition-colors ${
                    customerId === '' ? 'border-primary bg-primary text-on-primary' : 'border-outline-variant bg-surface text-on-surface hover:border-primary'
                  }`}
                >
                  {t('saleCart.walkIn')}
                </button>
                <button
                  type="button"
                  onClick={startAddCustomer}
                  className="h-10 inline-flex items-center gap-gutter-xs rounded-lg border-2 border-outline-variant bg-surface-container-low px-gutter-md font-label text-label-md font-bold text-on-surface hover:border-primary hover:text-primary"
                >
                  <UserPlus className="w-4 h-4" aria-hidden="true" />
                  <span>{t('saleCart.addNewCustomer')}</span>
                </button>
              </div>

              <div className="max-h-56 overflow-y-auto flex flex-col gap-gutter-xs pr-gutter-xs">
                {filteredCustomers.length === 0 ? (
                  <div className="rounded-lg border border-dashed border-outline-variant px-gutter-md py-gutter-lg text-center text-body-sm text-on-surface-variant">
                    {t('saleCart.noCustomerMatch')} “{customerSearch}”
                  </div>
                ) : (
                  filteredCustomers.map(c => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => { setCustomerId(c.id); setCustomerPickerOpen(false); setCustomerSearch(''); }}
                      className={`w-full min-h-14 flex items-center justify-between gap-gutter-md px-gutter-md py-gutter-sm rounded-lg border-2 text-left transition-colors ${
                        customerId === c.id
                          ? 'border-primary bg-primary text-on-primary'
                          : 'border-outline-variant bg-surface text-on-surface hover:border-primary hover:bg-primary-container/20'
                      }`}
                    >
                      <span className="flex flex-col min-w-0">
                        <span className="font-title text-title-sm truncate">{c.name}</span>
                        <span className={`font-body text-body-xs tabular-nums truncate ${customerId === c.id ? 'text-on-primary/80' : 'text-on-surface-variant'}`}>{c.phone || t('saleCart.noPhone')}</span>
                      </span>
                      {Number(c.balance_due || 0) > 0 && (
                        <span className={`rounded-md px-gutter-sm py-gutter-xs font-mono text-mono-sm font-bold tabular-nums shrink-0 ${customerId === c.id ? 'bg-on-primary/10 text-on-primary' : 'bg-error-container text-on-error-container'}`}>{money(Number(c.balance_due || 0))} due</span>
                      )}
                    </button>
                  ))
                )}
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setCustomerPickerOpen(true)}
              className="w-full inline-flex items-center justify-between gap-gutter-sm px-gutter-md py-gutter-md rounded-md border border-outline-variant bg-surface text-on-surface hover:border-primary transition-colors duration-state-change"
            >
              <span className="flex items-center gap-gutter-xs min-w-0">
                <Search className="w-4 h-4 text-on-surface-variant shrink-0" aria-hidden="true" />
                <span className="font-body text-body-md truncate">{selectedCustomer ? selectedCustomer.name : t('saleCart.searchCustomerButton')}</span>
              </span>
              <ChevronDown className="w-4 h-4 text-on-surface-variant shrink-0" aria-hidden="true" />
            </button>
          )}
        </div>

        {/* Collapsible discount */}
        <div className="flex flex-col gap-gutter-sm">
          <button
            type="button"
            onClick={() => setDiscountOpen(o => !o)}
            className="flex items-center justify-between gap-gutter-sm text-left"
            aria-expanded={discountOpen}
          >
            <span className="font-body text-body-md text-on-surface-variant">
              {t('common.discount')}{disc > 0 ? ` (৳${disc})` : ''}
            </span>
            <ChevronDown className={`w-4 h-4 text-on-surface-variant transition-transform duration-state-change ${discountOpen ? 'rotate-180' : ''}`} aria-hidden="true" />
          </button>
          {discountOpen && (
            <input
              id="discount-input"
              type="number"
              min="0"
              value={discount}
              onChange={e => setDiscount(e.target.value)}
              placeholder="0"
              className="w-28 self-end text-right rounded-md border border-outline-variant bg-surface px-gutter-sm py-gutter-xs font-mono text-mono-md text-on-surface tabular-nums focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
            />
          )}
        </div>

        {/* Amount received */}
        <div className="flex flex-col gap-gutter-sm">
          <div className="flex items-center justify-between gap-gutter-sm">
            <label htmlFor="received-input" className="font-headline text-title-md text-on-surface">{t('saleCart.amountReceived')}</label>
            <input
              id="received-input"
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              min="0"
              value={received}
              onChange={e => setReceived(e.target.value.replace(/[^0-9]/g, ''))}
              placeholder="0"
              className="w-36 h-14 text-center rounded-lg border-2 border-outline-variant bg-surface px-gutter-md font-mono text-title-lg font-bold text-on-surface tabular-nums focus:border-primary focus:ring-4 focus:ring-primary/15 focus:outline-none"
            />
          </div>
          <div className="grid grid-cols-4 gap-gutter-xs">
            {[
              { label: t('saleCart.full'), value: String(total) },
              { label: '৳100', value: '100' },
              { label: '৳500', value: '500' },
              { label: '৳1000', value: '1000' },
            ].map(option => (
              <button
                key={option.label}
                type="button"
                onClick={() => setReceived(option.value)}
                className="h-11 rounded-lg border-2 border-outline-variant bg-surface text-on-surface hover:border-primary hover:bg-primary-container hover:text-on-primary-container font-label text-label-md font-bold transition-colors duration-state-change active:scale-[0.98]"
              >
                {option.label}
              </button>
            ))}
          </div>

          <div className="flex flex-col gap-gutter-xs pt-gutter-xs">
            <span className="font-body text-body-sm text-on-surface-variant">{t('common.paymentMethod')}</span>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-gutter-xs" role="radiogroup" aria-label={t('common.paymentMethod')}>
              {[
                { value: 'cash', label: t('common.cash') },
                { value: 'bkash', label: t('common.bkash') },
                { value: 'nagad', label: t('common.nagad') },
                { value: 'rocket', label: t('common.rocket') },
              ].map(method => (
                <button
                  key={method.value}
                  type="button"
                  role="radio"
                  aria-checked={paymentMethod === method.value}
                  onClick={() => setPaymentMethod(method.value)}
                  className={`h-11 rounded-lg border-2 font-label text-label-md font-bold transition-colors duration-state-change active:scale-[0.98] ${
                    paymentMethod === method.value
                      ? 'border-primary bg-primary text-on-primary'
                      : 'border-outline-variant bg-surface text-on-surface hover:border-primary hover:bg-primary-container hover:text-on-primary-container'
                  }`}
                >
                  {method.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between gap-gutter-sm pt-gutter-sm border-t border-outline-variant">
          <span className="font-headline text-title-md text-on-surface">{t('saleCart.total')}</span>
          <span className="font-headline text-headline-md text-primary tabular-nums">{money(total)}</span>
        </div>

        {due > 0 && (
          <div className="flex items-center justify-between gap-gutter-sm">
            <span className="font-body text-body-md text-error">{t('saleCart.amountDue')}</span>
            <span className="font-mono text-mono-md text-error tabular-nums">{money(due)}</span>
          </div>
        )}

        {change > 0 && (
          <div className="flex items-center justify-between gap-gutter-sm">
            <span className="font-body text-body-md text-on-accent-container">{t('saleCart.change')}</span>
            <span className="font-mono text-mono-md text-on-accent-container tabular-nums">{money(change)}</span>
          </div>
        )}

        <button
          type="button"
          onClick={() => complete()}
          disabled={lines.length === 0 || received.trim() === '' || busy}
          className="w-full h-14 inline-flex items-center justify-center gap-gutter-sm rounded-lg bg-primary text-on-primary hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/20 transition-colors duration-state-change disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <Check className="w-5 h-5" aria-hidden="true" />
          <span className="font-label text-title-md font-bold">
            {busy ? t('saleCart.saving') : t('saleCart.complete')}
          </span>
        </button>
      </section>

      {/* Due assignment modal (walk-in with outstanding due) */}
      {showDueModal && (
        <div className="fixed inset-0 z-50 bg-on-surface/40 flex items-center justify-center p-gutter-lg">
          <div role="dialog" aria-modal="true" aria-labelledby="due-title" className="w-full max-w-md bg-surface border border-outline-variant rounded-xl p-gutter-lg flex flex-col gap-gutter-md max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between gap-gutter-sm pb-gutter-sm border-b border-outline-variant">
              <h3 id="due-title" className="font-headline text-title-md text-on-surface">{t('saleCart.assignDue')}</h3>
              <button type="button" onClick={() => setShowDueModal(false)} aria-label={t('common.close')} className="text-on-surface-variant hover:text-on-surface p-gutter-xs">
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <p className="font-body text-body-md text-on-surface-variant">
              {t('saleCart.walkinDuePrefix')} <span className="text-error font-semibold">{money(due)}</span> {t('saleCart.walkinDueSuffix')}
            </p>

            <div className="flex flex-col gap-gutter-sm">
              {customers.map(c => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setDueCustomerId(c.id)}
                  className={`w-full text-left px-gutter-md py-gutter-sm rounded-lg border font-body text-body-md ${
                    dueCustomerId === c.id
                      ? 'border-primary bg-primary-container text-on-primary-container'
                      : 'border-outline-variant hover:border-outline text-on-surface'
                  }`}
                >
                  <span className="block truncate">{c.name}</span>
                  <span className="block font-body text-body-sm text-on-surface-variant tabular-nums">{t('saleCart.dueLabel')} {money(Number(c.balance_due || 0))}</span>
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={startAddCustomer}
              className="inline-flex items-center justify-center gap-gutter-xs py-gutter-sm rounded-md border border-outline-variant bg-surface-container-low text-on-surface font-label text-label-md hover:border-primary hover:text-primary transition-colors duration-state-change"
            >
              <UserPlus className="w-4 h-4" aria-hidden="true" />
              <span>{t('saleCart.addNewCustomer')}</span>
            </button>

            <div className="grid grid-cols-2 gap-gutter-sm pt-gutter-xs">
              <button type="button" onClick={() => setShowDueModal(false)} className="py-gutter-md rounded-md border border-outline-variant bg-surface text-on-surface font-label text-label-lg">{t('common.cancel')}</button>
              <button
                type="button"
                onClick={() => { setShowDueModal(false); complete(dueCustomerId); }}
                disabled={!dueCustomerId || busy}
                className="py-gutter-md rounded-md bg-primary text-on-primary hover:bg-primary-hover font-label text-label-lg disabled:opacity-50"
              >
                {t('saleCart.assignComplete')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Remark input modal (mobile long-press / desktop button) */}
      {remarkInputOpen && (
        <div className="fixed inset-0 z-50 bg-on-surface/40 flex items-center justify-center p-gutter-lg">
          <div role="dialog" aria-modal="true" aria-labelledby="remark-title" className="w-full max-w-md bg-surface border border-outline-variant rounded-xl p-gutter-lg flex flex-col gap-gutter-md max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between gap-gutter-sm pb-gutter-sm border-b border-outline-variant">
              <h3 id="remark-title" className="font-headline text-title-md text-on-surface">{t('saleCart.specialRequest')}</h3>
              <button type="button" onClick={cancelRemark} aria-label={t('common.close')} className="text-on-surface-variant hover:text-on-surface p-gutter-xs">
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <p className="font-body text-body-md text-on-surface-variant">
              {t('saleCart.addNotePrefix')}
            </p>

            <textarea
              id="remark-input"
              value={remarkText}
              onChange={e => setRemarkText(e.target.value)}
              placeholder={t('saleCart.remarkPlaceholder')}
              rows={3}
              className="w-full rounded-md border border-outline-variant bg-surface px-gutter-md py-gutter-md text-body-md text-on-surface focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-colors duration-state-change"
            />

            <div className="grid grid-cols-2 gap-gutter-sm pt-gutter-xs">
              <button type="button" onClick={cancelRemark} className="py-gutter-md rounded-md border border-outline-variant bg-surface text-on-surface font-label text-label-lg">{t('common.cancel')}</button>
              <button
                type="button"
                onClick={saveRemark}
                disabled={!remarkText.trim()}
                className="py-gutter-md rounded-md bg-primary text-on-primary hover:bg-primary-hover font-label text-label-lg disabled:opacity-50"
              >
                {t('common.save')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}