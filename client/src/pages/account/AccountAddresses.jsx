import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Check, MapPin, Pencil, Plus, Star, Trash2 } from 'lucide-react';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import { Input, Select, Checkbox } from '../../components/ui/FormControls';
import { userApi } from '../../api/endpoints';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { NIGERIAN_STATES } from '../../lib/constants';
import { getErrorMessage, getFieldErrors } from '../../lib/utils';

const schema = z.object({
  label: z.string().trim().max(30, 'Label is too long').optional().default('Home'),
  fullName: z.string().trim().min(2, 'Full name is required').max(100, 'Full name is too long'),
  phone: z
    .string()
    .trim()
    .min(7, 'Please enter a valid phone number')
    .max(20, 'Phone number is too long')
    .regex(/^[0-9+\-\s()]+$/, 'Please enter a valid phone number'),
  line1: z.string().trim().min(3, 'Street address is required').max(200, 'Address is too long'),
  line2: z.string().trim().max(200, 'Address is too long').optional().default(''),
  city: z.string().trim().min(2, 'City is required').max(80, 'City is too long'),
  state: z.string().trim().min(2, 'State is required').max(80),
  country: z.string().trim().max(60).optional().default('Nigeria'),
  isDefault: z.boolean().optional().default(false),
});

function AddressForm({ initial, onClose, onSaved }) {
  const toast = useToast();
  const [serverError, setServerError] = useState('');
  const editing = Boolean(initial?.id);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      label: initial?.label || 'Home',
      fullName: initial?.fullName || '',
      phone: initial?.phone || '',
      line1: initial?.line1 || '',
      line2: initial?.line2 || '',
      city: initial?.city || '',
      state: initial?.state || '',
      country: initial?.country || 'Nigeria',
      isDefault: Boolean(initial?.isDefault),
    },
  });

  const onSubmit = async (values) => {
    setServerError('');
    try {
      const updated = editing ? await userApi.updateAddress(initial.id, values) : await userApi.addAddress(values);
      toast.success(editing ? 'Address updated.' : 'Address added.');
      onSaved(updated);
      onClose();
    } catch (error) {
      const fieldErrors = getFieldErrors(error);
      Object.entries(fieldErrors).forEach(([field, message]) => {
        if (field in values) setError(field, { type: 'server', message });
      });
      setServerError(getErrorMessage(error, 'Unable to save this address.'));
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={editing ? 'Edit address' : 'Add a new address'}
      description="We&rsquo;ll use this as a delivery option at checkout."
      size="lg"
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" form="address-form" variant="primary" loading={isSubmitting}>
            {editing ? 'Save changes' : 'Add address'}
          </Button>
        </>
      }
    >
      <form id="address-form" onSubmit={handleSubmit(onSubmit)} noValidate className="grid gap-4 sm:grid-cols-2">
        {serverError && (
          <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700 sm:col-span-2">
            {serverError}
          </div>
        )}
        <Input
          label="Label (e.g. Home, Office)"
          maxLength={30}
          placeholder="Home"
          error={errors.label?.message}
          {...register('label')}
        />
        <Input
          label="Full name"
          required
          autoComplete="name"
          error={errors.fullName?.message}
          {...register('fullName')}
        />
        <Input
          label="Phone number"
          required
          type="tel"
          autoComplete="tel"
          error={errors.phone?.message}
          {...register('phone')}
        />
        <Input
          label="Street address"
          required
          autoComplete="address-line1"
          containerClassName="sm:col-span-2"
          error={errors.line1?.message}
          {...register('line1')}
        />
        <Input
          label="Apartment, suite, landmark (optional)"
          autoComplete="address-line2"
          containerClassName="sm:col-span-2"
          error={errors.line2?.message}
          {...register('line2')}
        />
        <Input label="City" required autoComplete="address-level2" error={errors.city?.message} {...register('city')} />
        <Select label="State" required placeholder="Select your state" error={errors.state?.message} {...register('state')}>
          {NIGERIAN_STATES.map((state) => (
            <option key={state} value={state}>
              {state}
            </option>
          ))}
        </Select>
        <Input label="Country" autoComplete="country-name" error={errors.country?.message} {...register('country')} />
        <div className="sm:col-span-2">
          <Checkbox label="Set as my default delivery address" {...register('isDefault')} />
        </div>
      </form>
    </Modal>
  );
}

export default function AccountAddresses() {
  const { user, applyUser } = useAuth();
  const toast = useToast();
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [busyId, setBusyId] = useState(null);

  const addresses = user?.addresses || [];

  const openAdd = () => {
    setEditing(null);
    setFormOpen(true);
  };

  const openEdit = (address) => {
    setEditing(address);
    setFormOpen(true);
  };

  const handleDelete = async () => {
    if (!deleting) return;
    setBusyId(deleting.id);
    try {
      const updated = await userApi.deleteAddress(deleting.id);
      applyUser(updated);
      toast.success('Address removed.');
      setDeleting(null);
    } catch (error) {
      toast.error(getErrorMessage(error, 'Unable to remove this address.'));
    } finally {
      setBusyId(null);
    }
  };

  const handleMakeDefault = async (address) => {
    if (address.isDefault) return;
    setBusyId(address.id);
    try {
      const updated = await userApi.updateAddress(address.id, { ...address, isDefault: true, id: undefined });
      applyUser(updated);
      toast.success('Default address updated.');
    } catch (error) {
      toast.error(getErrorMessage(error, 'Unable to update the default address.'));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-medium text-ink">Saved Addresses</h2>
          <p className="mt-1 text-sm text-muted">Save delivery addresses for a quicker checkout.</p>
        </div>
        <Button variant="primary" onClick={openAdd} disabled={addresses.length >= 10}>
          <Plus className="h-4 w-4" /> Add address
        </Button>
      </div>

      {addresses.length === 0 ? (
        <div className="card-lux p-10 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-gold-50 text-gold-600">
            <MapPin className="h-7 w-7" />
          </div>
          <h3 className="mt-5 font-display text-2xl font-medium text-ink">No saved addresses yet</h3>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted">
            Add a delivery address now, or simply save one during checkout and it will appear here.
          </p>
          <Button variant="primary" className="mt-6" onClick={openAdd}>
            <Plus className="h-4 w-4" /> Add your first address
          </Button>
        </div>
      ) : (
        <>
          <div className="grid gap-4 md:grid-cols-2">
            {addresses.map((address) => (
              <article
                key={address.id}
                className={`relative flex flex-col rounded-2xl border bg-white p-5 shadow-soft transition ${
                  address.isDefault ? 'border-gold ring-2 ring-gold/20' : 'border-line/80'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-cream px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.16em] text-ink-600">
                    {address.label || 'Address'}
                  </span>
                  {address.isDefault ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-gold px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-ink">
                      <Star className="h-3 w-3" fill="currentColor" /> Default
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleMakeDefault(address)}
                      disabled={busyId === address.id}
                      className="text-xs font-bold text-gold-700 underline-offset-4 hover:underline disabled:opacity-50"
                    >
                      Make default
                    </button>
                  )}
                </div>

                <div className="mt-4 space-y-0.5 text-sm text-ink-600">
                  <p className="font-bold text-ink">{address.fullName}</p>
                  <p>{address.line1}</p>
                  {address.line2 && <p>{address.line2}</p>}
                  <p>
                    {address.city}, {address.state}
                  </p>
                  <p>{address.country || 'Nigeria'}</p>
                  <p className="pt-1 text-xs text-muted">{address.phone}</p>
                </div>

                <div className="mt-5 flex items-center gap-2 border-t border-line/70 pt-4">
                  <Button variant="outline" size="sm" onClick={() => openEdit(address)}>
                    <Pencil className="h-3.5 w-3.5" /> Edit
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-red-600 hover:bg-red-50"
                    onClick={() => setDeleting(address)}
                    disabled={busyId === address.id}
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Delete
                  </Button>
                </div>
              </article>
            ))}
          </div>
          <p className="mt-4 text-xs text-muted">
            {addresses.length >= 10
              ? 'You have reached the maximum of 10 saved addresses. Delete one to add another.'
              : `You can save up to 10 addresses (${addresses.length}/10 used).`}
          </p>
        </>
      )}

      {formOpen && (
        <AddressForm
          initial={editing}
          onClose={() => {
            setFormOpen(false);
            setEditing(null);
          }}
          onSaved={applyUser}
        />
      )}

      <Modal
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        title="Delete this address?"
        description="You can always add it again later."
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => setDeleting(null)} disabled={Boolean(busyId)}>
              Keep address
            </Button>
            <Button variant="danger" onClick={handleDelete} loading={busyId === deleting?.id}>
              Delete address
            </Button>
          </>
        }
      >
        {deleting && (
          <p className="text-sm leading-relaxed text-ink-600">
            <span className="font-bold text-ink">{deleting.label || 'Address'}:</span> {deleting.line1}, {deleting.city},{' '}
            {deleting.state}
          </p>
        )}
      </Modal>
    </div>
  );
}
