import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { AlertCircle, ArrowLeft, CheckCircle2, Mail } from 'lucide-react';
import AuthShell from '../components/layout/AuthShell';
import Button from '../components/ui/Button';
import { Input } from '../components/ui/FormControls';
import { authApi } from '../api/endpoints';
import { getErrorMessage } from '../lib/utils';

const schema = z.object({
  email: z.string().trim().min(1, 'Email is required').email('Please enter a valid email address'),
});

export default function ForgotPassword() {
  const [sent, setSent] = useState(null);
  const [serverError, setServerError] = useState('');

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(schema), defaultValues: { email: '' } });

  const onSubmit = async (values) => {
    setServerError('');
    try {
      const response = await authApi.forgotPassword(values.email);
      setSent({ message: response.message, devResetUrl: response.data?.devResetUrl });
    } catch (error) {
      setServerError(getErrorMessage(error, 'Unable to send the reset link. Please try again.'));
    }
  };

  return (
    <AuthShell
      variant="default"
      eyebrow="Password Reset"
      title="Forgot your password?"
      subtitle="Enter the email address linked to your account and we'll send you a secure link to choose a new password."
      footer={
        <Link to="/login" className="inline-flex items-center gap-1.5 font-bold text-gold-700 underline-offset-4 hover:underline">
          <ArrowLeft className="h-4 w-4" /> Back to sign in
        </Link>
      }
    >
      {sent ? (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
            <div>
              <p className="text-sm font-bold text-emerald-900">Check your inbox</p>
              <p className="mt-1 text-sm leading-relaxed text-emerald-800">{sent.message}</p>
              <p className="mt-2 text-xs leading-relaxed text-emerald-700">
                The link expires in 30 minutes. Didn&rsquo;t get it? Check spam or try again in a few minutes.
              </p>
            </div>
          </div>
          {sent.devResetUrl && (
            <div className="mt-4 rounded-xl border border-emerald-200 bg-white p-4">
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-emerald-700">Development mode</p>
              <p className="mt-1 text-xs leading-relaxed text-ink-600">
                Email delivery isn&rsquo;t configured, so here is your reset link directly:
              </p>
              <Link
                to={sent.devResetUrl.replace(/^https?:\/\/[^/]+/, '')}
                className="mt-2 inline-block break-all text-sm font-bold text-gold-700 underline underline-offset-4"
              >
                Reset my password →
              </Link>
            </div>
          )}
        </div>
      ) : (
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
          <Button type="submit" variant="primary" size="lg" fullWidth loading={isSubmitting}>
            Send reset link
          </Button>
        </form>
      )}
    </AuthShell>
  );
}
