import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  CreditCard,
  Lock,
  MapPin,
  ShieldCheck,
  ShoppingBag,
  Tag,
  TicketPercent,
  Truck,
} from 'lucide-react';
import Button from '../components/ui/Button';
import { Input, Textarea, Select, Checkbox } from '../components/ui/FormControls';
import EmptyState from '../components/ui/EmptyState';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { useSettings } from '../hooks/useSettings';
import { useToast } from '../context/ToastContext';
import { orderApi } from '../api/endpoints';
import { NIGERIAN_STATES } from '../lib/constants';
import { cn, formatNaira, getErrorMessage, getFieldErrors } from '../lib/utils';

const shippingSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name is required').max(100, 'Full name is too long'),
  phone: z
    .string()
    .trim()
    .min(7, 'Please enter a valid phone number')
    .max(20, 'Phone number is too long')
    .regex(/^[0-9+\-\s()]+$/, 'Please enter a valid phone number'),
  email: z.string().trim().email('Please enter a valid email address'),
  line1: z.string().trim().min(3, 'Street address is required').max(200, 'Address is too long'),
  line2: z.string().trim().max(200, 'Address is too long').optional().default(''),
  city: z.string().trim().min(2, 'City is required').max(80, 'City is too long'),
  state: z.string().trim().min(2, 'State is required').max(80),
  country: z.string().trim().max(60).optional().default('Nigeria'),
});

function AddressSummary({ address }) {
  return (
    <>
      <p className="text-sm font-bold text-ink">{address.fullName}</p>
      <p className="mt-0.5 text-sm text-ink-600">
        {address.line1}
        {address.line2 ? `, ${address.line2}` : ''}
      </p>
      <p className="text-sm text-ink-600">
        {address.city}, {address.state}
      </p>
      <p className="mt-0.5 text-xs text-muted">{address.phone}</p>
    </>
  );
}

export default function Checkout() {
  const navigate = useNavigate();
  const toast = useToast();
  const { user } = useAuth();
  const { settings } = useSettings();
  const { items, subtotal, count, clearCart, hasStockIssues } = useCart();

  const addresses = user?.addresses || [];
  const defaultAddress = useMemo(
    () => addresses.find((address) => address.isDefault) || addresses[0] || null,
    [addresses]
  );

  const [selectedAddressId, setSelectedAddressId] = useState(defaultAddress?.id || 'new');
  const [couponCode, setCouponCode] = useState('');
  const [couponError, setCouponError] = useState('');
  const [note, setNote] = useState('');
  const [serverError, setServerError] = useState('');

  const {
    register,
    handleSubmit,
    setError,
    setValue,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(shippingSchema),
    defaultValues: {
      fullName: defaultAddress?.fullName || user?.name || '',
      phone: defaultAddress?.phone || user?.phone || '',
      email: user?.email || '',
      line1: defaultAddress?.line1 || '',
      line2: defaultAddress?.line2 || '',
      city: defaultAddress?.city || '',
      state: defaultAddress?.state || '',
      country: defaultAddress?.country || 'Nigeria',
    },
  });

  const usingSaved = selectedAddressId !== 'new';
  const selectedAddress = addresses.find((address) => address.id === selectedAddressId) || null;

  const chooseAddress = (address) => {
    setSelectedAddressId(address?.id || 'new');
    if (address) {
      setValue('fullName', address.fullName);
      setValue('phone', address.phone);
      setValue('line1', address.line1);
      setValue('line2', address.line2 || '');
      setValue('city', address.city);
      setValue('state', address.state);
      setValue('country', address.country || 'Nigeria');
    }
  };

  const threshold = Number(settings.freeShippingThreshold) || 0;
  const shippingFee = threshold > 0 && subtotal >= threshold ? 0 : Number(settings.shippingFee) || 0;
  const amountToFreeShipping = Math.max(0, threshold - subtotal);

  const checkoutMutation = useMutation({
    mutationFn: (payload) => orderApi.checkout(payload),
    onSuccess: (data) => {
      clearCart();
      if (data.authorizationUrl) {
        window.location.assign(data.authorizationUrl);
      } else {
        navigate(`/payment/callback?reference=${data.order.payment.reference}`);
      }
    },
    onError: (error) => {
      const fieldErrors = getFieldErrors(error);
      let matchedField = false;
      Object.entries(fieldErrors).forEach(([field, message]) => {
        if (field.startsWith('shippingAddress.')) {
          setError(field.replace('shippingAddress.', ''), { type: 'server', message });
          matchedField = true;
        } else if (field === 'couponCode') {
          setCouponError(message);
        }
      });
      const message = getErrorMessage(error);
      setServerError(message);
      toast.error(message);
      if (!matchedField && fieldErrors.couponCode) return;
    },
  });

  const onSubmit = (values) => {
    setServerError('');
    if (items.length === 0) {
      toast.error('Your bag is empty.');
      return;
    }
    if (hasStockIssues) {
      toast.error('Some items in your bag are out of stock. Please update your bag before checkout.');
      return;
    }
    if (couponCode.trim() && couponCode.trim().length < 3) {
      setCouponError('Please enter a valid coupon code.');
      return;
    }
    setCouponError('');

    const address = usingSaved && selectedAddress ? selectedAddress : values;

    checkoutMutation.mutate({
      items: items.map((item) => ({
        productId: item.productId,
        variantId: item.variantId,
        quantity: item.quantity,
      })),
      shippingAddress: {
        fullName: address.fullName,
        phone: address.phone,
        email: values.email,
        line1: address.line1,
        line2: address.line2 || '',
        city: address.city,
        state: address.state,
        country: address.country || 'Nigeria',
      },
      couponCode: couponCode.trim(),
      customerNote: note.trim(),
      saveAddress: !usingSaved,
    });
  };

  if (items.length === 0) {
    return (
      <div className="bg-cream/40 py-16">
        <div className="container-lux">
          <div className="card-lux">
            <EmptyState
              icon={ShoppingBag}
              title="Your bag is empty"
              description="Add a few pieces to your bag before heading to checkout."
              action={
                <Button to="/shop" variant="primary" size="lg">
                  Explore the collection
                </Button>
              }
            />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-cream/40 pb-20">
      <section className="border-b border-line/70 bg-cream">
        <div className="container-lux py-9 sm:py-12">
          <Link
            to="/cart"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-muted transition hover:text-ink"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to bag
          </Link>
          <h1 className="mt-3 font-display text-3xl font-medium text-ink sm:text-4xl">Secure Checkout</h1>
          <p className="mt-2 flex items-center gap-1.5 text-sm text-muted">
            <Lock className="h-3.5 w-3.5 text-gold-600" /> Encrypted and protected — payments handled by Paystack.
          </p>
        </div>
      </section>

      <div className="container-lux mt-8">
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_400px]">
          <div className="space-y-6">
            {serverError && (
              <div
                role="alert"
                className="flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
              >
                <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
                <p>{serverError}</p>
              </div>
            )}

            {/* Saved addresses */}
            {addresses.length > 0 && (
              <section className="card-lux p-6">
                <div className="flex items-center gap-2">
                  <MapPin className="h-5 w-5 text-gold-600" />
                  <h2 className="font-display text-xl font-semibold text-ink">Delivery address</h2>
                </div>
                <p className="mt-1 text-sm text-muted">Choose a saved address or enter a new one.</p>

                <div className="mt-5 grid gap-3 sm:grid-cols-2">
                  {addresses.map((address) => {
                    const active = selectedAddressId === address.id;
                    return (
                      <button
                        key={address.id}
                        type="button"
                        onClick={() => chooseAddress(address)}
                        className={cn(
                          'relative rounded-2xl border p-4 text-left transition',
                          active ? 'border-gold bg-gold-50/60 ring-2 ring-gold/25' : 'border-line hover:border-ink-200'
                        )}
                      >
                        <span className="mb-2 flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.16em] text-ink-600 ring-1 ring-line">
                            {address.label || 'Address'}
                            {address.isDefault && <span className="text-gold-700">• Default</span>}
                          </span>
                          {active && (
                            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-gold text-ink">
                              <Check className="h-3 w-3" />
                            </span>
                          )}
                        </span>
                        <AddressSummary address={address} />
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    onClick={() => chooseAddress(null)}
                    className={cn(
                      'flex min-h-[140px] flex-col items-center justify-center gap-2 rounded-2xl border border-dashed p-4 text-center transition',
                      selectedAddressId === 'new'
                        ? 'border-gold bg-gold-50/60 text-gold-700 ring-2 ring-gold/25'
                        : 'border-line text-muted hover:border-ink-200 hover:text-ink'
                    )}
                  >
                    <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-ink ring-1 ring-line">
                      +
                    </span>
                    <span className="text-sm font-bold">Use a new address</span>
                  </button>
                </div>
              </section>
            )}

            {/* Shipping form */}
            <section className="card-lux p-6">
              <div className="flex items-center gap-2">
                <Truck className="h-5 w-5 text-gold-600" />
                <h2 className="font-display text-xl font-semibold text-ink">
                  {usingSaved ? 'Contact details' : 'Shipping details'}
                </h2>
              </div>
              <p className="mt-1 text-sm text-muted">
                {usingSaved
                  ? 'We&rsquo;ll send your order confirmation and updates to this email.'
                  : 'Where should we deliver your order? All fields marked * are required.'}
              </p>

              {usingSaved && selectedAddress ? (
                <div className="mt-5 grid gap-5">
                  <div className="rounded-2xl border border-line/80 bg-cream/50 p-4">
                    <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-gold-700">Delivering to</p>
                    <div className="mt-2">
                      <AddressSummary address={selectedAddress} />
                    </div>
                  </div>
                  <Input
                    label="Email address"
                    type="email"
                    required
                    autoComplete="email"
                    placeholder="you@example.com"
                    error={errors.email?.message}
                    {...register('email')}
                  />
                </div>
              ) : (
                <div className="mt-5 grid gap-5 sm:grid-cols-2">
                  <Input
                    label="Full name"
                    required
                    autoComplete="name"
                    placeholder="e.g. Adaeze Okafor"
                    containerClassName="sm:col-span-2"
                    error={errors.fullName?.message}
                    {...register('fullName')}
                  />
                  <Input
                    label="Phone number"
                    required
                    type="tel"
                    autoComplete="tel"
                    placeholder="e.g. 0803 123 4567"
                    error={errors.phone?.message}
                    {...register('phone')}
                  />
                  <Input
                    label="Email address"
                    required
                    type="email"
                    autoComplete="email"
                    placeholder="you@example.com"
                    error={errors.email?.message}
                    {...register('email')}
                  />
                  <Input
                    label="Street address"
                    required
                    autoComplete="address-line1"
                    placeholder="House number and street name"
                    containerClassName="sm:col-span-2"
                    error={errors.line1?.message}
                    {...register('line1')}
                  />
                  <Input
                    label="Apartment, suite, landmark (optional)"
                    autoComplete="address-line2"
                    placeholder="e.g. Flat 3B, opposite the pharmacy"
                    containerClassName="sm:col-span-2"
                    error={errors.line2?.message}
                    {...register('line2')}
                  />
                  <Input
                    label="City"
                    required
                    autoComplete="address-level2"
                    placeholder="e.g. Ikeja"
                    error={errors.city?.message}
                    {...register('city')}
                  />
                  <Select
                    label="State"
                    required
                    autoComplete="address-level1"
                    placeholder="Select your state"
                    error={errors.state?.message}
                    {...register('state')}
                  >
                    {NIGERIAN_STATES.map((state) => (
                      <option key={state} value={state}>
                        {state}
                      </option>
                    ))}
                  </Select>
                  <Input
                    label="Country"
                    autoComplete="country-name"
                    containerClassName="sm:col-span-2"
                    error={errors.country?.message}
                    {...register('country')}
                  />
                </div>
              )}
            </section>

            {/* Coupon + note */}
            <section className="card-lux p-6">
              <div className="flex items-center gap-2">
                <TicketPercent className="h-5 w-5 text-gold-600" />
                <h2 className="font-display text-xl font-semibold text-ink">Coupon &amp; order note</h2>
              </div>

              <div className="mt-5 grid gap-5 sm:grid-cols-2">
                <div>
                  <Input
                    label="Coupon code"
                    placeholder="e.g. GLAM10"
                    value={couponCode}
                    onChange={(event) => {
                      setCouponCode(event.target.value.toUpperCase());
                      setCouponError('');
                    }}
                    error={couponError}
                    hint="Validated securely when you place your order."
                    icon={Tag}
                    autoCapitalize="characters"
                  />
                  {couponCode && !couponError && (
                    <p className="mt-1.5 text-xs text-muted">
                      &ldquo;{couponCode}&rdquo; will be applied to your order at the payment step.
                    </p>
                  )}
                </div>
                <div>
                  <Textarea
                    label="Order note (optional)"
                    placeholder="Delivery instructions or a gift message…"
                    rows={4}
                    maxLength={500}
                    value={note}
                    onChange={(event) => setNote(event.target.value)}
                  />
                </div>
              </div>

              <p className="mt-4 rounded-xl bg-cream/70 px-4 py-3 text-xs leading-relaxed text-muted">
                If a coupon covers your entire order total, it will be confirmed instantly without a payment step.
              </p>
            </section>
          </div>

          {/* Summary */}
          <aside className="h-fit lg:sticky lg:top-28">
            <div className="card-lux p-6">
              <h2 className="font-display text-xl font-semibold text-ink">Your Order</h2>

              <ul className="mt-5 max-h-[320px] space-y-4 overflow-y-auto pr-1">
                {items.map((item) => (
                  <li key={item.key} className="flex gap-3">
                    <div className="relative h-20 w-16 shrink-0 overflow-hidden rounded-xl bg-cream">
                      {item.image ? <img src={item.image} alt={item.name} className="h-full w-full object-cover" /> : null}
                      <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-ink px-1 text-[10px] font-bold text-white">
                        {item.quantity}
                      </span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="line-clamp-2 text-sm font-bold leading-snug text-ink">{item.name}</p>
                      {item.variantLabel && item.variantLabel !== 'Default' && (
                        <p className="mt-0.5 text-xs text-muted">
                          {item.optionName || 'Option'}: {item.variantLabel}
                        </p>
                      )}
                      <p className="mt-1 text-sm font-semibold text-ink">{formatNaira(item.price * item.quantity)}</p>
                    </div>
                  </li>
                ))}
              </ul>

              <dl className="mt-5 space-y-2.5 border-t border-line/70 pt-5 text-sm">
                <div className="flex justify-between">
                  <dt className="text-muted">Subtotal ({count} {count === 1 ? 'item' : 'items'})</dt>
                  <dd className="font-bold text-ink">{formatNaira(subtotal)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-muted">Shipping</dt>
                  <dd className="font-bold text-ink">{shippingFee === 0 ? 'Free' : formatNaira(shippingFee)}</dd>
                </div>
                {couponCode.trim() && (
                  <div className="flex justify-between">
                    <dt className="text-muted">Coupon</dt>
                    <dd className="text-xs font-semibold text-gold-700">{couponCode.trim()} applied at payment</dd>
                  </div>
                )}
                <div className="flex justify-between">
                  <dt className="text-muted">Discount</dt>
                  <dd className="text-xs font-medium text-muted">Calculated on the next step</dd>
                </div>
              </dl>

              {shippingFee > 0 && amountToFreeShipping > 0 && (
                <p className="mt-4 rounded-xl bg-gold-50 px-4 py-2.5 text-xs font-medium text-gold-800 ring-1 ring-gold-200">
                  Add {formatNaira(amountToFreeShipping)} more to unlock free shipping.
                </p>
              )}

              <div className="mt-5 flex items-baseline justify-between border-t border-line/70 pt-5">
                <span className="text-base font-bold text-ink">Total due</span>
                <div className="text-right">
                  <span className="font-display text-2xl font-semibold text-ink">{formatNaira(subtotal + shippingFee)}</span>
                  <p className="text-[11px] text-muted">{couponCode.trim() ? 'before coupon discount' : 'includes shipping'}</p>
                </div>
              </div>

              <Button type="submit" variant="gold" size="lg" fullWidth className="mt-5" loading={checkoutMutation.isPending}>
                <CreditCard className="h-4 w-4" />
                {checkoutMutation.isPending ? 'Preparing secure payment…' : 'Pay securely with Paystack'}
              </Button>

              <ul className="mt-5 space-y-2.5 text-xs text-muted">
                <li className="flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 shrink-0 text-gold-600" />
                  Card, bank transfer, USSD and more — secured by Paystack.
                </li>
                <li className="flex items-center gap-2">
                  <Lock className="h-4 w-4 shrink-0 text-gold-600" />
                  We never see or store your card details.
                </li>
                <li className="flex items-center gap-2">
                  <Check className="h-4 w-4 shrink-0 text-gold-600" />
                  Unpaid orders are automatically released after 30 minutes.
                </li>
              </ul>
            </div>

            <p className="mt-4 px-2 text-center text-[11px] leading-relaxed text-muted">
              By placing your order you agree to our{' '}
              <Link to="/terms" className="font-semibold text-ink underline-offset-4 hover:underline">
                Terms of Service
              </Link>{' '}
              and{' '}
              <Link to="/privacy" className="font-semibold text-ink underline-offset-4 hover:underline">
                Privacy Policy
              </Link>
              .
            </p>
          </aside>
        </form>
      </div>
    </div>
  );
}
