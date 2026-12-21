import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { AlertCircle, CheckCircle2, Clock, Mail, MapPin, MessageSquare, Phone, Send } from 'lucide-react';
import PageHero from '../components/layout/PageHero';
import Button from '../components/ui/Button';
import { Input, Textarea, Select } from '../components/ui/FormControls';
import { contactApi } from '../api/endpoints';
import { useSettings } from '../hooks/useSettings';
import { useAuth } from '../context/AuthContext';
import { getErrorMessage, getFieldErrors } from '../lib/utils';

const schema = z.object({
  name: z.string().trim().min(2, 'Please enter your name').max(80, 'Name is too long'),
  email: z.string().trim().min(1, 'Email is required').email('Please enter a valid email address'),
  subject: z.string().trim().max(140, 'Subject is too long').optional().default('General enquiry'),
  message: z.string().trim().min(5, 'Please tell us a little more').max(2000, 'Message must be 2000 characters or fewer'),
});

const SUBJECTS = [
  'General enquiry',
  'Order status & tracking',
  'Returns & exchanges',
  'Product question',
  'Payment issue',
  'Collaboration & partnerships',
  'Something else',
];

export default function Contact() {
  const { settings } = useSettings();
  const { user } = useAuth();
  const [sent, setSent] = useState(false);
  const [serverError, setServerError] = useState('');

  const {
    register,
    handleSubmit,
    setError,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      name: user?.name || '',
      email: user?.email || '',
      subject: 'General enquiry',
      message: '',
    },
  });

  const onSubmit = async (values) => {
    setServerError('');
    try {
      const response = await contactApi.sendMessage(values);
      setSent(response.message || 'Thank you for reaching out!');
      reset({ name: values.name, email: values.email, subject: 'General enquiry', message: '' });
    } catch (error) {
      const fieldErrors = getFieldErrors(error);
      Object.entries(fieldErrors).forEach(([field, message]) => {
        if (field in values) setError(field, { type: 'server', message });
      });
      setServerError(getErrorMessage(error, 'Unable to send your message right now. Please try again.'));
    }
  };

  const contactCards = [
    {
      icon: MessageSquare,
      title: 'Email us',
      text: settings.email,
      hint: 'We reply within 24 hours, Monday to Saturday.',
      href: `mailto:${settings.email}`,
    },
    {
      icon: Phone,
      title: 'Call or WhatsApp',
      text: settings.phone,
      hint: 'Speak directly with a stylist or support agent.',
      href: `tel:${String(settings.phone).replace(/\s+/g, '')}`,
    },
    {
      icon: MapPin,
      title: 'Visit / Deliveries',
      text: settings.address,
      hint: 'Nationwide delivery across all 36 states and the FCT.',
    },
    {
      icon: Clock,
      title: 'Opening hours',
      text: 'Mon – Sat · 9:00am – 6:00pm WAT',
      hint: 'Messages sent outside these hours are answered next business day.',
    },
  ];

  return (
    <div className="bg-white">
      <PageHero
        eyebrow="We&rsquo;d Love To Hear From You"
        title="Contact GLAMORE"
        subtitle="Questions about a product, an order or a collaboration? Send us a note and a real person from our team will get back to you."
        crumbs={[{ label: 'Contact' }]}
      />

      <section className="py-14 lg:py-20">
        <div className="container-lux grid gap-10 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-12">
          {/* Form */}
          <div className="card-lux p-6 sm:p-8">
            <h2 className="font-display text-2xl font-medium text-ink">Send us a message</h2>
            <p className="mt-1.5 text-sm text-muted">Fill in the form and we&rsquo;ll be in touch soon.</p>

            {sent ? (
              <div className="mt-6 rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-center">
                <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600" />
                <h3 className="mt-3 font-display text-xl font-semibold text-emerald-900">Message received!</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-emerald-800">{sent}</p>
                <Button variant="outline" className="mt-5" onClick={() => setSent(false)}>
                  Send another message
                </Button>
              </div>
            ) : (
              <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-6 grid gap-5 sm:grid-cols-2">
                {serverError && (
                  <div
                    role="alert"
                    className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-700 sm:col-span-2"
                  >
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <p>{serverError}</p>
                  </div>
                )}

                <Input label="Your name" required autoComplete="name" error={errors.name?.message} {...register('name')} />
                <Input
                  label="Email address"
                  type="email"
                  required
                  autoComplete="email"
                  error={errors.email?.message}
                  {...register('email')}
                />
                <Select
                  label="Subject"
                  containerClassName="sm:col-span-2"
                  error={errors.subject?.message}
                  {...register('subject')}
                >
                  {SUBJECTS.map((subject) => (
                    <option key={subject} value={subject}>
                      {subject}
                    </option>
                  ))}
                </Select>
                <Textarea
                  label="Message"
                  required
                  rows={6}
                  placeholder="Tell us how we can help…"
                  maxLength={2000}
                  containerClassName="sm:col-span-2"
                  error={errors.message?.message}
                  {...register('message')}
                />
                <div className="sm:col-span-2">
                  <Button type="submit" variant="primary" size="lg" loading={isSubmitting}>
                    <Send className="h-4 w-4" /> Send message
                  </Button>
                  <p className="mt-3 text-xs text-muted">
                    By submitting, you agree to our{' '}
                    <Link to="/privacy" className="font-bold text-gold-700 underline-offset-4 hover:underline">
                      Privacy Policy
                    </Link>
                    . We only use your details to respond to this enquiry.
                  </p>
                </div>
              </form>
            )}
          </div>

          {/* Info */}
          <aside className="space-y-4">
            {contactCards.map(({ icon: Icon, title, text, hint, href }) => (
              <div key={title} className="card-lux flex gap-4 p-5">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gold-50 text-gold-700">
                  <Icon className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <h3 className="text-sm font-bold text-ink">{title}</h3>
                  {href ? (
                    <a href={href} className="mt-0.5 block break-words text-sm font-semibold text-gold-700 hover:underline">
                      {text}
                    </a>
                  ) : (
                    <p className="mt-0.5 text-sm font-semibold text-ink-600">{text}</p>
                  )}
                  {hint && <p className="mt-1 text-xs leading-relaxed text-muted">{hint}</p>}
                </div>
              </div>
            ))}

            <div className="rounded-2xl bg-ink p-5 text-white">
              <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-gold">Before you write</p>
              <p className="mt-2 text-sm leading-relaxed text-white/70">
                Checking on a delivery? You can see live updates in seconds with your order number on our{' '}
                <Link to="/track-order" className="font-bold text-gold-300 underline underline-offset-4">
                  Track Order
                </Link>{' '}
                page.
              </p>
            </div>
          </aside>
        </div>
      </section>
    </div>
  );
}
