// ============================================================================
// CorecesCake Bakery - Login Page
// ============================================================================

import React, { useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { Eye, EyeOff, Mail, Lock, AlertCircle, Loader2 } from 'lucide-react';
import { Button, Input, Alert, Card } from '@/components/ui';
import { FormField, FormInput, FormActions, FormLayout } from '@/components/forms';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useAuth } from '@/context';


// -----------------------------------------------------------------------------
// Validation Schema
// -----------------------------------------------------------------------------

const loginSchema = z.object({
  username: z.string().min(1, 'Username or email is required'),
  password: z.string().min(1, 'Password is required'),
  remember: z.boolean().optional(),
});

type LoginFormData = z.infer<typeof loginSchema>;

// -----------------------------------------------------------------------------
// Login Page
// -----------------------------------------------------------------------------

export function Login() {
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { login, isLoading: authLoading } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [socialMessage, setSocialMessage] = useState<string | null>(null);

  const redirect = searchParams.get('redirect');
  const isAdmin = location.pathname === '/admin/login' || searchParams.get('admin') === 'true';

  const form = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      username: '',
      password: '',
      remember: false,
    },
  });

  const onSubmit = async (data: LoginFormData) => {
    setError(null);
    const username = data.username.trim();

    try {
      await login(
        { username, password: data.password },
        isAdmin ? 'admin' : 'customer'
      );

      const requestedAdminDestination = redirect && (redirect === '/admin' || redirect.startsWith('/admin/'))
        ? redirect
        : null;
      const customerDestination = redirect &&
        redirect.startsWith('/') &&
        !redirect.startsWith('//') &&
        !redirect.startsWith('/admin')
        ? redirect
        : '/';
      const destination = isAdmin
        ? requestedAdminDestination || '/admin/dashboard'
        : customerDestination;

      navigate(destination, { replace: true });
    } catch (err) {
      setError('Invalid username or password. Please try again.');
    }
  };

  const handleSocialSignIn = (provider: 'Facebook' | 'Google') => {
    setSocialMessage(`${provider} sign-in is not configured yet. Please sign in with your username and password.`);
  };

  return (
    <div className="min-h-screen bg-warm-50 flex items-center justify-center py-12 px-4">
      <div className="w-full max-w-md">
        {/* Logo */}
        <div className="text-center mb-8">
          <Link to="/" className="inline-flex items-center justify-center gap-2 mb-6">
            <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-primary to-warm-500 flex items-center justify-center">
              <svg className="w-8 h-8 text-white" fill="currentColor" viewBox="0 0 24 24">
                <path d="M12 2C13.1 2 14 2.9 14 4C14 5.1 13.1 6 12 6C10.9 6 10 5.1 10 4C10 2.9 10.9 2 12 2ZM12 8C13.1 8 14 8.9 14 10C14 11.1 13.1 12 12 12C10.9 12 10 11.1 10 10C10 8.9 10.9 8 12 8ZM12 14C13.1 14 14 14.9 14 16C14 17.1 13.1 18 12 18C10.9 18 10 17.1 10 16C10 14.9 10.9 14 12 14ZM4 20V18C4 16.34 5.34 15 7 15H17C18.66 15 20 16.34 20 18V20H4Z" />
              </svg>
            </div>
          </Link>
          <h1 className="text-display-md font-display font-medium text-charcoal-900">
            {isAdmin ? 'Admin Login' : 'Welcome Back'}
          </h1>
          <p className="text-body text-text-muted mt-2">
            {isAdmin
              ? 'Sign in to access the admin dashboard'
              : 'Sign in to your CorecesCake account'}
          </p>
        </div>

        {/* Login Card */}
        <Card className="p-8 space-y-6">
          {error && (
            <Alert variant="error" dismissible onDismiss={() => setError(null)}>
              <AlertCircle className="w-5 h-5" />
              {error}
            </Alert>
          )}

          <FormLayout onSubmit={form.handleSubmit(onSubmit)}>
            <div className="space-y-4">
              <FormField
                name="username"
                control={form.control}
                label={isAdmin ? 'Username' : 'Username or Email'}
              >
                {({ field, fieldState }) => (
                  <Input
                    {...field}
                    type="text"
                    leftIcon={<Mail className="w-5 h-5" />}
                    placeholder={isAdmin ? 'admin' : 'Enter username or email'}
                    error={fieldState.error?.message}
                    autoComplete="username"
                    autoFocus
                  />
                )}
              </FormField>

              <FormField
                name="password"
                control={form.control}
                label="Password"
              >
                {({ field, fieldState }) => (
                  <Input
                    {...field}
                    type={showPassword ? 'text' : 'password'}
                    leftIcon={<Lock className="w-5 h-5" />}
                    rightIcon={
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="rounded p-1 text-text-muted hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        aria-pressed={showPassword}
                      >
                        {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                      </button>
                    }
                    placeholder="Enter your password"
                    error={fieldState.error?.message}
                    autoComplete="current-password"
                  />
                )}
              </FormField>

              <div className="flex items-center justify-between">
                <FormField
                  name="remember"
                  control={form.control}
                >
                  {({ field }) => (
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        {...field}
                        className="h-4 w-4 rounded border-border-strong text-primary focus:ring-2 focus:ring-focus/20"
                      />
                      <span className="text-body-sm text-text-secondary">Remember me</span>
                    </label>
                  )}
                </FormField>

                <Link
                  to={isAdmin ? '/admin/forgot-password' : '/forgot-password'}
                  className="text-body-sm text-primary hover:underline"
                >
                  Forgot password?
                </Link>
              </div>
            </div>

            <FormActions
              submitText="Sign In"
              submitting={form.formState.isSubmitting || authLoading}
              variant="primary"
            >
              <div className="w-full text-center">
                <p className="text-caption text-text-muted">
                  By signing in, you agree to our{' '}
                  <Link to="/terms" className="text-primary hover:underline">Terms of Service</Link>{' '}
                  and{' '}
                  <Link to="/privacy" className="text-primary hover:underline">Privacy Policy</Link>
                </p>
              </div>
            </FormActions>
          </FormLayout>

          {/* Divider */}
          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-border" />
            </div>
            <div className="relative flex justify-center text-sm">
              <span className="px-4 bg-white text-text-muted">Or continue with</span>
            </div>
          </div>

          {/* Social Login */}
          <div className="grid grid-cols-2 gap-3">
            <Button
              type="button"
              variant="outline"
              leftIcon={(
                <svg className="h-5 w-5" viewBox="0 0 24 24" aria-hidden="true">
                  <path fill="#1877F2" d="M24 12.073C24 5.405 18.627 0 12 0S0 5.405 0 12.073c0 6.019 4.388 11.006 10.125 11.854v-8.385H7.078v-3.47h3.047V9.428c0-3.025 1.792-4.697 4.533-4.697 1.312 0 2.686.236 2.686.236v2.98h-1.513c-1.491 0-1.956.932-1.956 1.888v2.257h3.328l-.532 3.47h-2.796v8.385C19.612 23.079 24 18.092 24 12.073Z" />
                </svg>
              )}
              onClick={() => handleSocialSignIn('Facebook')}
            >
              Facebook
            </Button>
            <Button
              type="button"
              variant="outline"
              leftIcon={(
                <svg className="h-5 w-5" viewBox="0 0 48 48" aria-hidden="true">
                  <path fill="#4285F4" d="M43.6 24.5c0-1.4-.1-2.8-.4-4.1H24v7.8h11a9.4 9.4 0 0 1-4.1 6.2v5.1h6.6c3.9-3.6 6.1-8.8 6.1-15Z" />
                  <path fill="#34A853" d="M24 44c5.5 0 10.1-1.8 13.5-4.8l-6.6-5.1c-1.8 1.2-4.1 2-6.9 2-5.3 0-9.8-3.6-11.4-8.4H5.8v5.3A20 20 0 0 0 24 44Z" />
                  <path fill="#FBBC05" d="M12.6 27.7a12 12 0 0 1 0-7.4V15H5.8a20 20 0 0 0 0 17.9l6.8-5.2Z" />
                  <path fill="#EA4335" d="M24 11.9c3 0 5.7 1 7.8 3.1l5.8-5.8C34.1 5.9 29.5 4 24 4A20 20 0 0 0 5.8 15l6.8 5.3c1.6-4.8 6.1-8.4 11.4-8.4Z" />
                </svg>
              )}
              onClick={() => handleSocialSignIn('Google')}
            >
              Google
            </Button>
          </div>
          {socialMessage && (
            <p role="status" className="text-center text-body-sm text-text-muted">
              {socialMessage}
            </p>
          )}
        </Card>

        {/* Register Link */}
        {!isAdmin && (
          <p className="text-center text-body text-text-muted mt-6">
            Don&apos;t have an account?{' '}
            <Link
              to={redirect ? `/register?redirect=${encodeURIComponent(redirect)}` : '/register'}
              className="font-medium text-primary hover:underline"
            >
              Create one
            </Link>
          </p>
        )}
        {!isAdmin && (
          <p className="text-center text-body-sm text-text-muted mt-3">
            Staff member?{' '}
            <Link to="/admin/login" className="font-medium text-primary hover:underline">
              Admin sign in
            </Link>
          </p>
        )}
        {isAdmin && (
          <p className="text-center text-body-sm text-text-muted mt-6">
            Admin accounts are created by the site owner.
          </p>
        )}
        {isAdmin && (
          <p className="text-center text-body-sm text-text-muted mt-3">
            Customer account?{' '}
            <Link to="/login" className="font-medium text-primary hover:underline">
              Customer sign in
            </Link>
          </p>
        )}

              </div>
    </div>
  );
}