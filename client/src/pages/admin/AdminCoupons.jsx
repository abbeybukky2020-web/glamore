import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertCircle, Pencil, Plus, TicketPercent, Trash2 } from 'lucide-react';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import Modal from '../../components/ui/Modal';
import EmptyState from '../../components/ui/EmptyState';
import { Input, Textarea, Select, Checkbox } from '../../components/ui/FormControls';
import { Skeleton } from '../../components/ui/Loading';
import { ConfirmDialog, PageIntro, TableWrap, Td, Th } from '../../components/admin/AdminUI';
import { adminApi } from '../../api/endpoints';
import { useToast } from '../../context/ToastContext';
import { formatDate, formatNaira, getErrorMessage, getFieldErrors } from '../../lib/utils';

const couponSchema = z
  .object({
    code: z
      .string()
      .trim()
      .min(3, 'Code must be at least 3 characters')
      .max(30, 'Code must be 30 characters or fewer')
      .regex(/^[A-Za-z0-9_-]+$/, 'Use only letters, numbers, hyphens and underscores'),
    description: z.string().trim().max(160, 'Description is too long'),
    type: z.enum(['percent', 'fixed']),
    value: z
      .string()
      .trim()
      .min(1, 'Enter a discount value')
      .refine((value) => !Number.isNaN(Number(value)) && Number(value) > 0, 'Discount value must be greater than zero')
      .refine((value) => !Number.isNaN(Number(value)) && Number.isFinite(Number(value)), 'Enter a valid number'),
    minSubtotal: z
      .string()
      .trim()
      .refine((value) => value === '' || (!Number.isNaN(Number(value)) && Number(value) >= 0), 'Minimum spend cannot be negative'),
    maxUses: z
      .string()
      .trim()
      .refine(
        (value) => value === '' || (Number.isInteger(Number(value)) && Number(value) >= 1),
        'Enter a whole number of 1 or more, or leave blank'
      ),
    expiresAt: z.string(),
    isActive: z.boolean(),
  })
  .superRefine((data, ctx) => {
    if (data.type === 'percent' && Number(data.value) > 90) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['value'], message: 'A percentage discount cannot exceed 90%' });
    }
  });

function couponState(coupon) {
  if (!coupon.isActive) return { label: 'Inactive', tone: 'neutral' };
  if (coupon.expiresAt && new Date(coupon.expiresAt).getTime() < Date.now()) return { label: 'Expired', tone: 'red' };
  if (coupon.maxUses && coupon.usedCount >= coupon.maxUses) return { label: 'Used up', tone: 'amber' };
  return { label: 'Active', tone: 'green' };
}

function discountLabel(coupon) {
  if (coupon.type === 'percent') return `${coupon.value}% off`;
  return `${formatNaira(coupon.value)} off`;
}

function CouponFormModal({ coupon, onClose }) {
  const editing = Boolean(coupon?.id);
  const toast = useToast();
  const queryClient = useQueryClient();
  const [serverError, setServerError] = useState('');

  const {
    register,
    handleSubmit,
    watch,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(couponSchema),
    defaultValues: {
      code: coupon?.code || '',
      description: coupon?.description || '',
      type: coupon?.type || 'percent',
      value: coupon?.value != null ? String(coupon.value) : '',
      minSubtotal: String(coupon?.minSubtotal ?? 0),
      maxUses: coupon?.maxUses != null ? String(coupon.maxUses) : '',
      expiresAt: coupon?.expiresAt ? new Date(coupon.expiresAt).toISOString().slice(0, 10) : '',
      isActive: coupon ? Boolean(coupon.isActive) : true,
    },
  });

  const type = watch('type');

  const onSubmit = async (values) => {
    setServerError('');
    const payload = {
      code: values.code.toUpperCase(),
      description: values.description,
      type: values.type,
      value: Number(values.value),
      minSubtotal: values.minSubtotal === '' ? 0 : Number(values.minSubtotal),
      maxUses: values.maxUses === '' ? null : Number(values.maxUses),
      expiresAt: values.expiresAt ? new Date(`${values.expiresAt}T23:59:59`).toISOString() : null,
      isActive: values.isActive,
    };
    try {
      const saved = editing ? await adminApi.updateCoupon(coupon.id, payload) : await adminApi.createCoupon(payload);
      toast.success(editing ? `Coupon ${saved.code} updated.` : `Coupon ${saved.code} created.`);
      queryClient.invalidateQueries({ queryKey: ['admin', 'coupons'] });
      onClose();
    } catch (error) {
      const fieldErrors = getFieldErrors(error);
      Object.entries(fieldErrors).forEach(([field, message]) => {
        if (field in payload) setError(field, { type: 'server', message });
      });
      setServerError(getErrorMessage(error, 'Unable to save this coupon. Please try again.'));
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={editing ? `Edit coupon ${coupon.code}` : 'Create a coupon'}
      description={editing ? 'Update the rules for this discount code.' : 'Give customers a percentage or fixed-amount discount at checkout.'}
      size="lg"
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" form="coupon-form" variant="primary" loading={isSubmitting}>
            {editing ? 'Save changes' : 'Create coupon'}
          </Button>
        </>
      }
    >
      <form id="coupon-form" onSubmit={handleSubmit(onSubmit)} noValidate className="grid gap-5 sm:grid-cols-2">
        {serverError && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-700 sm:col-span-2"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <p>{serverError}</p>
          </div>
        )}

        <Input
          label="Coupon code"
          required
          placeholder="e.g. GLAM10"
          autoCapitalize="characters"
          className="uppercase"
          error={errors.code?.message}
          {...register('code')}
        />
        <Select label="Discount type" required error={errors.type?.message} {...register('type')}>
          <option value="percent">Percentage off</option>
          <option value="fixed">Fixed amount off (₦)</option>
        </Select>

        <Input
          label={type === 'percent' ? 'Percentage off (%)' : 'Amount off (₦)'}
          required
          type="number"
          inputMode="decimal"
          min="0"
          step={type === 'percent' ? '1' : '0.01'}
          max={type === 'percent' ? '90' : undefined}
          placeholder={type === 'percent' ? 'e.g. 10' : 'e.g. 2000'}
          error={errors.value?.message}
          hint={type === 'percent' ? 'Between 1% and 90%.' : 'A fixed naira amount, e.g. 2000.'}
          {...register('value')}
        />
        <Input
          label="Minimum spend (₦)"
          type="number"
          inputMode="decimal"
          min="0"
          step="0.01"
          placeholder="0"
          error={errors.minSubtotal?.message}
          hint="The order subtotal needed before this coupon applies. Use 0 for none."
          {...register('minSubtotal')}
        />

        <Input
          label="Usage limit"
          type="number"
          inputMode="numeric"
          min="1"
          step="1"
          placeholder="Unlimited"
          error={errors.maxUses?.message}
          hint="Total number of times this coupon can be redeemed. Leave blank for unlimited."
          {...register('maxUses')}
        />
        <Input
          label="Expiry date"
          type="date"
          error={errors.expiresAt?.message}
          hint="The coupon stops working after this day. Leave blank to never expire."
          {...register('expiresAt')}
        />

        <Textarea
          label="Description (optional)"
          placeholder="e.g. 10% off orders over ₦50,000"
          rows={2}
          maxLength={160}
          error={errors.description?.message}
          containerClassName="sm:col-span-2"
          {...register('description')}
        />

        <div className="sm:col-span-2">
          <Checkbox label="Coupon is active and can be redeemed" {...register('isActive')} />
        </div>
      </form>
    </Modal>
  );
}

export default function AdminCoupons() {
  const toast = useToast();
  const queryClient = useQueryClient();
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);

  const { data: coupons = [], isLoading, isError, refetch } = useQuery({
    queryKey: ['admin', 'coupons'],
    queryFn: adminApi.coupons,
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => adminApi.deleteCoupon(id),
    onSuccess: (response) => {
      toast.success(response.message || 'Coupon deleted.');
      setDeleting(null);
      queryClient.invalidateQueries({ queryKey: ['admin', 'coupons'] });
    },
    onError: (error) => {
      toast.error(getErrorMessage(error));
      setDeleting(null);
    },
  });

  const openCreate = () => {
    setEditing(null);
    setFormOpen(true);
  };

  const openEdit = (coupon) => {
    setEditing(coupon);
    setFormOpen(true);
  };

  return (
    <div>
      <PageIntro
        title="Coupons"
        description="Create discount codes for promotions, loyal customers and seasonal offers."
        actions={
          <Button variant="primary" size="sm" onClick={openCreate}>
            <Plus className="h-4 w-4" /> New coupon
          </Button>
        }
      />

      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((item) => (
            <Skeleton key={item} className="h-[72px] w-full rounded-2xl" />
          ))}
        </div>
      ) : isError ? (
        <div className="rounded-2xl border border-line bg-white p-10 text-center">
          <p className="text-sm font-medium text-ink">We couldn&rsquo;t load your coupons right now.</p>
          <Button variant="outline" size="sm" className="mt-4" onClick={() => refetch()}>
            Try again
          </Button>
        </div>
      ) : coupons.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line bg-white">
          <EmptyState
            icon={TicketPercent}
            title="No coupons yet"
            description="Create your first discount code to start rewarding customers and boosting sales."
            action={
              <Button variant="primary" onClick={openCreate}>
                <Plus className="h-4 w-4" /> Create your first coupon
              </Button>
            }
          />
        </div>
      ) : (
        <TableWrap>
          <thead>
            <tr>
              <Th>Code</Th>
              <Th>Discount</Th>
              <Th className="text-right">Min. spend</Th>
              <Th className="text-center">Usage</Th>
              <Th>Expires</Th>
              <Th className="text-center">Status</Th>
              <Th className="text-right">Actions</Th>
            </tr>
          </thead>
          <tbody>
            {coupons.map((coupon) => {
              const state = couponState(coupon);
              return (
                <tr key={coupon.id} className="transition hover:bg-cream/40">
                  <Td>
                    <span className="inline-flex rounded-lg bg-ink px-2.5 py-1 font-mono text-xs font-bold tracking-wider text-gold">
                      {coupon.code}
                    </span>
                    {coupon.description && <p className="mt-1.5 max-w-[240px] text-xs text-muted">{coupon.description}</p>}
                  </Td>
                  <Td className="whitespace-nowrap font-bold text-ink">{discountLabel(coupon)}</Td>
                  <Td className="whitespace-nowrap text-right">
                    {coupon.minSubtotal > 0 ? formatNaira(coupon.minSubtotal) : <span className="text-muted">None</span>}
                  </Td>
                  <Td className="whitespace-nowrap text-center">
                    <span className="font-bold text-ink">{coupon.usedCount || 0}</span>
                    <span className="text-xs text-muted"> / {coupon.maxUses ?? '∞'}</span>
                  </Td>
                  <Td className="whitespace-nowrap text-xs">
                    {coupon.expiresAt ? formatDate(coupon.expiresAt) : <span className="text-muted">Never</span>}
                  </Td>
                  <Td className="text-center">
                    <Badge tone={state.tone}>{state.label}</Badge>
                  </Td>
                  <Td>
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEdit(coupon)}
                        title="Edit coupon"
                        aria-label={`Edit coupon ${coupon.code}`}
                        className="flex h-9 w-9 items-center justify-center rounded-full text-ink-500 transition hover:bg-cream hover:text-ink"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleting(coupon)}
                        title="Delete coupon"
                        aria-label={`Delete coupon ${coupon.code}`}
                        className="flex h-9 w-9 items-center justify-center rounded-full text-red-500 transition hover:bg-red-50 hover:text-red-700"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </Td>
                </tr>
              );
            })}
          </tbody>
        </TableWrap>
      )}

      <div className="mt-4 space-y-1 text-xs leading-relaxed text-muted">
        <p>• Coupons are validated securely on the server at checkout — the discount is applied to the order total before payment.</p>
        <p>• Orders already placed keep the discount they received, even if you later edit or delete the coupon.</p>
      </div>

      {formOpen && (
        <CouponFormModal
          coupon={editing}
          onClose={() => {
            setFormOpen(false);
            setEditing(null);
          }}
        />
      )}

      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={() => deleteMutation.mutate(deleting.id)}
        loading={deleteMutation.isPending}
        title="Delete this coupon?"
        description="Customers will no longer be able to redeem this code."
        confirmLabel="Delete coupon"
      >
        {deleting && (
          <p className="text-sm leading-relaxed text-ink-600">
            <span className="font-mono font-bold text-ink">{deleting.code}</span> ({discountLabel(deleting)}) has been redeemed{' '}
            {deleting.usedCount || 0} {deleting.usedCount === 1 ? 'time' : 'times'}. Deleting it will not affect past orders.
          </p>
        )}
      </ConfirmDialog>
    </div>
  );
}
