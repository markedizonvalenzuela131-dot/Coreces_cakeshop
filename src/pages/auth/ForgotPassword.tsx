// ============================================================================
// CorecesCake Bakery - Forgot Password Page
// ============================================================================

import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Mail, AlertCircle, CheckCircle2, Loader2, ArrowLeft } from 'lucide-react';
import { Button, Input } from '@/components/ui';
import { useAuth } from '@/context';
import { toast } from '@/context';
import { containerPage } from '@/styles';
import { forgotPasswordSchema, type ForgotPasswordFormData } from '@/types/forms';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';

// -----------------------------------------------------------------------------
// Forgot Password Page
// -----------------------------------------------------------------------------

export function ForgotPassword() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { isAuthenticated } = useAuth();
  const [step, setStep] = useState<'request' | 'success'>('request');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [emailSent, setEmailSent] = useState(false);

  // Pre-fill email from query param if provided
  const initialEmail = searchParams.get('email') || '';

  const form = useForm<ForgotPasswordFormData>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: {
      email: initialEmail,
    },
    mode: 'onChange',
  });

  // Redirect if already authenticated
  React.useEffect(() => {
    if (isAuthenticated) {
      navigate('/');
    }
  }, [isAuthenticated, navigate]);

  const onSubmit = async (data: ForgotPasswordFormData) => {
    setIsSubmitting(true);
    try {
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 1500));

      // In a real app, this would call the auth service
      // await authService.forgotPassword(data.email);

      setEmailSent(true);
      setStep('success');
      toast.success('Email sent!', 'If an account exists with that email, you will receive password reset instructions shortly.');
    } catch (error) {
      // Don't reveal if email exists or not for security
      setEmailSent(true);
      setStep('success');
      toast.success('Email sent!', 'If an account exists with that email, you will receive password reset instructions shortly.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResend = async () => {
    const email = form.getValues('email');
    if (!email) return;

    setIsSubmitting(true);
    try {
      await new Promise(resolve => setTimeout(resolve, 1500));
      toast.success('Email resent!', 'Please check your inbox for the reset link.');
    } catch (error) {
      toast.error('Failed to resend', 'Please try again in a moment.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-warm-50 flex items-center justify-center py-12 px-4">
      <div className="w-full max-w-md">
        {/* Back Link */}
        <Link
          to="/login"
          className="inline-flex items-center gap-2 text-text-muted hover:text-primary transition-colors mb-6"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Login
        </Link>

        {/* Card */}
        <div className="bg-white rounded-2xl shadow-sm border border-border p-8">
          {/* Header */}
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-primary-light text-primary mb-4">
              {step === 'request' ? (
                <Mail className="w-8 h-8" />
              ) : (
                <CheckCircle2 className="w-8 h-8" />
              )}
            </div>
            {step === 'request' ? (
              <>
                <h1 className="text-display-sm font-display font-medium text-charcoal-900 mb-2">
                  Forgot Password?
                </h1>
                <p className="text-body text-text-muted">
                  Enter your email address and we'll send you a link to reset your password.
                </p>
              </>
            ) : (
              <>
                <h1 className="text-display-sm font-display font-medium text-charcoal-900 mb-2">
                  Check Your Email
                </h1>
                <p className="text-body text-text-muted">
                  {emailSent
                    ? `We've sent password reset instructions to <strong className="text-charcoal-900">${form.getValues('email')}</strong>.`
                    : 'If an account exists with that email, you will receive password reset instructions shortly.'}
                </p>
              </>
            )}
          </div>

          {/* Form / Success State */}
          {step === 'request' ? (
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              <div>
                <label htmlFor="email" className="label">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-charcoal-400" />
                  <Input
                    id="email"
                    type="email"
                    autoComplete="email"
                    placeholder="you@example.com"
                    {...form.register('email')}
                    className="pl-10"
                    disabled={isSubmitting}
                  />
                </div>
                {form.formState.errors.email && (
                  <p className="text-error text-body-sm mt-1" role="alert">
                    {form.formState.errors.email.message}
                  </p>
                )}
              </div>

              <Button
                type="submit"
                className="w-full"
                size="lg"
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin mr-2" />
                    Sending...
                  </>
                ) : (
                  'Send Reset Link'
                )}
              </Button>

              <div className="text-center">
                <p className="text-body-sm text-text-muted">
                  Remember your password?{' '}
                  <Link to="/login" className="text-primary hover:underline font-medium">
                    Sign in
                  </Link>
                </p>
              </div>
            </form>
          ) : (
            <div className="space-y-6">
              <div className="p-4 bg-green-50 border border-green-200 rounded-xl">
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <h3 className="text-body font-medium text-green-800">Email Sent Successfully</h3>
                    <p className="text-body-sm text-green-700 mt-1">
                      Please check your inbox (and spam folder) for an email from CorecesCake with
                      instructions to reset your password. The link will expire in 1 hour.
                    </p>
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                <Button
                  type="button"
                  onClick={handleResend}
                  variant="outline"
                  className="w-full"
                  disabled={isSubmitting}
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin mr-2" />
                      Resending...
                    </>
                  ) : (
                    'Resend Email'
                  )}
                </Button>

                <Button
                  type="button"
                  variant="ghost"
                  className="w-full"
                  onClick={() => navigate('/login')}
                >
                  Back to Login
                </Button>
              </div>

              <div className="text-center">
                <p className="text-body-sm text-text-muted">
                  Didn't receive the email?{' '}
                  <button
                    type="button"
                    onClick={handleResend}
                    disabled={isSubmitting}
                    className="text-primary hover:underline font-medium disabled:opacity-50"
                  >
                    Resend
                  </button>
                </p>
              </div>
            </div>
          )}

          {/* Help Text */}
          <div className="mt-8 pt-6 border-t border-border">
            <p className="text-caption text-text-muted text-center">
              Need help?{' '}
              <a href="mailto:support@corecescake.com" className="text-primary hover:underline">
                Contact Support
              </a>
            </p>
          </div>
        </div>

        {/* Brand Footer */}
        <p className="text-center text-caption text-text-muted mt-6">
          © {new Date().getFullYear()} CorecesCake Bakery. All rights reserved.
        </p>
      </div>
    </div>
  );
}