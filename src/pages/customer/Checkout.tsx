// ============================================================================
// SweetCrumb Bakery - Checkout Page (Refactored)
// ============================================================================

import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useNavigate, Link, useSearchParams } from 'react-router-dom';
import { ChevronRight, Check, MapPin, Clock, CreditCard, Truck, Shield, AlertCircle, Loader2 } from 'lucide-react';
import { Button, Input, Select, RadioGroup, Switch, Badge, Alert, Card } from '@/components/ui';
import { FormField, FormInput, FormTextarea, FormSelect, FormSwitch, FormActions, FormSection, FormLayout } from '@/components/forms';
import { useForm, type FieldErrors } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useCart } from '@/context';
import { useAuth } from '@/context';
import { toast } from '@/context';
import { useCheckoutDraft } from '@/context';
import { formatCurrency, formatDate, formatTime, cn, roundTo, getProductImageFitClass } from '@/lib/utils';
import { clsx } from 'clsx';
import { containerPage } from '@/styles';
import { saveStoredOrder, type StoredOrder } from '@/utils/orderStore';
import { usePickupSchedules } from '@/hooks';
import type { PickupScheduleRecord } from '@/data/mockData.types';
import { EmptyState } from '@/components/common';
import { api } from '@/services/api';

// -----------------------------------------------------------------------------
// Validation Schema
// -----------------------------------------------------------------------------

const checkoutSchema = z.object({
  // Contact
  email: z.string().email('Invalid email address'),
  phone: z.string().min(10, 'Phone number must be at least 10 digits'),

  // Pickup
  pickupScheduleId: z.string().min(1, 'Please select a pickup schedule'),
  paymentMethod: z.enum(['Cash on Pickup', 'GCash', 'Bank Transfer']),

  // Billing/Delivery
  firstName: z.string().min(1, 'First name is required'),
  lastName: z.string().min(1, 'Last name is required'),
  address: z.string().min(1, 'Address is required'),
  city: z.string().min(1, 'City is required'),
  province: z.string().min(1, 'Province is required'),
  zipCode: z.string().min(4, 'Valid ZIP code required'),

  // Notes
  remarks: z.string().optional(),

  // Terms
  terms: z.boolean().refine(val => val, 'You must accept the terms and conditions'),
});

type CheckoutFormData = z.infer<typeof checkoutSchema>;

const provinces = ['Camarines Sur'];

const camarinesSurCities = [
  'Naga City',
  'Iriga City',
  'Baao',
  'Bato',
  'Buhi',
  'Cabusao',
  'Calabanga',
  'Camaligan',
  'Canaman',
  'Caramoan',
  'Sipocot',
];

// -----------------------------------------------------------------------------
// Checkout Page
// -----------------------------------------------------------------------------

export function Checkout() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { items, subtotal, itemCount, clearCart } = useCart();
  const { user, role, isAuthenticated } = useAuth();
  const { state: draftState, updateField, clearDraft } = useCheckoutDraft();
  const [currentStep, setCurrentStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const submitLockRef = useRef(false);
  const orderPlacedRef = useRef(false);

  const {
    schedules,
    isLoading: pickupSchedulesLoading,
    error: pickupSchedulesError,
    refreshSchedules,
  } = usePickupSchedules();

  const availableSchedules = useMemo(() => {
    const dateTimeParts = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Manila',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    }).formatToParts(new Date());
    const dateTime = Object.fromEntries(dateTimeParts.map(part => [part.type, part.value]));
    const todayValue = `${dateTime.year}-${dateTime.month}-${dateTime.day}`;
    const currentTime = `${dateTime.hour}:${dateTime.minute}`;

    return schedules.filter((schedule) => {
      if (!schedule.availabilityFlag || schedule.currentOrders >= schedule.maxOrders) return false;
      if (schedule.preferredDate < todayValue) return false;
      if (schedule.preferredDate > todayValue) return true;

      const startTime = schedule.preferredTime.split('-')[0];
      return /^([01]\d|2[0-3]):[0-5]\d$/.test(startTime) && startTime > currentTime;
    }).sort((a, b) => {
      const dateCompare = a.preferredDate.localeCompare(b.preferredDate);
      return dateCompare || a.preferredTime.localeCompare(b.preferredTime);
    });
  }, [schedules]);

  // Promo code state
  const [promoCode, setPromoCode] = useState(searchParams.get('promo')?.trim().toUpperCase() || '');
  const [promoValidated, setPromoValidated] = useState(false);
  const [promoDiscount, setPromoDiscount] = useState(0);
  const [promoDetails, setPromoDetails] = useState<{ name: string; type: string } | null>(null);
  const [validatingPromo, setValidatingPromo] = useState(false);

  // Validate promo code on mount or when promo code changes
  const validatePromoCode = React.useCallback(async (code: string) => {
    if (!code) {
      setPromoValidated(false);
      setPromoDiscount(0);
      setPromoDetails(null);
      return;
    }

    setValidatingPromo(true);
    try {
      const productIds = items.map(item => item.productId);
      const categoryIds = [...new Set(items.map(item => item.product?.categoryId).filter(Boolean))];

      const response = await api.post<{
        valid: boolean;
        promotion?: { name: string; type: string };
        discountAmount: number;
        error?: string;
      }>('/promotions/validate', {
        code,
        orderAmount: subtotal,
        productIds,
        categoryIds,
      });

      if (response.data?.valid) {
        setPromoValidated(true);
        setPromoDiscount(response.data.discountAmount);
        setPromoDetails(response.data.promotion || null);
      } else {
        setPromoValidated(false);
        setPromoDiscount(0);
        setPromoDetails(null);
      }
    } catch {
      setPromoValidated(false);
      setPromoDiscount(0);
      setPromoDetails(null);
    } finally {
      setValidatingPromo(false);
    }
  }, [items, subtotal]);

  useEffect(() => {
    const code = searchParams.get('promo')?.trim().toUpperCase();
    if (code) {
      setPromoCode(code);
      validatePromoCode(code);
    }
  }, [searchParams, validatePromoCode]);

  // Calculate order totals
  const discount = promoValidated ? promoDiscount : 0;
  const discountedSubtotal = subtotal - discount;
  const total = discountedSubtotal;

  const isEmpty = items.length === 0;

  // Redirect if cart empty
  useEffect(() => {
    if (isEmpty && !orderPlacedRef.current) navigate('/cart');
  }, [isEmpty, navigate]);

  // Pre-fill form if user logged in or from draft
  const defaultValues: Partial<CheckoutFormData> = React.useMemo(() => {
    // Check draft first
    const draft = draftState.draft;
    if (draft) {
      return {
        email: draft.email,
        phone: draft.phone,
        pickupScheduleId: draft.pickupScheduleId,
        paymentMethod: draft.paymentMethod || 'Cash on Pickup',
        firstName: draft.firstName,
        lastName: draft.lastName,
        address: draft.address,
        city: draft.city,
        province: draft.province,
        zipCode: draft.zipCode,
        remarks: draft.remarks,
        terms: draft.terms,
      };
    }
    // Fall back to user data
    if (user && isAuthenticated) {
      return {
        email: user.email,
        firstName: user.name?.split(' ')[0] || '',
        lastName: user.name?.split(' ').slice(1).join(' ') || '',
        paymentMethod: 'Cash on Pickup',
      };
    }
    return { paymentMethod: 'Cash on Pickup', province: 'Camarines Sur' };
  }, [user, isAuthenticated, draftState.draft]);

  const {
    control,
    register,
    handleSubmit,
    watch,
    setValue,
    trigger,
    reset,
    formState: { errors, isValid },
  } = useForm<CheckoutFormData>({
    resolver: zodResolver(checkoutSchema),
    defaultValues: {
      email: '',
      phone: '',
      pickupScheduleId: '',
      paymentMethod: 'Cash on Pickup',
      firstName: '',
      lastName: '',
      address: '',
      city: '',
      province: '',
      zipCode: '',
      remarks: '',
      terms: false,
      ...defaultValues,
    },
    mode: 'onChange',
  });

  const draftHydratedRef = useRef(false);
  useEffect(() => {
    if (draftState.isLoading || draftHydratedRef.current) return;
    draftHydratedRef.current = true;
    if (draftState.draft) reset(defaultValues);
  }, [draftState.isLoading, draftState.draft, defaultValues, reset]);

  // Auto-save form data to draft
  const watchedEmail = watch('email');
  const watchedPhone = watch('phone');
  const watchedPickupScheduleId = watch('pickupScheduleId');
  const watchedFirstName = watch('firstName');
  const watchedLastName = watch('lastName');
  const watchedAddress = watch('address');
  const watchedCity = watch('city');
  const watchedProvince = watch('province');
  const watchedZipCode = watch('zipCode');
  const watchedRemarks = watch('remarks');
  const watchedTerms = watch('terms');
  const watchedPaymentMethod = watch('paymentMethod');

  useEffect(() => {
    updateField('email', watchedEmail);
    updateField('phone', watchedPhone);
    updateField('pickupScheduleId', watchedPickupScheduleId);
    updateField('firstName', watchedFirstName);
    updateField('lastName', watchedLastName);
    updateField('address', watchedAddress);
    updateField('city', watchedCity);
    updateField('province', watchedProvince);
    updateField('zipCode', watchedZipCode);
    updateField('remarks', watchedRemarks ?? '');
    updateField('terms', watchedTerms);
    updateField('paymentMethod', watchedPaymentMethod);
    updateField('step', currentStep);
  }, [
    watchedEmail,
    watchedPhone,
    watchedPickupScheduleId,
    watchedFirstName,
    watchedLastName,
    watchedAddress,
    watchedCity,
    watchedProvince,
    watchedZipCode,
    watchedRemarks,
    watchedTerms,
    watchedPaymentMethod,
    currentStep,
    updateField,
  ]);

  const pickupScheduleId = watch('pickupScheduleId');
  const selectedSchedule = availableSchedules.find(s => s.pickupScheduleId === pickupScheduleId);

  const steps = [
    { id: 1, label: 'Contact', icon: '📧' },
    { id: 2, label: 'Pickup', icon: '📦' },
    { id: 3, label: 'Address', icon: '📍' },
    { id: 4, label: 'Review', icon: '✓' },
  ];

  const onInvalidSubmit = (formErrors: FieldErrors<CheckoutFormData>) => {
    const invalidFields = Object.keys(formErrors) as Array<keyof CheckoutFormData>;
    const firstInvalidField = invalidFields[0];
    const fieldSteps: Partial<Record<keyof CheckoutFormData, number>> = {
      email: 1,
      phone: 1,
      pickupScheduleId: 2,
      paymentMethod: 3,
      firstName: 3,
      lastName: 3,
      address: 3,
      city: 3,
      province: 3,
      zipCode: 3,
      remarks: 3,
      terms: 3,
    };
    const firstError = firstInvalidField ? formErrors[firstInvalidField] : undefined;
    const message = typeof firstError?.message === 'string'
      ? firstError.message
      : 'Please review the required checkout information and try again.';

    if (firstInvalidField) setCurrentStep(fieldSteps[firstInvalidField] ?? 1);
    setSubmitError(message);
    toast.error(message);
  };

  const onSubmit = async (data: CheckoutFormData) => {
    if (submitLockRef.current) return;
    if (!isAuthenticated || role !== 'customer' || !user?.id) {
      toast.error('Please sign in with a customer account before placing your order.');
      navigate(`/login?redirect=${encodeURIComponent('/checkout')}`, { replace: true });
      return;
    }

    if (!selectedSchedule) {
      setValue('pickupScheduleId', '', { shouldValidate: true });
      setCurrentStep(2);
      const message = 'That pickup time is no longer available. Please choose another slot.';
      setSubmitError(message);
      toast.error(message);
      return;
    }

    submitLockRef.current = true;
    setSubmitting(true);
    setSubmitError(null);
    try {
      const orderId = `ORD-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      const schedule = selectedSchedule;
      // Keep item prices undiscounted; the order summary applies the promotion once.
      const orderItems = items.map(item => ({
        productId: item.productId,
        productName: item.product?.productName || 'Cake',
        quantity: item.quantity,
        unitPriceAtOrder: item.product?.price || 0,
        lineTotal: item.subtotalCalculation,
        imageReference: item.product?.imageReference,
      }));
      const order: StoredOrder = {
        orderId,
        customerId: user.id,
        orderDate: new Date().toISOString(),
        totalAmount: total,
        discountAmount: promoValidated ? discount : 0,
        promoCode: promoValidated ? promoCode : undefined,
        statusName: 'Pending',
        paymentMethod: data.paymentMethod,
        paymentStatus: 'Pending',
        customerName: `${data.firstName} ${data.lastName}`,
        pickupDate: schedule.preferredDate,
        pickupTime: schedule.preferredTime,
        itemCount,
        remarks: data.remarks || '',
        items: orderItems,
        customer: {
          firstName: data.firstName,
          lastName: data.lastName,
          email: data.email,
          contactNumber: data.phone,
          address: `${data.address}, ${data.city}, ${data.province} ${data.zipCode}`,
        },
        pickupSchedule: schedule,
        statusHistory: [
          { status: 'Pending', date: new Date().toISOString(), note: 'Order placed' },
        ],
      };
      await saveStoredOrder(order);
      orderPlacedRef.current = true;
      clearCart();
      clearDraft(); // Clear draft on successful order
      navigate(`/order-success/${orderId}?new=true`);
    } catch (error) {
      console.error('Checkout failed:', error);
      const message = error instanceof Error ? error.message : 'Could not place your order. Please try again.';
      setSubmitError(message);
      toast.error(message);
    } finally {
      submitLockRef.current = false;
      setSubmitting(false);
    }
  };

  const nextStep = async () => {
    if (currentStep < 4) {
      const stepFields = {
        1: ['email', 'phone'],
        2: ['pickupScheduleId'],
        3: ['firstName', 'lastName', 'address', 'city', 'province', 'zipCode', 'paymentMethod', 'terms'],
      };
      const fieldsToValidate = stepFields[currentStep as keyof typeof stepFields] as Array<keyof CheckoutFormData>;
      if (await trigger(fieldsToValidate)) {
        setCurrentStep(currentStep + 1);
      }
    }
  };

  const goToStep = (step: number) => {
    if (step < currentStep) {
      setCurrentStep(step);
    } else if (step === currentStep + 1) {
      void nextStep();
    }
  };

  return (
    <div className="min-h-screen bg-warm-50">
      {/* Progress Header */}
      <div className="bg-white border-b border-border sticky top-0 z-10">
        <div className="container-page py-4">
          <h1 className="text-display-md font-display font-medium text-charcoal-900 mb-6">Checkout</h1>

          {/* Progress Steps */}
          <div className="flex items-center justify-between">
            {steps.map((step, index) => (
              <React.Fragment key={step.id}>
                <div className="flex flex-col items-center">
                  <div
                    className={clsx(
                      'w-10 h-10 rounded-full flex items-center justify-center font-medium text-body-sm transition-all',
                      currentStep > step.id ? 'bg-primary text-white' :
                      currentStep === step.id ? 'bg-primary text-white ring-4 ring-primary/20' :
                      'bg-charcoal-100 text-charcoal-400'
                    )}
                  >
                    {currentStep > step.id ? <Check className="w-5 h-5" /> : step.icon}
                  </div>
                  <span className={clsx('text-caption mt-2', currentStep >= step.id ? 'font-medium text-charcoal-900' : 'text-text-muted')}>
                    {step.label}
                  </span>
                </div>
                {index < steps.length - 1 && (
                  <div
                    className={clsx(
                      'hidden md:block w-20 h-1 mx-2',
                      currentStep > step.id ? 'bg-primary' : 'bg-charcoal-100'
                    )}
                  />
                )}
              </React.Fragment>
            ))}
          </div>

          {/* Draft Resume Indicator */}
          {draftState.draft && currentStep === 1 && (
            <div className="mt-4 p-3 bg-warm-50 border border-warm-200 rounded-lg flex items-center justify-between">
              <div className="flex items-center gap-2">
                <svg className="w-5 h-5 text-warm-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
                <span className="text-body-sm text-warm-700">You have a saved draft from your previous session.</span>
              </div>
              <Button variant="ghost" size="sm" onClick={() => clearDraft()}>
                Discard Draft
              </Button>
            </div>
          )}
        </div>
      </div>

      <div className="container-page py-8">
        <FormLayout onSubmit={handleSubmit(onSubmit, onInvalidSubmit)}>
          {submitError && (
            <Alert variant="error" role="alert" className="mb-4">
              {submitError}
            </Alert>
          )}

          {/* Step 1: Contact Info */}
          {currentStep === 1 && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 animate-fade-in">
              <div className="lg:col-span-2 space-y-6">
                <FormSection title="Contact Information" description="We'll send order confirmation and updates to this email.">
                  <div className="grid sm:grid-cols-2 gap-4">
                    <FormInput
                      control={control}
                      name="email"
                      label="Email Address"
                      type="email"
                      placeholder="you@example.com"
                      leftIcon={<svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>}
                    />
                    <FormInput
                      control={control}
                      name="phone"
                      label="Phone Number"
                      type="tel"
                      placeholder="+63 9XX XXX XXXX"
                      leftIcon={<svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" /></svg>}
                    />
                  </div>
                </FormSection>
              </div>

              {/* Order Summary Sidebar */}
              <div className="lg:col-span-1">
                <OrderSummarySidebar items={items} itemCount={itemCount} subtotal={subtotal} discount={discount} promoCode={promoCode} promoDetails={promoDetails} total={total} />
              </div>
            </div>
          )}

          {/* Step 2: Pickup Schedule */}
          {currentStep === 2 && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 animate-fade-in">
              <div className="lg:col-span-2 space-y-6">
                <FormSection title="Pickup Schedule" description="Select your preferred pickup date and time. Pickup is free at our bakery.">
                  {pickupSchedulesLoading ? (
                    <div role="status" className="py-10 text-center text-body text-text-muted">
                      Loading available pickup times…
                    </div>
                  ) : pickupSchedulesError ? (
                    <Alert variant="error" className="flex items-center justify-between gap-3">
                      <span>We couldn’t load pickup times from the bakery. {pickupSchedulesError}</span>
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => { void refreshSchedules().catch(() => undefined); }}
                      >
                        Retry
                      </Button>
                    </Alert>
                  ) : availableSchedules.length === 0 ? (
                    <EmptyState
                      illustration="custom"
                      icon={<Clock className="w-12 h-12 text-charcoal-200" />}
                      title="No pickup slots available"
                      description="Please check back later for available pickup times."
                    />
                  ) : (
                    <div className="space-y-3" role="radiogroup" aria-label="Pickup schedule">
                      {availableSchedules.map(schedule => (
                        <PickupScheduleOption
                          key={schedule.pickupScheduleId}
                          schedule={schedule}
                          selected={pickupScheduleId === schedule.pickupScheduleId}
                          onSelect={() => setValue('pickupScheduleId', schedule.pickupScheduleId)}
                          register={register('pickupScheduleId')}
                        />
                      ))}
                    </div>
                  )}

                  {errors.pickupScheduleId && (
                    <Alert variant="error" className="text-body-sm">
                      Please select a pickup schedule
                    </Alert>
                  )}
                </FormSection>

                {selectedSchedule && (
                  <Card className="bg-primary-light border-primary/50 p-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg bg-primary/20 flex items-center justify-center">
                        <Clock className="w-5 h-5 text-primary" />
                      </div>
                      <div>
                        <p className="font-medium text-primary">Selected: {formatDate(selectedSchedule.preferredDate)} at {formatTime(selectedSchedule.preferredTime)}</p>
                        <p className="text-body-sm text-text-muted">Please arrive within your 1-hour window</p>
                      </div>
                    </div>
                  </Card>
                )}
              </div>

              <div className="lg:col-span-1">
                <OrderSummarySidebar items={items} itemCount={itemCount} subtotal={subtotal} discount={discount} promoCode={promoCode} promoDetails={promoDetails} total={total} />
              </div>
            </div>
          )}

          {/* Step 3: Billing Address */}
          {currentStep === 3 && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 animate-fade-in">
              <div className="lg:col-span-2 space-y-6">
                <FormSection title="Billing Address" description="Address for receipt and order records.">
                  <div className="grid sm:grid-cols-2 gap-4">
                    <FormInput control={control} name="firstName" label="First Name" placeholder="Juan" />
                    <FormInput control={control} name="lastName" label="Last Name" placeholder="Dela Cruz" />
                  </div>
                  <FormInput control={control} name="address" label="Street Address" placeholder="123 Main Street, Barangay" />
                  <div className="grid sm:grid-cols-3 gap-4">
                    <FormSelect
                      control={control}
                      name="city"
                      label="City / Municipality"
                      options={camarinesSurCities.map(city => ({ value: city, label: city }))}
                      placeholder="Select city or municipality"
                    />
                    <FormSelect
                      control={control}
                      name="province"
                      label="Province"
                      options={provinces.map(p => ({ value: p, label: p }))}
                      placeholder="Select province"
                    />
                    <FormInput control={control} name="zipCode" label="ZIP Code" placeholder="1100" type="text" />
                  </div>
                </FormSection>

                <FormSection title="Order Notes (Optional)" description="Special instructions for your order.">
                  <FormTextarea
                    control={control}
                    name="remarks"
                    label=""
                    placeholder="e.g., Please write 'Happy Birthday Maria' on the cake box, or any dietary notes..."
                    rows={3}
                  />
                </FormSection>

                <FormSection title="Payment Method" description="No payment is processed during this mock checkout.">
                  <FormSelect
                    control={control}
                    name="paymentMethod"
                    label="Choose a payment method"
                    options={[
                      { value: 'Cash on Pickup', label: 'Cash on Pickup' },
                      { value: 'GCash', label: 'GCash (mock)' },
                      { value: 'Bank Transfer', label: 'Bank Transfer (mock)' },
                    ]}
                  />
                </FormSection>

                <FormSection title="Terms & Conditions">
                  <FormSwitch
                    control={control}
                    name="terms"
                    label="I agree to the Terms of Service and Privacy Policy"
                    description="By placing this order, you confirm that all information is accurate and you accept our policies."
                  />
                </FormSection>
              </div>

              <div className="lg:col-span-1">
                <OrderSummarySidebar items={items} itemCount={itemCount} subtotal={subtotal} discount={discount} promoCode={promoCode} promoDetails={promoDetails} total={total} />
              </div>
            </div>
          )}

          {/* Step 4: Review Order */}
          {currentStep === 4 && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 animate-fade-in">
              <div className="lg:col-span-2 space-y-6">
                <ReviewSection
                  title="Contact Information"
                  content={
                    <>
                      <p>{watch('email')}</p>
                      <p>{watch('phone')}</p>
                    </>
                  }
                  editHref="#"
                  onEdit={() => goToStep(1)}
                />

                <ReviewSection
                  title="Pickup Schedule"
                  content={
                    selectedSchedule ? (
                      <p>{formatDate(selectedSchedule.preferredDate)} at {formatTime(selectedSchedule.preferredTime)}</p>
                    ) : (
                      <p className="text-text-muted">Not selected</p>
                    )
                  }
                  editHref="#"
                  onEdit={() => goToStep(2)}
                />

                <ReviewSection
                  title="Billing Address"
                  content={
                    <>
                      <p>{watch('firstName')} {watch('lastName')}</p>
                      <p>{watch('address')}</p>
                      <p>{watch('city')}, {watch('province')} {watch('zipCode')}</p>
                    </>
                  }
                  editHref="#"
                  onEdit={() => goToStep(3)}
                />

                <ReviewSection
                  title="Payment Method"
                  content={<p>{watch('paymentMethod')}</p>}
                  editHref="#"
                  onEdit={() => goToStep(3)}
                />

                <ReviewSection
                  title="Order Notes"
                  content={
                    <p>{watch('remarks') || <span className="text-text-muted">No special instructions</span>}</p>
                  }
                  editHref="#"
                  onEdit={() => goToStep(3)}
                />

                {/* Order Items */}
                <Card>
                  <div className="p-6 border-b border-border">
                    <h3 className="text-heading-md font-medium text-charcoal-900">Order Items ({itemCount})</h3>
                  </div>
                  <div className="divide-y divide-border">
                    {items.map(item => (
                      <div key={item.cartItemId} className="p-4 flex gap-4">
                        <div className="w-16 h-16 rounded-lg overflow-hidden bg-warm-50 flex-shrink-0">
                          <img src={item.product?.imageReference || '/placeholder-cake.svg'} alt="" className={cn('w-full h-full', getProductImageFitClass(item.product?.categoryId))} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-charcoal-900 truncate">{item.product?.productName}</p>
                          <p className="text-body-sm text-text-muted">Qty: {item.quantity}</p>
                        </div>
                        <p className="font-semibold text-primary">{formatCurrency(item.subtotalCalculation)}</p>
                      </div>
                    ))}
                  </div>
                </Card>
              </div>

              <div className="lg:col-span-1">
                <OrderSummarySidebar
                  items={items}
                  itemCount={itemCount}
                  subtotal={subtotal}
                  discount={discount}
                  promoCode={promoCode}
                  total={total}
                  showDetails={true}
                />

                <FormActions
                  submitText="Place Order"
                  submitting={submitting}
                  variant="primary"
                  cancelText="Back"
                  onCancel={() => goToStep(3)}
                >
                  <div className="w-full">
                    <p className="text-caption text-text-muted text-center">
                      By placing your order, you agree to the CorecesCake terms and pickup/delivery policy.
                    </p>
                  </div>
                </FormActions>
              </div>
            </div>
          )}

          {/* Navigation Buttons (for steps 1-3) */}
          {currentStep < 4 && (
            <div className="flex justify-between pt-6 border-t border-border mt-8">
              <Button
                type="button"
                variant="outline"
                onClick={() => goToStep(currentStep - 1)}
                disabled={currentStep === 1}
              >
                Back
              </Button>
              <Button
                type="button"
                className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap leading-none"
                rightIcon={<ChevronRight className="w-5 h-5 shrink-0" />}
                onClick={nextStep}
                disabled={submitting}
              >
                {currentStep === 3 ? 'Review Order' : 'Continue'}
              </Button>
            </div>
          )}
        </FormLayout>
      </div>
    </div>
  );
}

// -----------------------------------------------------------------------------
// Pickup Schedule Option
// -----------------------------------------------------------------------------

function PickupScheduleOption({ schedule, selected, onSelect, register }: {
  schedule: any;
  selected: boolean;
  onSelect: () => void;
  register: any;
}) {
  return (
    <label
      className={cn(
        'relative p-4 rounded-xl border-2 transition-all cursor-pointer',
        selected ? 'border-primary bg-primary-light' : 'border-border hover:border-warm-300'
      )}
    >
      <input
        type="radio"
        {...register}
        value={schedule.pickupScheduleId}
        onChange={onSelect}
        className="sr-only"
      />
      <div className="flex items-center gap-4">
        <div className={cn(
          'w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0',
          selected ? 'bg-primary text-white' : 'bg-charcoal-100 text-charcoal-400'
        )}>
          <Clock className="w-5 h-5" />
        </div>
        <div className="flex-1">
          <div className="flex items-center gap-2">
            <span className="font-medium text-charcoal-900">{formatDate(schedule.preferredDate)}</span>
            <Badge variant="success" size="sm">Available</Badge>
          </div>
          <p className="text-body-sm text-text-muted">{formatTime(schedule.preferredTime)} • {schedule.notes}</p>
        </div>
        {selected && <Check className="w-5 h-5 text-primary" />}
      </div>
    </label>
  );
}

// -----------------------------------------------------------------------------
// Review Section
// -----------------------------------------------------------------------------

function ReviewSection({ title, content, onEdit }: {
  title: string;
  content: React.ReactNode;
  editHref: string;
  onEdit: () => void;
}) {
  return (
    <Card>
      <div className="p-4 flex items-start justify-between gap-4">
        <div className="flex-1">
          <p className="text-caption text-text-muted uppercase tracking-wider">{title}</p>
          <div className="mt-1">{content}</div>
        </div>
        <Button type="button" variant="ghost" size="sm" onClick={onEdit}>
          Edit
        </Button>
      </div>
    </Card>
  );
}

// -----------------------------------------------------------------------------
// Order Summary Sidebar
// -----------------------------------------------------------------------------

function OrderSummarySidebar({ items, itemCount, subtotal, discount, promoCode, promoDetails, total, showDetails = false }: {
  items: any[];
  itemCount: number;
  subtotal: number;
  discount: number;
  promoCode?: string;
  promoDetails?: { name: string; type: string } | null;
  total: number;
  showDetails?: boolean;
}) {
  const displayPromoName = promoDetails?.name || promoCode;
  const isFreePickup = promoDetails?.type === 'free_pickup';

  return (
    <Card className={clsx(showDetails ? 'relative' : 'sticky top-24', 'space-y-4')}>
      <div className="p-6 border-b border-border">
        <h3 className="text-heading-lg font-medium text-charcoal-900">Order Summary</h3>
      </div>

      <div className="p-6 space-y-4">
        <div className="flex justify-between text-body">
          <span className="text-text-secondary">Subtotal ({itemCount} items)</span>
          <span className="font-medium text-charcoal-900">{formatCurrency(subtotal)}</span>
        </div>

        {discount > 0 && (
          <div className="flex justify-between text-body text-sage-600">
            <span>Discount ({displayPromoName})</span>
            <span className="font-medium">{isFreePickup ? 'Free Pickup' : `-${formatCurrency(discount)}`}</span>
          </div>
        )}

        <div className="flex justify-between text-body">
          <span className="text-text-secondary">Pickup Fee</span>
          <span className="font-medium text-charcoal-900 text-sage-600">{isFreePickup ? 'Free (Promo)' : 'Free'}</span>
        </div>

        <div className="pt-3 border-t border-border flex justify-between text-heading-sm font-semibold">
          <span>Total</span>
          <span className="text-primary">{formatCurrency(total)}</span>
        </div>

        {showDetails && (
          <>
            <Alert
              variant="info"
              className="text-body-sm"
              icon={<Truck className="w-5 h-5 text-sage-600" />}
            >
              Free bakery pickup
            </Alert>

            <Alert
              variant="info"
              className="text-body-sm"
              icon={<Shield className="w-5 h-5 text-sage-600" />}
            >
              Quality guaranteed or full refund
            </Alert>
          </>
        )}
      </div>
    </Card>
  );
}