import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { AlertCircle, CheckCircle2, Eye, EyeOff, KeyRound, Lock, Mail, Phone, Save, ShieldCheck, User as UserIcon } from 'lucide-react';
import Button from '../../components/ui/Button';
import { Input } from '../../components/ui/FormControls';
import { authApi, userApi } from '../../api/endpoints';
import { setAccessToken } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { formatDate, getErrorMessage, getFieldErrors, initials } from '../../lib/utils';

const profileSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(80, 'Name is too long'),
  phone: z
    .string()
    .trim()
    .max(20, 'Phone number is too long')
    .refine((value) => !value || /^[0-9+\-\s()]{7,}$/.test(value), 'Please enter a valid phone number'),
});

const passwordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Current password is required'),
    newPassword: z.string().min(8, 'Password must be at least 8 characters').max(72, 'Password must be 72 characters or fewer'),
    confirmPassword: z.string().min(1, 'Please confirm your new password'),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  })
  .refine((data) => data.newPassword !== data.currentPassword, {
    message: 'Your new password must be different from your current one',
    path: ['newPassword'],
  });

function ProfileForm({ user, applyUser }) {
  const toast = useToast();
  const [serverError, setServerError] = useState('');
  const [saved, setSaved] = useState(false);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting, isDirty },
  } = useForm({
    resolver: zodResolver(profileSchema),
    defaultValues: { name: user.name || '', phone: user.phone || '' },
  });

  const onSubmit = async (values) => {
    setServerError('');
    setSaved(false);
    try {
      const updated = await userApi.updateProfile(values);
      applyUser(updated);
      setSaved(true);
      toast.success('Profile updated successfully.');
      setTimeout(() => setSaved(false), 3000);
    } catch (error) {
      const fieldErrors = getFieldErrors(error);
      Object.entries(fieldErrors).forEach(([field, message]) => {
        if (field === 'name' || field === 'phone') setError(field, { type: 'server', message });
      });
      setServerError(getErrorMessage(error, 'Unable to update your profile.'));
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="card-lux p-6 sm:p-7">
      <div className="flex items-center gap-3">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-ink font-display text-base font-bold text-gold">
          {initials(user.name)}
        </span>
        <div>
          <h2 className="font-display text-xl font-semibold text-ink">Personal information</h2>
          <p className="text-sm text-muted">
            Member since {formatDate(user.createdAt)} · {user.email}
          </p>
        </div>
      </div>

      {serverError && (
        <div role="alert" className="mt-5 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-700">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <p>{serverError}</p>
        </div>
      )}

      <div className="mt-6 grid gap-5 sm:grid-cols-2">
        <Input
          label="Full name"
          required
          autoComplete="name"
          icon={UserIcon}
          error={errors.name?.message}
          {...register('name')}
        />
        <Input
          label="Phone number"
          type="tel"
          autoComplete="tel"
          placeholder="e.g. 0803 123 4567"
          icon={Phone}
          error={errors.phone?.message}
          {...register('phone')}
        />
        <Input
          label="Email address"
          type="email"
          value={user.email}
          disabled
          readOnly
          icon={Mail}
          containerClassName="sm:col-span-2"
          hint="Your email is used for sign-in and order updates. Contact support if you need to change it."
        />
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <Button type="submit" variant="primary" loading={isSubmitting} disabled={!isDirty && !saved}>
          <Save className="h-4 w-4" /> Save changes
        </Button>
        {saved && (
          <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700">
            <CheckCircle2 className="h-4 w-4" /> Saved
          </span>
        )}
      </div>
    </form>
  );
}

function PasswordForm({ applyUser }) {
  const toast = useToast();
  const [serverError, setServerError] = useState('');
  const [show, setShow] = useState(false);

  const {
    register,
    handleSubmit,
    setError,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(passwordSchema),
    defaultValues: { currentPassword: '', newPassword: '', confirmPassword: '' },
  });

  const onSubmit = async (values) => {
    setServerError('');
    try {
      const data = await authApi.changePassword({
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      });
      if (data?.accessToken) setAccessToken(data.accessToken);
      if (data?.user) applyUser(data.user);
      reset();
      toast.success('Password updated. Your other devices have been signed out.');
    } catch (error) {
      const fieldErrors = getFieldErrors(error);
      Object.entries(fieldErrors).forEach(([field, message]) => {
        if (field === 'currentPassword' || field === 'newPassword') setError(field, { type: 'server', message });
      });
      setServerError(getErrorMessage(error, 'Unable to update your password.'));
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="card-lux p-6 sm:p-7">
      <div className="flex items-center gap-3">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gold-50 text-gold-700">
          <KeyRound className="h-5 w-5" />
        </span>
        <div>
          <h2 className="font-display text-xl font-semibold text-ink">Change password</h2>
          <p className="text-sm text-muted">Choose a strong password you don&rsquo;t use anywhere else.</p>
        </div>
      </div>

      {serverError && (
        <div role="alert" className="mt-5 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-700">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <p>{serverError}</p>
        </div>
      )}

      <div className="mt-6 grid gap-5 sm:grid-cols-2">
        <Input
          label="Current password"
          type={show ? 'text' : 'password'}
          required
          autoComplete="current-password"
          icon={Lock}
          containerClassName="sm:col-span-2"
          error={errors.currentPassword?.message}
          {...register('currentPassword')}
        />
        <Input
          label="New password"
          type={show ? 'text' : 'password'}
          required
          autoComplete="new-password"
          icon={Lock}
          placeholder="At least 8 characters"
          error={errors.newPassword?.message}
          {...register('newPassword')}
        />
        <Input
          label="Confirm new password"
          type={show ? 'text' : 'password'}
          required
          autoComplete="new-password"
          icon={Lock}
          placeholder="Re-enter new password"
          error={errors.confirmPassword?.message}
          {...register('confirmPassword')}
        />
      </div>

      <label className="mt-4 inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-ink-600">
        <input type="checkbox" checked={show} onChange={(event) => setShow(event.target.checked)} className="h-4 w-4 accent-ink" />
        {show ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
        Show passwords
      </label>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <Button type="submit" variant="primary" loading={isSubmitting}>
          <ShieldCheck className="h-4 w-4" /> Update password
        </Button>
        <p className="text-xs text-muted">For your security, other devices will be signed out.</p>
      </div>
    </form>
  );
}

export default function AccountProfile() {
  const { user, applyUser } = useAuth();

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-medium text-ink">Profile &amp; Security</h2>
        <p className="mt-1 text-sm text-muted">Keep your details up to date and protect your account.</p>
      </div>
      <ProfileForm user={user} applyUser={applyUser} />
      <PasswordForm applyUser={applyUser} />
    </div>
  );
}
