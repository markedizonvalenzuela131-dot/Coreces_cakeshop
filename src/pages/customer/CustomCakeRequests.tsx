import { CalendarDays, Clock3, RefreshCw } from 'lucide-react';
import { Breadcrumb, Badge, Button, Card, LinkButton } from '@/components/ui';
import { useAuth } from '@/context';
import { useCustomerCustomRequests } from '@/hooks';
import { formatCurrency, formatDate, formatDateTime } from '@/lib/utils';
import type { CustomRequestStatus } from '@/types';

const statusConfig: Record<CustomRequestStatus, {
  label: string;
  description: string;
  variant: 'success' | 'warning' | 'error' | 'neutral' | 'outline';
}> = {
  submitted: {
    label: 'Pending review',
    description: 'Your request has been received and is waiting for the bakery team to review it.',
    variant: 'warning',
  },
  quoted: {
    label: 'Quote sent',
    description: 'The bakery team has prepared a quote for your custom cake.',
    variant: 'outline',
  },
  confirmed: {
    label: 'Confirmed',
    description: 'Your custom cake request has been confirmed.',
    variant: 'success',
  },
  in_progress: {
    label: 'In progress',
    description: 'The bakery team is working on your custom cake.',
    variant: 'neutral',
  },
  ready: {
    label: 'Ready',
    description: 'Your custom cake is ready.',
    variant: 'success',
  },
  completed: {
    label: 'Completed',
    description: 'This custom cake request has been completed.',
    variant: 'success',
  },
  cancelled: {
    label: 'Cancelled',
    description: 'This custom cake request has been cancelled.',
    variant: 'error',
  },
};

export function CustomCakeRequests() {
  const { user } = useAuth();
  const { requests, isLoading, error, refresh } = useCustomerCustomRequests(user?.id);

  return (
    <main className="container-page min-h-screen py-8">
      <Breadcrumb
        items={[
          { label: 'Home', href: '/' },
          { label: 'Custom Cake Status', current: true },
        ]}
      />

      <div className="mt-6 mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-display-md font-display font-medium text-text-primary">
            Custom Cake Status
          </h1>
          <p className="mt-2 text-body-sm text-text-secondary">
            Check the latest status of your custom cake requests.
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          leftIcon={<RefreshCw className={isLoading ? 'h-4 w-4 animate-spin' : 'h-4 w-4'} />}
          onClick={() => void refresh()}
          disabled={isLoading}
        >
          Refresh
        </Button>
      </div>

      <p className="mb-5 text-caption text-text-muted">
        Statuses refresh automatically while this page is open.
      </p>

      {error && requests.length > 0 && (
        <div className="mb-5 rounded-xl border border-error/30 bg-error/10 p-4 text-body-sm text-text-primary" role="alert">
          Could not refresh your requests: {error}
          <Button
            variant="ghost"
            size="sm"
            onClick={() => void refresh()}
            className="ml-2"
          >
            Try again
          </Button>
        </div>
      )}

      {isLoading ? (
        <Card className="text-center text-body-sm text-text-muted">
          Loading your custom cake requests...
        </Card>
      ) : error && requests.length === 0 ? (
        <Card className="text-center">
          <p className="text-body-sm text-text-primary" role="alert">
            Could not load your custom cake requests: {error}
          </p>
          <Button
            variant="outline"
            size="sm"
            onClick={() => void refresh()}
            className="mt-4"
          >
            Try again
          </Button>
        </Card>
      ) : requests.length === 0 ? (
        <Card className="text-center">
          <h2 className="text-heading-md font-medium text-text-primary">No custom cake requests yet</h2>
          <p className="mt-2 text-body-sm text-text-secondary">
            Once you submit a request, you can follow its status here.
          </p>
          <LinkButton to="/custom-cake" variant="primary" className="mt-5">
            Request a Custom Cake
          </LinkButton>
        </Card>
      ) : (
        <div className="space-y-4">
          {requests.map(request => {
            const status = statusConfig[request.status];
            return (
              <Card key={request.requestId} padding="none" className="overflow-hidden">
                <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-start sm:justify-between sm:p-6">
                  <div className="min-w-0">
                    <p className="break-all font-mono text-caption text-text-muted">
                      Request ID: {request.requestId}
                    </p>
                    <h2 className="mt-1 text-heading-md font-medium text-text-primary">
                      {request.occasion} Cake
                    </h2>
                  </div>
                  <Badge variant={status.variant} size="lg" className="self-start">
                    {status.label}
                  </Badge>
                </div>

                <div className="border-t border-border px-5 py-4 sm:px-6">
                  <p className="text-body-sm text-text-secondary">{status.description}</p>
                  <div className="mt-4 grid gap-3 text-body-sm sm:grid-cols-2 lg:grid-cols-3">
                    <p className="flex items-center gap-2 text-text-secondary">
                      <CalendarDays className="h-4 w-4 shrink-0 text-text-muted" />
                      Requested date: {formatDate(request.preferredDate)}
                    </p>
                    <p className="flex items-center gap-2 text-text-secondary">
                      <Clock3 className="h-4 w-4 shrink-0 text-text-muted" />
                      Updated: {formatDateTime(request.updatedAt)}
                    </p>
                    {typeof request.quotedPrice === 'number' && (
                      <p className="font-medium text-text-primary">
                        Quote: {formatCurrency(request.quotedPrice)}
                      </p>
                    )}
                  </div>

                  <details className="mt-4 border-t border-border pt-3">
                    <summary className="cursor-pointer text-body-sm font-medium text-primary">
                      View cake details
                    </summary>
                    <p className="mt-3 whitespace-pre-line text-body-sm text-text-secondary">
                      {request.description}
                    </p>
                  </details>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </main>
  );
}
