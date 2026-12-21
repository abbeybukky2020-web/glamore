import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { AlertCircle, Eye, EyeOff, Lock } from 'lucide-react';
import AuthShell from '../components/layout/AuthShell';
import Button from '../components/ui/Button';
import { Input } from '../components/ui/FormControls';
import { authApi } from '../api/endpoints';
import { useToast } from '../context/ToastContext';
import { getErrorMessage, getFieldErrors } from '../lib/utils';

const schema = z
  .object({
    password: z.string().min(8, 'Password must be at least 8 characters').max(72, 'Password must be 72 characters or fewer'),
    confirmPassword: z.string().min(1, 'Please confirm your password'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export default function ResetPassword() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';
  const navigate = useNavigate();
  const toast = useToast();
  const [serverError, setServerError] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(schema), defaultValues: { password: '', confirmPassword: '' } });

  const onSubmit = async (values) => {
    setServerError('');
    if (!token) {
      setServerError('This reset link is missing its token. Please request a new link.');
      return;
    }
    try {
      const response = await authApi.resetPassword({ token, password: values.password });
      toast.success(response.message || 'Your password has been reset.');
      navigate('/login', { replace: true });
    } catch (error) {
      const fieldErrors = getFieldErrors(error);
      Object.entries(fieldErrors).forEach(([field, message]) => {
        if (field === 'password') setError('password', { type: 'server', message });
      });
      setServerError(getErrorMessage(error, 'Unable to reset your password. Please request a new link.'));
    }
  };

  return (
    <AuthShell
      variant="default"
      eyebrow="Almost There"
      title="Choose a new password"
      subtitle="Make it memorable and secure — at least 8 characters with a mix of letters, numbers and symbols."
      footer={
        <Link to="/forgot-password" className="font-bold text-gold-700 underline-offset-4 hover:underline">
          Request a new reset link
        </Link>
      }
    >
      {!token ? (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <p>This reset link is invalid or incomplete. Please request a new password reset email.</p>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
          {serverError && (
            <div role="alert" className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-700">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <p>{serverError}</p>
            </div>
          )}

          <div className="relative">
            <Input
              label="New password"
              type={showPassword ? 'text' : 'password'}
              required
              autoComplete="new-password"
              placeholder="At least 8 characters"
              icon={Lock}
              error={errors.password?.message}
              className="pr-12"
              {...register('password')}
            />
            <button
              type="button"
              onClick={() => setShowPassword((shown) => !shown)}
              className="absolute right-3 top-[2.3rem] flex h-9 w-9 items-center justify-center rounded-full text-ink-400 transition hover:bg-cream hover:text-ink"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>

          <Input
            label="Confirm new password"
            type={showPassword ? 'text' : 'password'}
            required
            autoComplete="new-password"
            placeholder="Re-enter your new password"
            icon={Lock}
            error={errors.confirmPassword?.message}
            {...register('confirmPassword')}
          />

          <Button type="submit" variant="primary" size="lg" fullWidth loading={isSubmitting}>
            Reset password
          </Button>
        </form>
      )}
    </AuthShell>
  );
}
