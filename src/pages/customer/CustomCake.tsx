// ============================================================================
// CorecesCake Bakery - Custom Cake Order Page
// ============================================================================

import React, { useRef, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Heart,
  Star,
  AlertCircle,
  CheckCircle2,
  Loader2,
  Sparkles,
  Calendar,
  Clock,
  DollarSign,
  MessageSquare,
  Upload,
  Calculator,
} from 'lucide-react';
import { Button, Input, Textarea, Badge, Card, Checkbox } from '@/components/ui';
import { FormSelect } from '@/components/forms';
import { formatCurrency } from '@/lib/utils';
import { useAuth } from '@/context';
import { toast } from '@/context';
import { customCakeSchema, type CustomCakeFormData } from '@/types/forms';
import type { CustomRequest } from '@/types';
import { saveStoredCustomRequest } from '@/utils/customCakeStore';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  CUSTOM_CAKE_OCCASIONS,
  CUSTOM_CAKE_SIZES,
  CUSTOM_CAKE_FLAVORS,
  CUSTOM_CAKE_FROSTINGS,
  CUSTOM_CAKE_DESIGNS,
  CUSTOM_CAKE_DECORATIONS,
  type CustomCakeOption
} from '@/constants/config';

// -----------------------------------------------------------------------------
// Helper Functions
// -----------------------------------------------------------------------------

function formatTimeSlot(slot: string): string {
  const [start, end] = slot.split('-');
  const formatTime = (time: string) => {
    const [hours, minutes] = time.split(':');
    const hour = parseInt(hours, 10);
    const ampm = hour >= 12 ? 'PM' : 'AM';
    const hour12 = hour % 12 || 12;
    return `${hour12}:${minutes} ${ampm}`;
  };
  return `${formatTime(start)} - ${formatTime(end)}`;
}

function formatDate(dateStr: string): string {
  return new Date(`${dateStr}T00:00:00`).toLocaleDateString('en-PH', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

const PICKUP_TIME_SLOTS = [
  '08:00-09:00', '09:00-10:00', '10:00-11:00', '11:00-12:00',
  '12:00-13:00', '13:00-14:00', '14:00-15:00', '15:00-16:00',
  '16:00-17:00', '17:00-18:00',
];

function getMinimumPickupDate(): string {
  const earliestPickup = new Date(Date.now() + 48 * 60 * 60 * 1000);

  for (let offset = 0; offset < 3; offset += 1) {
    const date = new Date(
      earliestPickup.getFullYear(),
      earliestPickup.getMonth(),
      earliestPickup.getDate() + offset
    );
    for (const slot of PICKUP_TIME_SLOTS) {
      const [hours, minutes] = slot.split('-')[0].split(':').map(Number);
      const pickupAt = new Date(date.getFullYear(), date.getMonth(), date.getDate(), hours, minutes);
      if (pickupAt >= earliestPickup) {
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        return `${date.getFullYear()}-${month}-${day}`;
      }
    }
  }

  throw new Error('Unable to calculate the earliest available pickup date.');
}

async function optimizeReferenceImage(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file);
  try {
    const maxDimension = 1200;
    const scale = Math.min(1, maxDimension / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('Image processing is unavailable in this browser.');
    }
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/jpeg', 0.72);
  } finally {
    bitmap.close();
  }
}

// -----------------------------------------------------------------------------
// Constants & Data
// -----------------------------------------------------------------------------

const CAKE_FILLINGS: CustomCakeOption[] = [
  { value: 'none', label: 'No Filling', description: 'Single flavor throughout' },
  { value: 'chocolate-ganache', label: 'Chocolate Ganache', description: 'Silky dark chocolate' },
  { value: 'vanilla-custard', label: 'Vanilla Custard', description: 'Classic pastry cream' },
  { value: 'cream-cheese', label: 'Cream Cheese', description: 'Tangy cream cheese frosting' },
  { value: 'fruit-preserves', label: 'Fruit Preserves', description: 'Seasonal fruit jam' },
  { value: 'caramel', label: 'Salted Caramel', description: 'Rich caramel sauce' },
  { value: 'coffee-buttercream', label: 'Coffee Buttercream', description: 'Espresso-infused buttercream' },
  { value: 'mousse', label: 'Chocolate Mousse', description: 'Light and airy chocolate mousse' },
];

const CAKE_SHAPES: CustomCakeOption[] = [
  { value: 'round', label: 'Round' },
  { value: 'square', label: 'Square' },
  { value: 'heart', label: 'Heart' },
  { value: 'rectangle', label: 'Rectangle' },
  { value: 'other', label: 'Other' },
];

const DIETARY_OPTIONS: CustomCakeOption[] = [
  { value: 'gluten-free', label: 'Gluten-Free' },
  { value: 'dairy-free', label: 'Dairy-Free' },
  { value: 'nut-free', label: 'Nut-Free' },
  { value: 'egg-free', label: 'Egg-Free' },
  { value: 'vegan', label: 'Vegan' },
  { value: 'keto', label: 'Keto-Friendly' },
  { value: 'sugar-free', label: 'Sugar-Free' },
];

const ALLERGEN_OPTIONS: CustomCakeOption[] = [
  { value: 'nuts', label: 'Contains Nuts' },
  { value: 'dairy', label: 'Contains Dairy' },
  { value: 'eggs', label: 'Contains Eggs' },
  { value: 'gluten', label: 'Contains Gluten' },
  { value: 'soy', label: 'Contains Soy' },
];

// -----------------------------------------------------------------------------
// Form Steps
// -----------------------------------------------------------------------------

type FormStep = 'details' | 'design' | 'contact' | 'review';

const STEP_FIELDS: Record<FormStep, (keyof CustomCakeFormData)[]> = {
  details: ['occasion', 'flavor', 'filling', 'frosting', 'size', 'cakeShape', 'customSize', 'servings', 'budget'],
  design: [
    'designStyle', 'designDescription', 'decorations', 'preferredColors', 'cakeMessage',
    'referenceImages', 'dietaryRequirements', 'allergens', 'pickupDate', 'pickupTime',
    'fulfillmentMethod', 'deliveryAddress',
  ],
  contact: ['contactName', 'contactEmail', 'contactPhone'],
  review: [],
};

const STEPS: { id: FormStep; label: string; icon: React.ReactNode; description: string }[] = [
  {
    id: 'details',
    label: 'Cake Details',
    icon: <Sparkles className="w-5 h-5" />,
    description: 'Flavor, size, and basic specifications',
  },
  {
    id: 'design',
    label: 'Design & Dietary',
    icon: <Heart className="w-5 h-5" />,
    description: 'Visual design, dietary needs, allergens',
  },
  {
    id: 'contact',
    label: 'Contact Info',
    icon: <MessageSquare className="w-5 h-5" />,
    description: 'Your details for the quote',
  },
  {
    id: 'review',
    label: 'Review & Submit',
    icon: <CheckCircle2 className="w-5 h-5" />,
    description: 'Final review before submission',
  },
];

// -----------------------------------------------------------------------------
// Custom Cake Page
// -----------------------------------------------------------------------------

export function CustomCake() {
  const navigate = useNavigate();
  const { isAuthenticated, role, user } = useAuth();
  const [currentStep, setCurrentStep] = useState<FormStep>('details');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [uploadedImages, setUploadedImages] = useState<string[]>([]);
  const [submittedRequestId, setSubmittedRequestId] = useState<string | null>(null);
  const submitRequested = useRef(false);
  const submissionInProgress = useRef(false);

  const form = useForm<CustomCakeFormData>({
    resolver: zodResolver(customCakeSchema),
    defaultValues: {
      occasion: '',
      theme: '',
      flavor: 'chocolate',
      filling: 'none',
      frosting: 'buttercream',
      size: '8-inch',
      cakeShape: 'round',
      customSize: '',
      servings: 12,
      designStyle: 'simple',
      designDescription: '',
      decorations: [],
      preferredColors: '',
      cakeMessage: '',
      referenceImages: [],
      dietaryRequirements: [],
      allergens: [],
      pickupDate: '',
      pickupTime: '10:00-11:00',
      fulfillmentMethod: 'pickup',
      deliveryAddress: '',
      budget: 5000,
      contactName: user?.name || '',
      contactEmail: user?.email || '',
      contactPhone: '',
    },
    mode: 'onChange',
  });

  const watchedValues = form.watch();
  const { size, flavor, frosting, dietaryRequirements } = watchedValues;

  // Calculate estimated price
  const basePrice = CUSTOM_CAKE_SIZES.find(s => s.value === size)?.price;
  const fillingCost = watchedValues.filling !== 'none' ? 300 : 0;
  const frostingCost = CUSTOM_CAKE_FROSTINGS.find(option => option.value === frosting)?.price || 0;
  const flavorCost = CUSTOM_CAKE_FLAVORS.find(option => option.value === flavor)?.price || 0;
  const designCost = CUSTOM_CAKE_DESIGNS.find(option => option.value === watchedValues.designStyle)?.price || 0;
  const decorationsCost = (watchedValues.decorations || []).reduce(
    (total, decoration) => total + (CUSTOM_CAKE_DECORATIONS.find(option => option.value === decoration)?.price || 0),
    0
  );
  const dietaryCost = dietaryRequirements?.includes('gluten-free') ? 500 :
                     dietaryRequirements?.includes('vegan') ? 600 :
                     dietaryRequirements?.includes('keto') ? 800 : 0;
  const estimatedPrice = basePrice === undefined
    ? null
    : Math.min(5000, basePrice + fillingCost + frostingCost + flavorCost + designCost + decorationsCost + dietaryCost);

  const nextStep = async () => {
    if (!(await form.trigger(STEP_FIELDS[currentStep]))) {
      return;
    }
    const stepIndex = STEPS.findIndex(s => s.id === currentStep);
    if (stepIndex < STEPS.length - 1) {
      setCurrentStep(STEPS[stepIndex + 1].id);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const prevStep = () => {
    const stepIndex = STEPS.findIndex(s => s.id === currentStep);
    if (stepIndex > 0) {
      setCurrentStep(STEPS[stepIndex - 1].id);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const input = e.currentTarget;
    const files = Array.from(input.files || []);
    input.value = '';
    if (files.length === 0) return;

    const validFiles = files.filter(file =>
      ['image/jpeg', 'image/png', 'image/webp'].includes(file.type) && file.size <= 5 * 1024 * 1024
    );
    if (validFiles.length !== files.length) {
      toast.warning('Some files were skipped. Choose JPG, PNG, or WebP images under 5MB.');
    }

    const currentImages = form.getValues('referenceImages') || [];
    const availableSlots = Math.max(0, 5 - currentImages.length);
    if (validFiles.length > availableSlots) {
      toast.warning(`You can upload up to 5 images. Only ${availableSlots} more can be added.`);
    }
    const filesToProcess = validFiles.slice(0, availableSlots);
    if (filesToProcess.length === 0) return;

    try {
      const optimizedImages = await Promise.all(filesToProcess.map(optimizeReferenceImage));
      const nextImages = [...(form.getValues('referenceImages') || [])];
      for (const image of optimizedImages) {
        if (nextImages.length >= 5) {
          toast.warning('You can upload a maximum of 5 reference images.');
          break;
        }
        if (nextImages.reduce((total, current) => total + current.length, image.length) > 1_800_000) {
          toast.warning('The reference images are too large to save together. Remove an image and try again.');
          break;
        }
        nextImages.push(image);
      }
      setUploadedImages(nextImages);
      form.setValue('referenceImages', nextImages, { shouldDirty: true, shouldValidate: true });
    } catch (error) {
      console.error('Failed to process custom cake reference images', error);
      toast.error('Could not process reference images', 'Please choose different JPG, PNG, or WebP files and try again.');
    }
  };

  const removeImage = (index: number) => {
    const nextImages = (form.getValues('referenceImages') || []).filter((_, i) => i !== index);
    setUploadedImages(nextImages);
    form.setValue('referenceImages', nextImages, { shouldDirty: true, shouldValidate: true });
  };

  const onSubmit = async (data: CustomCakeFormData) => {
    if (currentStep !== 'review' || !submitRequested.current || submissionInProgress.current) {
      submitRequested.current = false;
      return;
    }
    submitRequested.current = false;

    if (!isAuthenticated || role !== 'customer' || !user?.id) {
      toast.error('Please log in to submit a custom cake request');
      navigate(`/login?redirect=${encodeURIComponent('/custom-cake')}`);
      return;
    }

    submissionInProgress.current = true;
    setIsSubmitting(true);
    try {
      const requestId = `CR-${crypto.randomUUID().toUpperCase()}`;
      const occasionLabel = CUSTOM_CAKE_OCCASIONS.find(option => option.value === data.occasion)?.label || data.occasion;
      const flavorLabel = CUSTOM_CAKE_FLAVORS.find(option => option.value === data.flavor)?.label || data.flavor;
      const fillingLabel = CAKE_FILLINGS.find(option => option.value === data.filling)?.label;
      const frostingLabel = CUSTOM_CAKE_FROSTINGS.find(option => option.value === data.frosting)?.label || data.frosting;
      const sizeLabel = data.size === 'custom'
        ? data.customSize
        : CUSTOM_CAKE_SIZES.find(option => option.value === data.size)?.label || data.size;
      const designLabel = CUSTOM_CAKE_DESIGNS.find(option => option.value === data.designStyle)?.label || data.designStyle;
      const decorationLabels = (data.decorations || [])
        .map(value => CUSTOM_CAKE_DECORATIONS.find(option => option.value === value)?.label || value);
      const request: CustomRequest = {
        requestId,
        customerId: user.id,
        customerName: data.contactName,
        customerEmail: data.contactEmail,
        customerPhone: data.contactPhone,
        occasion: occasionLabel,
        description: [
          data.theme ? `Theme: ${data.theme}` : '',
          `Flavor: ${flavorLabel}`,
          fillingLabel && data.filling !== 'none' ? `Filling: ${fillingLabel}` : '',
          `Frosting: ${frostingLabel}`,
          `Size: ${sizeLabel}`,
          `Shape: ${CAKE_SHAPES.find(option => option.value === data.cakeShape)?.label || data.cakeShape}`,
          `Servings: ${data.servings}`,
          `Design style: ${designLabel}`,
          decorationLabels.length ? `Decorations: ${decorationLabels.join(', ')}` : '',
          data.preferredColors ? `Preferred colors: ${data.preferredColors}` : '',
          data.cakeMessage ? `Cake message: ${data.cakeMessage}` : '',
          data.designDescription ? `Design: ${data.designDescription}` : '',
          data.dietaryRequirements?.length
            ? `Dietary: ${data.dietaryRequirements.map(value => DIETARY_OPTIONS.find(option => option.value === value)?.label || value).join(', ')}`
            : '',
          data.allergens?.length
            ? `Allergens to avoid: ${data.allergens.map(value => ALLERGEN_OPTIONS.find(option => option.value === value)?.label || value).join(', ')}`
            : '',
          `Fulfillment: ${data.fulfillmentMethod}`,
          `Preferred time: ${formatTimeSlot(data.pickupTime)}`,
          data.fulfillmentMethod === 'delivery' ? `Delivery address: ${data.deliveryAddress}` : '',
        ].filter(Boolean).join('\n'),
        preferredDate: data.pickupDate,
        budgetMin: data.budget,
        budgetMax: data.budget,
        flavorPreferences: [flavorLabel, data.filling === 'none' ? '' : fillingLabel || data.filling]
          .filter((value): value is string => !!value),
        designReferences: data.referenceImages || [],
        status: 'submitted',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      await saveStoredCustomRequest(request);

      toast.success('Custom cake request submitted!', `Your request (${requestId}) has been received. Our team will contact you within 24 hours with a quote.`);
      setSubmittedRequestId(requestId);
    } catch (error) {
      console.error('Failed to save custom cake request', error);
      const storageFull = error instanceof DOMException && error.name === 'QuotaExceededError';
      toast.error(
        'Failed to submit request',
        storageFull
          ? 'Browser storage is full. Remove one or more reference images and try again.'
          : 'Your request could not be saved. Please try again or contact us directly.'
      );
    } finally {
      submissionInProgress.current = false;
      setIsSubmitting(false);
    }
  };

  const isLastStep = currentStep === 'review';
  const isFirstStep = currentStep === 'details';

  if (submittedRequestId) {
    return (
      <section className="min-h-screen bg-warm-50 flex items-center justify-center px-4 py-12" aria-labelledby="request-received-title">
        <Card padding="lg" className="w-full max-w-xl text-center">
          <CheckCircle2 className="w-16 h-16 text-success mx-auto mb-4" />
          <h1 id="request-received-title" className="text-display-sm font-display font-medium text-charcoal-900 mb-3">
            Request received!
          </h1>
          <p className="text-body text-text-muted mb-5">
            Our team will review your cake details and contact you with a quote.
          </p>
          <p className="inline-block rounded-lg bg-charcoal-50 px-4 py-3 text-body-sm text-charcoal-700 mb-6">
            Request ID: <strong>{submittedRequestId}</strong>
          </p>
          <div>
            <Button onClick={() => navigate('/')} size="lg">Back to Home</Button>
          </div>
        </Card>
      </section>
    );
  }

  return (
    <div className="min-h-screen bg-warm-50">
      {/* Progress Header */}
      <div className="bg-white border-b border-border sticky top-0 z-10">
        <div className="container-page">
          <div className="flex items-center justify-between py-4">
            <Link to="/" className="flex items-center gap-2 text-primary hover:opacity-80 transition-opacity">
              <ArrowLeft className="w-5 h-5" />
              <span className="text-body-sm font-medium">Back to Home</span>
            </Link>

            <div className="hidden md:flex items-center">
              {STEPS.map((step, index) => {
                const stepIndex = STEPS.findIndex(s => s.id === currentStep);
                const isActive = index <= stepIndex;
                const isCompleted = index < stepIndex;

                return (
                  <React.Fragment key={step.id}>
                    <div className="flex items-center">
                      <div className={`
                        flex items-center justify-center w-10 h-10 rounded-full text-sm font-medium transition-all
                        ${isCompleted ? 'bg-primary text-white' : isActive ? 'bg-primary text-white' : 'bg-charcoal-100 text-charcoal-400'}
                      `}>
                        {isCompleted ? <CheckCircle2 className="w-5 h-5" /> : step.icon}
                      </div>
                      {index < STEPS.length - 1 && (
                        <div className={`
                          w-16 h-1 mx-2 transition-colors
                          ${isCompleted ? 'bg-primary' : 'bg-charcoal-100'}
                        `} />
                      )}
                    </div>
                  </React.Fragment>
                );
              })}
            </div>

            <div className="flex items-center gap-2">
              <Badge variant={isAuthenticated ? 'success' : 'warning'} className="gap-1">
                {isAuthenticated ? <CheckCircle2 className="w-3 h-3" /> : <AlertCircle className="w-3 h-3" />}
                {isAuthenticated ? 'Logged In' : 'Login Required'}
              </Badge>
            </div>
          </div>

          {/* Mobile Step Indicator */}
          <div className="md:hidden pb-4">
            <div className="flex items-center justify-between">
              {STEPS.map((step, index) => {
                const stepIndex = STEPS.findIndex(s => s.id === currentStep);
                const isActive = index <= stepIndex;
                const isCompleted = index < stepIndex;

                return (
                  <div key={step.id} className="flex flex-col items-center flex-1">
                    <div className={`
                      flex items-center justify-center w-10 h-10 rounded-full text-sm font-medium transition-all
                      ${isCompleted ? 'bg-primary text-white' : isActive ? 'bg-primary text-white' : 'bg-charcoal-100 text-charcoal-400'}
                    `}>
                      {isCompleted ? <CheckCircle2 className="w-5 h-5" /> : step.icon}
                    </div>
                    <span className={`text-caption mt-1 font-medium ${isActive ? 'text-primary' : 'text-text-muted'}`}>
                      {step.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      <div className="container-page py-8 pb-32 md:pb-8">
        {/* Step Header */}
        <div className="max-w-3xl mx-auto mb-8">
          <div className="text-center mb-6">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary-light text-primary text-body-sm font-medium mb-4">
              <Sparkles className="w-4 h-4" />
              Step {STEPS.findIndex(s => s.id === currentStep) + 1} of {STEPS.length}
            </div>
            <h1 className="text-display-md font-display font-medium text-charcoal-900 mb-2">
              {STEPS.find(s => s.id === currentStep)?.label}
            </h1>
            <p className="text-body text-text-muted">
              {STEPS.find(s => s.id === currentStep)?.description}
            </p>
          </div>
        </div>

        {/* Form Content */}
        <form
          onSubmit={(event) => {
            event.preventDefault();
            if (currentStep === 'review') {
              submitRequested.current = true;
              void form.handleSubmit(onSubmit)(event);
            }
          }}
          className="max-w-3xl mx-auto"
        >
          <div id="form-content" className="animate-fade-in">
            {/* Step 1: Cake Details */}
            {currentStep === 'details' && (
              <div className="space-y-6">
                <Card padding="lg">
                  <h3 className="text-heading-md font-medium text-charcoal-900 mb-6 flex items-center gap-2">
                    <Sparkles className="w-5 h-5 text-primary" />
                    Basic Cake Details
                  </h3>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <FormSelect
                        name="occasion"
                        control={form.control}
                        label="Occasion *"
                        placeholder="Select occasion"
                        options={CUSTOM_CAKE_OCCASIONS.map(o => ({ value: o.value, label: o.label }))}
                      />
                    </div>

                    <div>
                      <label className="label">Theme (Optional)</label>
                      <Input
                        {...form.register('theme')}
                        placeholder="e.g., Floral, Minimalist, Superhero, Vintage..."
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-6">
                    <div>
                      <FormSelect
                        name="flavor"
                        control={form.control}
                        label="Flavor *"
                        placeholder="Select flavor"
                        options={CUSTOM_CAKE_FLAVORS.map(f => ({ value: f.value, label: f.label }))}
                      />
                    </div>

                    <div>
                      <FormSelect
                        name="filling"
                        control={form.control}
                        label="Filling"
                        placeholder="Select filling"
                        options={CAKE_FILLINGS.map(f => ({ value: f.value, label: f.label }))}
                      />
                    </div>

                    <div>
                      <FormSelect
                        name="frosting"
                        control={form.control}
                        label="Frosting *"
                        placeholder="Select frosting"
                        options={CUSTOM_CAKE_FROSTINGS.map(f => ({ value: f.value, label: f.label }))}
                      />
                    </div>
                  </div>
                </Card>

                <Card padding="lg">
                  <h3 className="text-heading-md font-medium text-charcoal-900 mb-6 flex items-center gap-2">
                    <DollarSign className="w-5 h-5 text-primary" />
                    Size & Servings
                  </h3>

                  <div className="space-y-6">
                    <div>
                      <label className="label">Cake Size *</label>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                        {CUSTOM_CAKE_SIZES.map(s => {
                          const isSelected = form.watch('size') === s.value;

                          return (
                            <label
                              key={s.value}
                              className={`
                                relative cursor-pointer rounded-2xl border-2 p-4 pt-8 text-text-primary
                                transition-all duration-200 focus-within:ring-2 focus-within:ring-focus
                                focus-within:ring-offset-2 focus-within:ring-offset-surface
                                ${isSelected
                                  ? 'border-accent bg-primary-light ring-2 ring-accent ring-offset-2 ring-offset-surface shadow-card'
                                  : 'border-border bg-surface hover:border-accent/70 hover:bg-surface-hover'
                                }
                              `}
                            >
                              {isSelected && (
                                <CheckCircle2
                                  className="absolute right-3 top-3 h-5 w-5 text-accent"
                                  aria-hidden="true"
                                />
                              )}
                              <input
                                type="radio"
                                value={s.value}
                                {...form.register('size')}
                                className="sr-only"
                              />
                              <div className="text-center">
                                <div className="text-heading-sm font-medium text-text-primary">{s.label}</div>
                                <div className="text-body-sm text-text-secondary">{s.description}</div>
                                <div className="text-body font-semibold text-primary mt-1">
                                  {s.price ? formatCurrency(s.price) : 'Custom quote'}
                                </div>
                              </div>
                            </label>
                          );
                        })}
                      </div>
                      {form.formState.errors.size && (
                        <p className="text-error text-body-sm mt-1">{form.formState.errors.size.message}</p>
                      )}
                    </div>

                    {form.watch('size') === 'custom' && (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                          <label className="label">Custom Size Description *</label>
                          <Input
                            {...form.register('customSize')}
                            placeholder={'e.g., 3-tier: 12", 10", 8" diameter'}
                          />
                          {form.formState.errors.customSize && (
                            <p className="text-error text-body-sm mt-1">{form.formState.errors.customSize.message}</p>
                          )}
                        </div>
                      </div>
                    )}

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <FormSelect
                        name="cakeShape"
                        control={form.control}
                        label="Cake Shape *"
                        options={CAKE_SHAPES.map(shape => ({ value: shape.value, label: shape.label }))}
                      />
                      <div>
                        <label className="label">Estimated Servings *</label>
                        <Input
                          type="number"
                          {...form.register('servings', { valueAsNumber: true })}
                          min={1}
                          max={200}
                          placeholder="Number of servings"
                        />
                        {form.formState.errors.servings && (
                          <p className="text-error text-body-sm mt-1">{form.formState.errors.servings.message}</p>
                        )}
                      </div>
                    </div>

                    <div className="pt-4 border-t border-border">
                      <label className="label">Budget Range (Optional)</label>
                      <div className="relative">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted">₱</span>
                        <Input
                          type="number"
                          {...form.register('budget', {
                            setValueAs: value => value === '' ? undefined : Number(value),
                          })}
                          min={1000}
                          max={5000}
                          placeholder="e.g., 3000"
                          className="pl-8"
                        />
                      </div>
                      {form.formState.errors.budget && (
                        <p className="text-error text-body-sm mt-1">{form.formState.errors.budget.message}</p>
                      )}
                      <p className="text-body-sm text-text-muted mt-1">
                        This helps us suggest designs within your budget. Price range: ₱1,000 - ₱5,000.
                      </p>
                    </div>
                  </div>
                </Card>

                <Card padding="lg" className="bg-primary-light border-primary/20">
                  <h4 className="text-heading-sm font-medium text-primary mb-3 flex items-center gap-2">
                    <Calculator className="w-5 h-5" />
                    {estimatedPrice === null
                      ? 'Custom size quote provided after review'
                      : `Estimated Price: ${formatCurrency(estimatedPrice)}`}
                  </h4>
                  <p className="text-body-sm text-primary/80">
                    Estimate includes the selected size, flavor, filling, frosting, design, decorations, and dietary adjustments.
                    Our team will confirm the final quote after reviewing your request.
                  </p>
                </Card>
              </div>
            )}

            {/* Step 2: Design & Dietary */}
            {currentStep === 'design' && (
              <div className="space-y-6">
                <Card padding="lg">
                  <h3 className="text-heading-md font-medium text-charcoal-900 mb-6 flex items-center gap-2">
                    <Heart className="w-5 h-5 text-primary" />
                    Cake Design
                  </h3>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                    <FormSelect
                      name="designStyle"
                      control={form.control}
                      label="Design Style *"
                      options={CUSTOM_CAKE_DESIGNS.map(option => ({ value: option.value, label: option.label }))}
                    />
                    <Input
                      {...form.register('preferredColors')}
                      label="Preferred Colors"
                      placeholder="e.g., blush pink and ivory"
                    />
                    <Input
                      {...form.register('cakeMessage')}
                      label="Message on the Cake"
                      placeholder="e.g., Happy Birthday, Alex!"
                      maxLength={200}
                    />
                  </div>

                  <Textarea
                    {...form.register('designDescription')}
                    placeholder="Describe any specific design details or elements you'd like us to include..."
                    rows={5}
                    className="mb-6"
                  />
                  {form.formState.errors.designDescription && (
                    <p className="text-error text-body-sm mb-4">{form.formState.errors.designDescription.message}</p>
                  )}

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label className="label mb-3 flex items-center gap-2">
                        <Upload className="w-4 h-4" />
                        Reference Images (Max 5)
                      </label>
                      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3 mb-4">
                        {uploadedImages.map((image, index) => (
                          <div key={index} className="relative aspect-square rounded-lg overflow-hidden border border-border">
                            <img src={image} alt={`Reference ${index + 1}`} className="w-full h-full object-cover" />
                            <button
                              type="button"
                              onClick={() => removeImage(index)}
                              className="absolute top-1 right-1 w-6 h-6 rounded-full bg-red-500 text-white flex items-center justify-center hover:bg-red-600 transition-colors"
                              aria-label="Remove image"
                            >
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                              </svg>
                            </button>
                          </div>
                        ))}
                        {uploadedImages.length < 5 && (
                          <label className="relative aspect-square rounded-lg border-2 border-dashed border-charcoal-200 hover:border-primary/50 cursor-pointer transition-colors flex flex-col items-center justify-center p-4">
                            <input
                              type="file"
                              accept="image/jpeg,image/png,image/webp"
                              multiple
                              onChange={handleFileUpload}
                              className="absolute inset-0 opacity-0 cursor-pointer"
                            />
                            <Upload className="w-8 h-8 text-charcoal-300 mb-2" />
                            <span className="text-caption text-text-muted text-center">Add Image</span>
                          </label>
                        )}
                      </div>
                      <p className="text-caption text-text-muted">
                        Upload up to 5 reference images (max 5MB each). JPG, PNG, WebP supported.
                      </p>
                    </div>

                    <div>
                      <label className="label mb-3">Dietary Requirements</label>
                      <div className="grid grid-cols-2 gap-3">
                        {DIETARY_OPTIONS.map(opt => {
                          const checked = watchedValues.dietaryRequirements?.includes(opt.value) || false;
                          return (
                            <Checkbox
                              key={opt.value}
                              label={opt.label}
                              checked={checked}
                              onChange={(isChecked) => {
                                const current = watchedValues.dietaryRequirements || [];
                                const updated = isChecked
                                  ? [...current, opt.value]
                                  : current.filter((value: string) => value !== opt.value);
                                form.setValue('dietaryRequirements', updated, { shouldDirty: true, shouldValidate: true });
                              }}
                            />
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </Card>

                <Card padding="lg">
                  <h3 className="text-heading-md font-medium text-charcoal-900 mb-4">Decorations</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {CUSTOM_CAKE_DECORATIONS.map(option => {
                      const checked = watchedValues.decorations?.includes(option.value) || false;
                      return (
                        <Checkbox
                          key={option.value}
                          label={`${option.label} (+${formatCurrency(option.price || 0)})`}
                          description={option.description}
                          checked={checked}
                          onChange={(isChecked) => {
                            const current = watchedValues.decorations || [];
                            const updated = isChecked
                              ? [...current, option.value]
                              : current.filter(value => value !== option.value);
                            form.setValue('decorations', updated, { shouldDirty: true, shouldValidate: true });
                          }}
                        />
                      );
                    })}
                  </div>
                </Card>

                <Card padding="lg">
                  <h3 className="text-heading-md font-medium text-charcoal-900 mb-6 flex items-center gap-2">
                    <AlertCircle className="w-5 h-5 text-primary" />
                    Allergens (Select all that apply)
                  </h3>
                  <p className="text-body-sm text-text-muted mb-4">
                    This helps us ensure safe preparation. Select any allergens that must be avoided.
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {ALLERGEN_OPTIONS.map(opt => {
                      const checked = watchedValues.allergens?.includes(opt.value) || false;
                      return (
                        <Checkbox
                          key={opt.value}
                          label={opt.label}
                          checked={checked}
                          onChange={(isChecked) => {
                            const current = watchedValues.allergens || [];
                            const updated = isChecked
                              ? [...current, opt.value]
                              : current.filter((value: string) => value !== opt.value);
                            form.setValue('allergens', updated, { shouldDirty: true, shouldValidate: true });
                          }}
                        />
                      );
                    })}
                  </div>
                </Card>

                <Card padding="lg">
                  <h3 className="text-heading-md font-medium text-charcoal-900 mb-6 flex items-center gap-2">
                    <Calendar className="w-5 h-5 text-primary" />
                    Preferred Pickup or Delivery
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                    <FormSelect
                      name="fulfillmentMethod"
                      control={form.control}
                      label="How would you like to receive your cake? *"
                      options={[
                        { value: 'pickup', label: 'Pickup at the bakery' },
                        { value: 'delivery', label: 'Delivery' },
                      ]}
                    />
                    {watchedValues.fulfillmentMethod === 'delivery' && (
                      <div>
                        <label className="label" htmlFor="deliveryAddress">Delivery Address *</label>
                        <Textarea
                          id="deliveryAddress"
                          {...form.register('deliveryAddress')}
                          placeholder="House/building number, street, city, and any delivery instructions"
                          rows={3}
                        />
                        {form.formState.errors.deliveryAddress && (
                          <p className="text-error text-body-sm mt-1">{form.formState.errors.deliveryAddress.message}</p>
                        )}
                      </div>
                    )}
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label className="label">Preferred Date *</label>
                      <Input
                        type="date"
                        {...form.register('pickupDate')}
                        min={getMinimumPickupDate()}
                      />
                      {form.formState.errors.pickupDate && (
                        <p className="text-error text-body-sm mt-1">{form.formState.errors.pickupDate.message}</p>
                      )}
                    </div>
                    <div>
                      <FormSelect
                        name="pickupTime"
                        control={form.control}
                        label="Preferred Time *"
                        placeholder="Select time"
                        options={PICKUP_TIME_SLOTS.map(slot => ({ value: slot, label: formatTimeSlot(slot) }))}
                      />
                    </div>
                  </div>
                  <p className="text-body-sm text-text-muted mt-2">
                    We require at least 48 hours notice for custom cakes. Available time slots are 8 AM - 6 PM.
                  </p>
                </Card>
              </div>
            )}

            {/* Step 3: Contact Info */}
            {currentStep === 'contact' && (
              <div className="space-y-6">
                <Card padding="lg">
                  <h3 className="text-heading-md font-medium text-charcoal-900 mb-6 flex items-center gap-2">
                    <MessageSquare className="w-5 h-5 text-primary" />
                    Your Contact Information
                  </h3>
                  <p className="text-body text-text-muted mb-6">
                    We'll use this to send you the quote and updates on your custom cake request.
                  </p>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label className="label">Full Name *</label>
                      <Input
                        {...form.register('contactName')}
                        placeholder="Your full name"
                      />
                      {form.formState.errors.contactName && (
                        <p className="text-error text-body-sm mt-1">{form.formState.errors.contactName.message}</p>
                      )}
                    </div>

                    <div>
                      <label className="label">Email Address *</label>
                      <Input
                        type="email"
                        {...form.register('contactEmail')}
                        placeholder="your@email.com"
                      />
                      {form.formState.errors.contactEmail && (
                        <p className="text-error text-body-sm mt-1">{form.formState.errors.contactEmail.message}</p>
                      )}
                    </div>
                  </div>

                  <div>
                    <label className="label">Phone Number *</label>
                    <Input
                      type="tel"
                      {...form.register('contactPhone')}
                      placeholder="+63 9XX XXX XXXX"
                    />
                    {form.formState.errors.contactPhone && (
                      <p className="text-error text-body-sm mt-1">{form.formState.errors.contactPhone.message}</p>
                    )}
                  </div>
                </Card>

                <Card padding="lg" className="bg-warm-50 border-warm-200">
                  <h4 className="text-heading-sm font-medium text-charcoal-900 mb-3 flex items-center gap-2">
                    <Star className="w-5 h-5 text-warm-500" />
                    What happens next?
                  </h4>
                  <ul className="space-y-2 text-body-sm text-text-secondary">
                    <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-success flex-shrink-0" /> Our team reviews your request within 24 hours</li>
                    <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-success flex-shrink-0" /> We'll send a detailed quote with design options</li>
                    <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-success flex-shrink-0" /> You approve the design and pay a 50% deposit</li>
                    <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-success flex-shrink-0" /> We bake your cake fresh for your pickup date</li>
                  </ul>
                </Card>
              </div>
            )}

            {/* Step 4: Review */}
            {currentStep === 'review' && (
              <div className="space-y-6">
                <Card padding="lg">
                  <h3 className="text-heading-md font-medium text-charcoal-900 mb-6 flex items-center gap-2">
                    <CheckCircle2 className="w-5 h-5 text-primary" />
                    Review Your Request
                  </h3>

                  <div className="space-y-4">
                    <ReviewSection title="Cake Details" items={[
                      { label: 'Occasion', value: CUSTOM_CAKE_OCCASIONS.find(option => option.value === watchedValues.occasion)?.label || watchedValues.occasion },
                      { label: 'Theme', value: watchedValues.theme || 'Not specified' },
                      { label: 'Flavor', value: CUSTOM_CAKE_FLAVORS.find(f => f.value === watchedValues.flavor)?.label || 'Not specified' },
                      { label: 'Filling', value: CAKE_FILLINGS.find(f => f.value === watchedValues.filling)?.label || 'Not specified' },
                      { label: 'Frosting', value: CUSTOM_CAKE_FROSTINGS.find(f => f.value === watchedValues.frosting)?.label || 'Not specified' },
                      { label: 'Cake Shape', value: CAKE_SHAPES.find(shape => shape.value === watchedValues.cakeShape)?.label || 'Not specified' },
                    ]} />

                    <ReviewSection title="Size & Budget" items={[
                      { label: 'Size', value: (CUSTOM_CAKE_SIZES.find(s => s.value === watchedValues.size)?.label || '') + (watchedValues.size === 'custom' ? ` (${watchedValues.customSize})` : '') },
                      { label: 'Servings', value: watchedValues.servings.toString() },
                      { label: 'Budget', value: watchedValues.budget ? formatCurrency(watchedValues.budget) : 'Not specified' },
                      { label: 'Estimated Price', value: estimatedPrice === null ? 'Quote after review' : formatCurrency(estimatedPrice) },
                    ]} />

                    <ReviewSection title="Design & Dietary" items={[
                      { label: 'Design Style', value: CUSTOM_CAKE_DESIGNS.find(option => option.value === watchedValues.designStyle)?.label || 'Not specified' },
                      { label: 'Decorations', value: watchedValues.decorations?.length ? watchedValues.decorations.map(value => CUSTOM_CAKE_DECORATIONS.find(option => option.value === value)?.label || value).join(', ') : 'None' },
                      { label: 'Preferred Colors', value: watchedValues.preferredColors || 'Not specified' },
                      { label: 'Cake Message', value: watchedValues.cakeMessage || 'None' },
                      { label: 'Design Description', value: watchedValues.designDescription || 'No description provided' },
                      { label: 'Reference Images', value: `${watchedValues.referenceImages?.length || 0} image(s) uploaded` },
                      { label: 'Dietary Requirements', value: watchedValues.dietaryRequirements?.length ? watchedValues.dietaryRequirements.map(d => DIETARY_OPTIONS.find(o => o.value === d)?.label).join(', ') : 'None' },
                      { label: 'Allergens to Avoid', value: watchedValues.allergens?.length ? watchedValues.allergens.map(a => ALLERGEN_OPTIONS.find(o => o.value === a)?.label).join(', ') : 'None' },
                    ]} />

                    <ReviewSection title="Pickup & Contact" items={[
                      { label: 'Fulfillment', value: watchedValues.fulfillmentMethod === 'delivery' ? 'Delivery' : 'Pickup' },
                      ...(watchedValues.fulfillmentMethod === 'delivery'
                        ? [{ label: 'Delivery Address', value: watchedValues.deliveryAddress || 'Not provided' }]
                        : []),
                      { label: 'Preferred Date', value: watchedValues.pickupDate ? formatDate(watchedValues.pickupDate) : 'Not selected' },
                      { label: 'Preferred Time', value: watchedValues.pickupTime ? formatTimeSlot(watchedValues.pickupTime) : 'Not selected' },
                      { label: 'Name', value: watchedValues.contactName },
                      { label: 'Email', value: watchedValues.contactEmail },
                      { label: 'Phone', value: watchedValues.contactPhone },
                    ]} />
                  </div>
                </Card>

                <Card padding="lg" className="bg-primary-light border-primary/20">
                  <h4 className="text-heading-sm font-medium text-primary mb-3">Important Notes</h4>
                  <ul className="space-y-2 text-body-sm text-primary/80">
                    <li>• Final price may vary based on design complexity</li>
                    <li>• 50% deposit required to confirm the order</li>
                    <li>• Changes within 48 hours of pickup may incur additional fees</li>
                    <li>• Custom cakes require at least 48 hours notice</li>
                    <li>• We'll contact you within 24 hours with a detailed quote</li>
                  </ul>
                </Card>
              </div>
            )}
          </div>

          {/* Navigation Buttons */}
          <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-border p-4 md:relative md:static md:border-t-0 md:p-0 md:mt-8 md:flex md:justify-end md:gap-3">
            <div className="flex flex-col md:flex-row w-full md:w-auto gap-3 justify-end">
              {!isFirstStep && (
                <Button type="button" variant="outline" onClick={prevStep} disabled={isSubmitting}>
                  ← Previous
                </Button>
              )}

              {isLastStep ? (
                <Button
                  type="button"
                  size="lg"
                  disabled={isSubmitting}
                  className="w-full md:w-auto"
                  onClick={() => {
                    submitRequested.current = true;
                    void form.handleSubmit(onSubmit)();
                  }}
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin mr-2" />
                      Submitting...
                    </>
                  ) : (
                    'Submit Request'
                  )}
                </Button>
              ) : (
                <Button type="button" onClick={nextStep} size="lg" className="w-full md:w-auto">
                  Next →
                </Button>
              )}
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

// -----------------------------------------------------------------------------
// Helper Components
// -----------------------------------------------------------------------------

function ReviewSection({ title, items }: { title: string; items: { label: string; value: string }[] }) {
  return (
    <div className="space-y-3">
      <h4 className="text-body-sm font-medium text-text-muted uppercase tracking-wider">{title}</h4>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {items.map((item, index) => (
          <div key={index} className="p-3 bg-charcoal-50 rounded-lg">
            <p className="text-caption text-text-muted">{item.label}</p>
            <p className="text-body-sm font-medium text-charcoal-900 break-words">{item.value}</p>
          </div>
        ))}
      </div>
    </div>
  );
}