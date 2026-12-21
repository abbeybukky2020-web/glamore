import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  Facebook,
  Globe,
  Instagram,
  Mail,
  MapPin,
  Megaphone,
  Phone,
  RotateCcw,
  Save,
  Store,
  Ticket,
  Truck,
} from 'lucide-react';
import Button from '../../components/ui/Button';
import { Input, Textarea } from '../../components/ui/FormControls';
import { Skeleton } from '../../components/ui/Loading';
import { PageIntro } from '../../components/admin/AdminUI';
import { adminApi, settingsApi } from '../../api/endpoints';
import { useToast } from '../../context/ToastContext';
import { formatNaira, getErrorMessage, getFieldErrors } from '../../lib/utils';

const numberField = (label, { min, max }) =>
  z
    .string()
    .trim()
    .min(1, `Enter ${label}`)
    .refine((value) => !Number.isNaN(Number(value)) && Number.isFinite(Number(value)), 'Enter a valid number')
    .refine((value) => Number(value) >= min, `${label.charAt(0).toUpperCase()}${label.slice(1)} cannot be negative`)
    .refine((value) => Number(value) <= max, `${label.charAt(0).toUpperCase()}${label.slice(1)} is too high`);

const settingsSchema = z.object({
  storeName: z
    .string()
    .trim()
    .min(2, 'Store name must be at least 2 characters')
    .max(60, 'Store name must be 60 characters or fewer'),
  tagline: z.string().trim().max(160, 'Tagline must be 160 characters or fewer'),
  announcement: z.string().trim().max(160, 'Announcement must be 160 characters or fewer'),
  email: z
    .string()
    .trim()
    .min(1, 'Enter your store email address')
    .email('Enter a valid email address')
    .max(120, 'Email must be 120 characters or fewer'),
  phone: z.string().trim().max(40, 'Phone number is too long'),
  address: z.string().trim().max(200, 'Address must be 200 characters or fewer'),
  instagram: z.string().trim().max(200, 'Link is too long'),
  tiktok: z.string().trim().max(200, 'Link is too long'),
  twitter: z.string().trim().max(200, 'Link is too long'),
  facebook: z.string().trim().max(200, 'Link is too long'),
  shippingFee: numberField('shipping fee', { min: 0, max: 10_000_000 }),
  freeShippingThreshold: numberField('free shipping threshold', { min: 0, max: 100_000_000 }),
});

function toFormValues(settings) {
  return {
    storeName: settings.storeName || '',
    tagline: settings.tagline || '',
    announcement: settings.announcement || '',
    email: settings.email || '',
    phone: settings.phone || '',
    address: settings.address || '',
    instagram: settings.instagram || '',
    tiktok: settings.tiktok || '',
    twitter: settings.twitter || '',
    facebook: settings.facebook || '',
    shippingFee: settings.shippingFee != null ? String(settings.shippingFee) : '0',
    freeShippingThreshold: settings.freeShippingThreshold != null ? String(settings.freeShippingThreshold) : '0',
  };
}

function FormSkeleton() {
  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
      <div className="space-y-6">
        <Skeleton className="h-72 w-full rounded-2xl" />
        <Skeleton className="h-64 w-full rounded-2xl" />
        <Skeleton className="h-56 w-full rounded-2xl" />
      </div>
      <Skeleton className="h-72 w-full rounded-2xl" />
    </div>
  );
}

function SectionCard({ icon: Icon, title, description, children, className }) {
  return (
    <section className={`card-lux p-5 sm:p-6 ${className || ''}`}>
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gold-50 text-gold-700">
          <Icon className="h-[18px] w-[18px]" />
        </span>
        <div>
          <h3 className="font-display text-xl font-semibold text-ink">{title}</h3>
          {description && <p className="mt-1 text-sm leading-relaxed text-muted">{description}</p>}
        </div>
      </div>
      <div className="mt-5">{children}</div>
    </section>
  );
}

export default function AdminSettings() {
  const toast = useToast();
  const queryClient = useQueryClient();
  const [serverError, setServerError] = useState('');

  const { data: settings, isLoading, isError, refetch } = useQuery({
    queryKey: ['settings'],
    queryFn: settingsApi.get,
    staleTime: 5 * 60 * 1000,
  });

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setError,
    formState: { errors, isDirty, isSubmitting },
  } = useForm({
    resolver: zodResolver(settingsSchema),
    defaultValues: toFormValues({}),
  });

  // Populate the form once real settings arrive (without overwriting user edits).
  useEffect(() => {
    if (settings && !isDirty) reset(toFormValues(settings));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settings]);

  const shippingFee = watch('shippingFee');
  const threshold = watch('freeShippingThreshold');
  const feeNumber = Number(shippingFee);
  const thresholdNumber = Number(threshold);
  const previewValid =
    shippingFee !== '' &&
    threshold !== '' &&
    Number.isFinite(feeNumber) &&
    Number.isFinite(thresholdNumber) &&
    feeNumber >= 0 &&
    thresholdNumber >= 0;

  const mutation = useMutation({
    mutationFn: (payload) => adminApi.updateSettings(payload),
    onSuccess: (saved) => {
      setServerError('');
      queryClient.setQueryData(['settings'], saved);
      reset(toFormValues(saved));
      toast.success('Store settings saved. Your storefront has been updated.');
    },
    onError: (error) => {
      const fieldErrors = getFieldErrors(error);
      Object.entries(fieldErrors).forEach(([field, message]) => {
        if (field in settingsSchema.shape) setError(field, { type: 'server', message });
      });
      const message = getErrorMessage(error, 'Unable to save settings. Please try again.');
      setServerError(message);
      toast.error(message);
    },
  });

  const onSubmit = (values) => {
    setServerError('');
    mutation.mutate({
      storeName: values.storeName.trim(),
      tagline: values.tagline.trim(),
      announcement: values.announcement.trim(),
      email: values.email.trim().toLowerCase(),
      phone: values.phone.trim(),
      address: values.address.trim(),
      instagram: values.instagram.trim(),
      tiktok: values.tiktok.trim(),
      twitter: values.twitter.trim(),
      facebook: values.facebook.trim(),
      shippingFee: Number(values.shippingFee),
      freeShippingThreshold: Number(values.freeShippingThreshold),
    });
  };

  const handleReset = () => {
    if (settings) reset(toFormValues(settings));
    setServerError('');
  };

  if (isLoading) return <FormSkeleton />;

  if (isError || !settings) {
    return (
      <div className="rounded-2xl border border-line bg-white p-10 text-center">
        <h2 className="font-display text-2xl font-medium text-ink">We couldn&rsquo;t load your store settings</h2>
        <p className="mt-2 text-sm text-muted">Check your connection and try again.</p>
        <Button variant="primary" className="mt-5" onClick={() => refetch()}>
          Try again
        </Button>
      </div>
    );
  }

  const busy = mutation.isPending || isSubmitting;

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate>
      <PageIntro
        title="Store settings"
        description="These details power your storefront — the announcement bar, contact information, footer links and shipping rates."
        actions={
          <Button to="/" variant="light" size="sm">
            <Globe className="h-3.5 w-3.5" /> View storefront
          </Button>
        }
      />

      {serverError && (
        <div
          role="alert"
          className="mb-6 flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
          <p className="flex-1">{serverError}</p>
        </div>
      )}

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="min-w-0 space-y-6">
          {/* Brand & storefront */}
          <SectionCard
            icon={Store}
            title="Brand & storefront"
            description="The name, tagline and announcement shoppers see across your store."
          >
            <div className="grid gap-5 sm:grid-cols-2">
              <Input
                label="Store name"
                required
                placeholder="GLAMORE"
                error={errors.storeName?.message}
                hint="Shown in the navbar, footer and emails."
                maxLength={60}
                {...register('storeName')}
              />
              <Input
                label="Tagline"
                placeholder="Your Style. Your Beauty. Your Confidence."
                error={errors.tagline?.message}
                hint="Appears in the footer and page titles."
                maxLength={160}
                {...register('tagline')}
              />
              <Textarea
                label="Announcement bar"
                placeholder="e.g. Complimentary shipping on orders over ₦100,000"
                rows={2}
                error={errors.announcement?.message}
                hint="Displayed at the very top of every storefront page. Leave blank to hide the bar."
                containerClassName="sm:col-span-2"
                maxLength={160}
                {...register('announcement')}
              />
            </div>
          </SectionCard>

          {/* Contact */}
          <SectionCard
            icon={MapPin}
            title="Contact information"
            description="Shown on the contact page and in the footer so customers can reach you."
          >
            <div className="grid gap-5 sm:grid-cols-2">
              <Input
                label="Store email"
                required
                type="email"
                placeholder="hello@glamore.com"
                icon={Mail}
                error={errors.email?.message}
                hint="Enquiries and order notifications are sent here."
                maxLength={120}
                {...register('email')}
              />
              <Input
                label="Phone number"
                placeholder="+234 800 000 0000"
                icon={Phone}
                error={errors.phone?.message}
                maxLength={40}
                {...register('phone')}
              />
              <Input
                label="Business address"
                placeholder="Lagos, Nigeria"
                icon={MapPin}
                error={errors.address?.message}
                containerClassName="sm:col-span-2"
                maxLength={200}
                {...register('address')}
              />
            </div>
          </SectionCard>

          {/* Socials */}
          <SectionCard
            icon={Instagram}
            title="Social media"
            description="Full links to your social profiles. Leave a field blank to hide that icon from the footer."
          >
            <div className="grid gap-5 sm:grid-cols-2">
              <Input
                label="Instagram"
                type="url"
                placeholder="https://instagram.com/yourstore"
                icon={Instagram}
                error={errors.instagram?.message}
                maxLength={200}
                {...register('instagram')}
              />
              <Input
                label="TikTok"
                type="url"
                placeholder="https://tiktok.com/@yourstore"
                icon={Megaphone}
                error={errors.tiktok?.message}
                maxLength={200}
                {...register('tiktok')}
              />
              <Input
                label="X (Twitter)"
                type="url"
                placeholder="https://x.com/yourstore"
                icon={Globe}
                error={errors.twitter?.message}
                maxLength={200}
                {...register('twitter')}
              />
              <Input
                label="Facebook"
                type="url"
                placeholder="https://facebook.com/yourstore"
                icon={Facebook}
                error={errors.facebook?.message}
                maxLength={200}
                {...register('facebook')}
              />
            </div>
          </SectionCard>
        </div>

        {/* Sidebar */}
        <aside className="h-fit space-y-6 xl:sticky xl:top-24">
          <SectionCard
            icon={Truck}
            title="Shipping rates"
            description="Applied at checkout based on the order subtotal."
          >
            <div className="space-y-5">
              <Input
                label="Flat shipping fee (₦)"
                required
                type="number"
                inputMode="decimal"
                min="0"
                step="0.01"
                placeholder="e.g. 2500"
                error={errors.shippingFee?.message}
                hint="Charged on orders that don't qualify for free shipping."
                {...register('shippingFee')}
              />
              <Input
                label="Free shipping threshold (₦)"
                required
                type="number"
                inputMode="decimal"
                min="0"
                step="0.01"
                placeholder="e.g. 100000"
                error={errors.freeShippingThreshold?.message}
                hint="Orders at or above this subtotal ship free. Set to 0 to make every order ship free."
                {...register('freeShippingThreshold')}
              />

              <div className="rounded-2xl bg-ink p-4 text-white">
                <p className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.18em] text-gold">
                  <Ticket className="h-3.5 w-3.5" /> Checkout preview
                </p>
                {previewValid ? (
                  <div className="mt-3 space-y-1.5 text-sm">
                    <p className="text-white/70">
                      Shipping fee:{' '}
                      <span className="font-bold text-white">
                        {feeNumber === 0 ? 'Free' : formatNaira(feeNumber)}
                      </span>
                    </p>
                    <p className="text-white/70">
                      Free shipping:{' '}
                      <span className="font-bold text-white">
                        {thresholdNumber === 0 ? 'On every order' : `on orders from ${formatNaira(thresholdNumber)}`}
                      </span>
                    </p>
                  </div>
                ) : (
                  <p className="mt-3 text-xs text-white/60">Enter valid amounts above to preview your shipping rules.</p>
                )}
              </div>
            </div>
          </SectionCard>

          <div className="flex flex-col gap-3">
            <Button type="submit" variant="primary" size="lg" fullWidth loading={busy} disabled={!isDirty || busy}>
              <Save className="h-4 w-4" />
              {busy ? 'Saving…' : isDirty ? 'Save settings' : 'All changes saved'}
            </Button>
            <Button type="button" variant="outline" size="lg" fullWidth onClick={handleReset} disabled={!isDirty || busy}>
              <RotateCcw className="h-4 w-4" /> Discard changes
            </Button>
          </div>

          <p className="px-2 text-center text-[11px] leading-relaxed text-muted">
            {isDirty
              ? 'You have unsaved changes. Save to update your live storefront immediately.'
              : 'Storefront content updates as soon as you save.'}
          </p>
        </aside>
      </div>
    </form>
  );
}
