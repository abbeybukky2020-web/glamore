import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { AlertCircle, Eye, EyeOff, Lock, Mail, Phone, User } from 'lucide-react';
import AuthShell from '../components/layout/AuthShell';
import Button from '../components/ui/Button';
import { Input, Checkbox } from '../components/ui/FormControls';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getErrorMessage, getFieldErrors } from '../lib/utils';

const schema = z
  .object({
    name: z.string().trim().min(2, 'Name must be at least 2 characters').max(80, 'Name is too long'),
    email: z.string().trim().min(1, 'Email is required').email('Please enter a valid email address'),
    phone: z
      .string()
      .trim()
      .max(20, 'Phone number is too long')
      .refine((value) => !value || /^[0-9+\-\s()]{7,}$/.test(value), 'Please enter a valid phone number')
      .optional()
      .or(z.literal('')),
    password: z.string().min(8, 'Password must be at least 8 characters').max(72, 'Password must be 72 characters or fewer'),
    confirmPassword: z.string().min(1, 'Please confirm your password'),
    acceptTerms: z.literal(true, { errorMap: () => ({ message: 'Please accept the Terms of Service to continue' }) }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

const passwordStrength = (password = '') => {
  let score = 0;
  if (password.length >= 8) score += 1;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score += 1;
  if (/\d/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password)) score += 1;
  return score;
};

export default function Register() {
  const { register: registerUser, user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();
  const [serverError, setServerError] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const redirectTo = location.state?.from || '';

  const {
    register,
    handleSubmit,
    setError,
    watch,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { name: '', email: '', phone: '', password: '', confirmPassword: '', acceptTerms: false },
  });

  const password = watch('password');
  const strength = passwordStrength(password);
  const strengthLabels = ['Too short', 'Weak', 'Fair', 'Good', 'Strong'];
  const strengthColors = ['bg-ink-200', 'bg-red-500', 'bg-amber-500', 'bg-gold-500', 'bg-emerald-500'];

  if (user) return <Navigate to={redirectTo || '/'} replace />;

  const onSubmit = async (values) => {
    setServerError('');
    try {
      const created = await registerUser({
        name: values.name,
        email: values.email,
        phone: values.phone || '',
        password: values.password,
      });
      toast.success(`Welcome to GLAMORE, ${created.name.split(' ')[0]}!`);
      navigate(redirectTo && redirectTo !== '/register' ? redirectTo : '/', { replace: true });
    } catch (error) {
      const fieldErrors = getFieldErrors(error);
      Object.entries(fieldErrors).forEach(([field, message]) => {
        if (['name', 'email', 'phone', 'password'].includes(field)) setError(field, { type: 'server', message });
      });
      setServerError(getErrorMessage(error, 'Unable to create your account. Please try again.'));
    }
  };

  return (
    <AuthShell
      variant="register"
      eyebrow="Join GLAMORE"
      title="Create your account"
      subtitle="Faster checkout, live order tracking and a wishlist that's always waiting for you."
      footer={
        <>
          Already have an account?{' '}
          <Link to="/login" state={location.state} className="font-bold text-gold-700 underline-offset-4 hover:underline">
            Sign in
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        {serverError && (
          <div role="alert" className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-700">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <p>{serverError}</p>
          </div>
        )}

        <Input
          label="Full name"
          required
          autoComplete="name"
          placeholder="e.g. Adaeze Okafor"
          icon={User}
          error={errors.name?.message}
          {...register('name')}
        />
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
        <Input
          label="Phone number (optional)"
          type="tel"
          autoComplete="tel"
          placeholder="e.g. 0803 123 4567"
          icon={Phone}
          error={errors.phone?.message}
          {...register('phone')}
        />

        <div className="relative">
          <Input
            label="Password"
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

        {password && (
          <div>
            <div className="flex gap-1.5" aria-hidden="true">
              {[0, 1, 2, 3].map((index) => (
                <span
                  key={index}
                  className={`h-1.5 flex-1 rounded-full transition ${index < strength ? strengthColors[strength] : 'bg-ink/10'}`}
                />
              ))}
            </div>
            <p className="mt-1.5 text-xs text-muted">
              Password strength: <span className="font-semibold text-ink">{strengthLabels[strength]}</span>
            </p>
          </div>
        )}

        <Input
          label="Confirm password"
          type={showPassword ? 'text' : 'password'}
          required
          autoComplete="new-password"
          placeholder="Re-enter your password"
          icon={Lock}
          error={errors.confirmPassword?.message}
          {...register('confirmPassword')}
        />

        <div className="pt-1">
          <Checkbox
            label={
              <span>
                I agree to the{' '}
                <Link to="/terms" target="_blank" className="font-bold text-gold-700 underline-offset-4 hover:underline">
                  Terms of Service
                </Link>{' '}
                and{' '}
                <Link to="/privacy" target="_blank" className="font-bold text-gold-700 underline-offset-4 hover:underline">
                  Privacy Policy
                </Link>
                .
              </span>
            }
            {...register('acceptTerms')}
          />
          {errors.acceptTerms && <p className="mt-1.5 text-xs font-medium text-red-600">{errors.acceptTerms.message}</p>}
        </div>

        <Button type="submit" variant="primary" size="lg" fullWidth loading={isSubmitting} className="mt-2">
          Create my account
        </Button>
      </form>
    </AuthShell>
  );
}
