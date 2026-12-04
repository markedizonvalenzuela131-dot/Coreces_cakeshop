// ============================================================================
// CorecesCake Bakery - Reset Password Page
// ============================================================================

import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Lock, AlertCircle, CheckCircle2, Loader2, Eye, EyeOff, ArrowLeft } from 'lucide-react';
import { Button, Input } from '@/components/ui';
import { useAuth } from '@/context';
import { toast } from '@/context';
import { containerPage } from '@/styles';
import { resetPasswordSchema, type ResetPasswordFormData } from '@/types/forms';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';

// -----------------------------------------------------------------------------
// Reset Password Page
// -----------------------------------------------------------------------------

export function ResetPassword() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { isAuthenticated } = useAuth();
  const [step, setStep] = useState<'validate' | 'reset' | 'success'>('validate');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [tokenValid, setTokenValid] = useState<boolean | null>(null);
  const [token, setToken] = useState<string>('');

  // Get token from URL
  const urlToken = searchParams.get('token');
  const email = searchParams.get('email');

  const form = useForm<ResetPasswordFormData>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: {
      password: '',
      confirmPassword: '',
    },
    mode: 'onChange',
  });

  // Validate token on mount
  useEffect(() => {
    if (urlToken) {
      setToken(urlToken);
      // In a real app, validate token with backend
      // For now, assume valid if present
      setTokenValid(true);
      setStep('reset');
    } else {
      setTokenValid(false);
      setStep('validate');
    }
  }, [urlToken]);

  // Redirect if already authenticated
  useEffect(() => {
    if (isAuthenticated) {
      navigate('/');
    }
  }, [isAuthenticated, navigate]);

  const onSubmit = async (data: ResetPasswordFormData) => {
    setIsSubmitting(true);
    try {
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 1500));

      // In a real app:
      // await authService.resetPassword(token, data.password);

      setStep('success');
      toast.success('Password reset successful!', 'Your password has been updated. You can now sign in with your new password.');
    } catch (error) {
      toast.error('Reset failed', 'The reset link may have expired or already been used. Please request a new one.');
      setStep('validate');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleBackToLogin = () => {
    navigate('/login');
  };

  const handleRequestNewLink = () => {
    navigate('/forgot-password');
  };

  // Password strength indicator
  const password = form.watch('password');
  const getPasswordStrength = (pwd: string) => {
    if (!pwd) return { score: 0, label: '', color: '' };
    let score = 0;
    if (pwd.length >= 8) score++;
    if (/[A-Z]/.test(pwd)) score++;
    if (/[a-z]/.test(pwd)) score++;
    if (/[0-9]/.test(pwd)) score++;
    if (/[^A-Za-z0-9]/.test(pwd)) score++;

    const labels = ['Very Weak', 'Weak', 'Fair', 'Good', 'Strong'];
    const colors = ['bg-red-500', 'bg-orange-500', 'bg-yellow-500', 'bg-lime-500', 'bg-green-500'];
    return { score, label: labels[score - 1] || '', color: colors[score - 1] || '' };
  };

  const strength = getPasswordStrength(password);

  // Step 1: Token validation / manual entry
  if (step === 'validate') {
    return (
      <div className="min-h-screen bg-warm-50 flex items-center justify-center py-12 px-4">
        <div className="w-full max-w-md">
          <Link
            to="/login"
            className="inline-flex items-center gap-2 text-text-muted hover:text-primary transition-colors mb-6"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Login
          </Link>

          <div className="bg-white rounded-2xl shadow-sm border border-border p-8">
            <div className="text-center mb-8">
              <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-warm-100 text-warm-500 mb-4">
                <Lock className="w-8 h-8" />
              </div>
              <h1 className="text-display-sm font-display font-medium text-charcoal-900 mb-2">
                Reset Your Password
              </h1>
              <p className="text-body text-text-muted">
                Enter the reset token from your email, or request a new reset link.
              </p>
            </div>

            {tokenValid === false && (
              <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-xl">
                <div className="flex items-start gap-3">
                  <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <h3 className="text-body font-medium text-red-800">Invalid or Expired Token</h3>
                    <p className="text-body-sm text-red-700 mt-1">
                      This reset link has expired or has already been used. Please request a new one.
                    </p>
                  </div>
                </div>
              </div>
            )}

            <form className="space-y-6" onSubmit={(e) => { e.preventDefault(); if (token) { setTokenValid(true); setStep('reset'); } }}>
              <div>
                <label htmlFor="token" className="label">
                  Reset Token
                </label>
                <Input
                  id="token"
                  type="text"
                  placeholder="Enter token from email"
                  value={token}
                  onChange={(e) => setToken(e.target.value)}
                  className="text-center tracking-widest text-lg"
                  disabled={tokenValid === true}
                />
                <p className="text-caption text-text-muted mt-1 text-center">
                  Check your email for the 6-digit code
                </p>
              </div>

              <Button
                type="submit"
                className="w-full"
                size="lg"
                disabled={!token || tokenValid === true}
              >
                Verify Token
              </Button>

              <div className="text-center">
                <Button
                  type="button"
                  variant="ghost"
                  className="w-full"
                  onClick={handleRequestNewLink}
                >
                  Request New Reset Link
                </Button>
              </div>
            </form>

            <div className="mt-8 pt-6 border-t border-border">
              <p className="text-caption text-text-muted text-center">
                Need help?{' '}
                <a href="mailto:support@corecescake.com" className="text-primary hover:underline">
                  Contact Support
                </a>
              </p>
            </div>
          </div>

          <p className="text-center text-caption text-text-muted mt-6">
            © {new Date().getFullYear()} CorecesCake Bakery. All rights reserved.
          </p>
        </div>
      </div>
    );
  }

  // Step 2: Reset password form
  if (step === 'reset') {
    return (
      <div className="min-h-screen bg-warm-50 flex items-center justify-center py-12 px-4">
        <div className="w-full max-w-md">
          <Link
            to="/login"
            className="inline-flex items-center gap-2 text-text-muted hover:text-primary transition-colors mb-6"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Login
          </Link>

          <div className="bg-white rounded-2xl shadow-sm border border-border p-8">
            <div className="text-center mb-8">
              <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-primary-light text-primary mb-4">
                <Lock className="w-8 h-8" />
              </div>
              <h1 className="text-display-sm font-display font-medium text-charcoal-900 mb-2">
                Create New Password
              </h1>
              <p className="text-body text-text-muted">
                Your new password must be different from your previous password.
              </p>
            </div>

            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              {/* Password */}
              <div>
                <label htmlFor="password" className="label">
                  New Password
                </label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-charcoal-400" />
                  <Input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    placeholder="Enter new password"
                    {...form.register('password')}
                    className="pl-10 pr-12"
                    disabled={isSubmitting}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-charcoal-400 hover:text-charcoal-600"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                </div>
                {form.formState.errors.password && (
                  <p className="text-error text-body-sm mt-1" role="alert">
                    {form.formState.errors.password.message}
                  </p>
                )}

                {/* Password Strength */}
                {password && (
                  <div className="mt-2">
                    <div className="flex gap-1 mb-1">
                      {[1, 2, 3, 4, 5].map((level) => (
                        <div
                          key={level}
                          className={`
                            h-1 flex-1 rounded transition-colors
                            ${level <= strength.score ? strength.color : 'bg-charcoal-100'}
                          `}
                        />
                      ))}
                    </div>
                    <p className="text-caption text-text-muted">
                      Password strength: <span className="font-medium capitalize">{strength.label.toLowerCase()}</span>
                    </p>
                  </div>
                )}
              </div>

              {/* Confirm Password */}
              <div>
                <label htmlFor="confirmPassword" className="label">
                  Confirm New Password
                </label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-charcoal-400" />
                  <Input
                    id="confirmPassword"
                    type={showConfirmPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    placeholder="Confirm new password"
                    {...form.register('confirmPassword')}
                    className="pl-10 pr-12"
                    disabled={isSubmitting}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-charcoal-400 hover:text-charcoal-600"
                    aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
                  >
                    {showConfirmPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                </div>
                {form.formState.errors.confirmPassword && (
                  <p className="text-error text-body-sm mt-1" role="alert">
                    {form.formState.errors.confirmPassword.message}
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
                    Resetting...
                  </>
                ) : (
                  'Reset Password'
                )}
              </Button>
            </form>

            <div className="mt-8 pt-6 border-t border-border">
              <p className="text-caption text-text-muted text-center">
                Need help?{' '}
                <a href="mailto:support@corecescake.com" className="text-primary hover:underline">
                  Contact Support
                </a>
              </p>
            </div>
          </div>

          <p className="text-center text-caption text-text-muted mt-6">
            © {new Date().getFullYear()} CorecesCake Bakery. All rights reserved.
          </p>
        </div>
      </div>
    );
  }

  // Step 3: Success
  return (
    <div className="min-h-screen bg-warm-50 flex items-center justify-center py-12 px-4">
      <div className="w-full max-w-md">
        <div className="bg-white rounded-2xl shadow-sm border border-border p-8">
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-green-100 text-green-500 mb-4">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <h1 className="text-display-sm font-display font-medium text-charcoal-900 mb-2">
              Password Reset Complete
            </h1>
            <p className="text-body text-text-muted">
              Your password has been successfully updated. You can now sign in with your new password.
            </p>
          </div>

          <div className="space-y-3">
            <Link
              to="/login"
              className="w-full inline-flex items-center justify-center px-4 py-3 text-body font-medium text-white bg-primary rounded-lg hover:bg-primary/90 focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 transition-colors"
            >
              Sign In Now
            </Link>

            <Link
              to="/"
              className="w-full inline-flex items-center justify-center px-4 py-3 text-body font-medium text-primary bg-white border border-primary rounded-lg hover:bg-primary/5 focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 transition-colors"
            >
              Back to Home
            </Link>
          </div>

          <div className="mt-8 pt-6 border-t border-border">
            <p className="text-caption text-text-muted text-center">
              Need help?{' '}
              <a href="mailto:support@corecescake.com" className="text-primary hover:underline">
                Contact Support
              </a>
            </p>
          </div>
        </div>

        <p className="text-center text-caption text-text-muted mt-6">
          © {new Date().getFullYear()} CorecesCake Bakery. All rights reserved.
        </p>
      </div>
    </div>
  );
}