import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { AlertCircle, Eye, EyeOff, Lock, Mail } from 'lucide-react';
import AuthShell from '../components/layout/AuthShell';
import Button from '../components/ui/Button';
import { Input } from '../components/ui/FormControls';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getErrorMessage, getFieldErrors } from '../lib/utils';

const schema = z.object({
  email: z.string().trim().min(1, 'Email is required').email('Please enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

export default function Login() {
  const { login, user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const toast = useToast();
  const [serverError, setServerError] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const redirectTo = searchParams.get('redirect') || location.state?.from || '';

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(schema), defaultValues: { email: '', password: '' } });

  if (user) {
    return <Navigate to={user.role === 'admin' && !redirectTo ? '/admin' : redirectTo || '/'} replace />;
  }

  const onSubmit = async (values) => {
    setServerError('');
    try {
      const loggedInUser = await login(values);
      toast.success(`Welcome back, ${loggedInUser.name.split(' ')[0]}!`);
      const fallback = loggedInUser.role === 'admin' ? '/admin' : '/';
      navigate(redirectTo && redirectTo !== '/login' ? redirectTo : fallback, { replace: true });
    } catch (error) {
      const fieldErrors = getFieldErrors(error);
      Object.entries(fieldErrors).forEach(([field, message]) => {
        if (field === 'email' || field === 'password') setError(field, { type: 'server', message });
      });
      setServerError(getErrorMessage(error, 'Unable to sign in. Please try again.'));
    }
  };

  return (
    <AuthShell
      variant="login"
      eyebrow="Welcome Back"
      title="Sign in to your account"
      subtitle="Access your orders, wishlist and a faster checkout."
      footer={
        <>
          New to GLAMORE?{' '}
          <Link
            to="/register"
            state={location.state}
            className="font-bold text-gold-700 underline-offset-4 hover:underline"
          >
            Create an account
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
        {serverError && (
          <div role="alert" className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-700">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <p>{serverError}</p>
          </div>
        )}

        <Input
          label="Email address"
          type="email"
          required
          autoComplete="email"
          placeholder="you@example.com"
          icon={Mail}
          error={errors.email?.message}
          {...register('email')}
        />

        <div className="relative">
          <Input
            label="Password"
            type={showPassword ? 'text' : 'password'}
            required
            autoComplete="current-password"
            placeholder="Enter your password"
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

        <div className="flex items-center justify-between">
          <span />
          <Link to="/forgot-password" className="text-sm font-bold text-gold-700 underline-offset-4 hover:underline">
            Forgot password?
          </Link>
        </div>

        <Button type="submit" variant="primary" size="lg" fullWidth loading={isSubmitting}>
          Sign in
        </Button>

        <p className="text-center text-xs leading-relaxed text-muted">
          Protected by industry-standard encryption. Your personal details stay private.
        </p>
      </form>
    </AuthShell>
  );
}
