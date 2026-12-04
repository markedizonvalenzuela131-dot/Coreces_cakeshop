// ============================================================================
// SweetCrumb Bakery - Admin Analytics Page (Refactored)
// ============================================================================

import React, { useState, useMemo } from 'react';
import { Download, TrendingUp, TrendingDown, DollarSign, ShoppingCart, Users, Award, Target } from 'lucide-react';
import { Button, Select, Card, Badge, Alert } from '@/components/ui';
import { LineChartComponent, BarChartComponent, PieChartComponent, formatters } from '@/components/charts';
import { clsx } from 'clsx';
import { formatCurrency, formatDate, cn } from '@/lib/utils';
import { useAdminOrders } from '@/hooks';
import { getCustomerIdentity, getDateWindow, getMetricChange, isInDateWindow } from '@/utils/adminDashboardMetrics';
import { StatCard } from '@/components/common';
import { downloadCsv } from '@/utils/downloadCsv';

// -----------------------------------------------------------------------------
// Analytics Page
// -----------------------------------------------------------------------------

export function Analytics() {
  const [dateRange, setDateRange] = useState<'week' | 'month' | 'quarter' | 'year'>('month');
  const [metricView, setMetricView] = useState<'revenue' | 'orders' | 'both'>('both');

  const { orders, error: ordersError } = useAdminOrders();
  const periodWindow = useMemo(
    () => getDateWindow(dateRange, new Date(), 'rolling'),
    [dateRange, orders]
  );
  const periodOrders = useMemo(
    () => orders.filter(order => isInDateWindow(order.orderDate, periodWindow.start, periodWindow.end)),
    [orders, periodWindow]
  );
  const previousPeriodOrders = useMemo(
    () => orders.filter(order => isInDateWindow(order.orderDate, periodWindow.previousStart, periodWindow.previousEnd)),
    [orders, periodWindow]
  );
  const salesOrders = periodOrders.filter(order => order.statusName !== 'Cancelled');
  const previousSalesOrders = previousPeriodOrders.filter(order => order.statusName !== 'Cancelled');
  const periodLabels = { week: 'Last 7 Days', month: 'Last 30 Days', quarter: 'Last 90 Days', year: 'Last 365 Days' };

  const totalRevenue = useMemo(() => salesOrders.reduce((sum, order) => sum + order.totalAmount, 0), [salesOrders]);
  const previousRevenue = useMemo(() => previousSalesOrders.reduce((sum, order) => sum + order.totalAmount, 0), [previousSalesOrders]);
  const totalOrders = periodOrders.length;
  const avgOrderValue = salesOrders.length > 0 ? totalRevenue / salesOrders.length : 0;
  const previousAvgOrderValue = previousSalesOrders.length > 0 ? previousRevenue / previousSalesOrders.length : 0;
  const averageDays = Math.max(1, Math.ceil((periodWindow.end.getTime() - periodWindow.start.getTime()) / 86_400_000) + 1);
  const avgDailyRevenue = totalRevenue / averageDays;
  const activeCustomers = new Set(salesOrders.map(getCustomerIdentity)).size;
  const previousActiveCustomers = new Set(previousSalesOrders.map(getCustomerIdentity)).size;
  const revenueChange = getMetricChange(totalRevenue, previousRevenue);
  const ordersChange = getMetricChange(totalOrders, previousPeriodOrders.length);
  const averageChange = getMetricChange(avgOrderValue, previousAvgOrderValue);
  const customersChange = getMetricChange(activeCustomers, previousActiveCustomers);

  // Customer metrics are derived from recorded order history, not fixed sample values.
  const ordersByCustomer = new Map<string, number>();
  const firstOrderByCustomer = new Map<string, number>();
  orders.filter(order => order.statusName !== 'Cancelled').forEach(order => {
    const key = getCustomerIdentity(order);
    const orderTime = new Date(order.orderDate).getTime();
    ordersByCustomer.set(key, (ordersByCustomer.get(key) || 0) + 1);
    const firstOrderTime = firstOrderByCustomer.get(key);
    if (firstOrderTime === undefined || orderTime < firstOrderTime) firstOrderByCustomer.set(key, orderTime);
  });
  const previousCustomerKeys = new Set(previousSalesOrders.map(getCustomerIdentity));
  const currentCustomerKeys = new Set(salesOrders.map(getCustomerIdentity));
  const newCustomers = Array.from(firstOrderByCustomer.entries()).filter(([, firstOrderTime]) =>
    firstOrderTime >= periodWindow.start.getTime() && firstOrderTime <= periodWindow.end.getTime()
  ).length;
  const previousNewCustomers = Array.from(firstOrderByCustomer.entries()).filter(([, firstOrderTime]) =>
    firstOrderTime >= periodWindow.previousStart.getTime() && firstOrderTime <= periodWindow.previousEnd.getTime()
  ).length;
  const returningCustomers = Array.from(currentCustomerKeys).filter(key => (ordersByCustomer.get(key) || 0) > 1).length;
  const previousReturningCustomers = Array.from(previousCustomerKeys).filter(key => (ordersByCustomer.get(key) || 0) > 1).length;
  const retentionRate = currentCustomerKeys.size > 0 ? (returningCustomers / currentCustomerKeys.size) * 100 : 0;
  const previousRetentionRate = previousCustomerKeys.size > 0 ? (previousReturningCustomers / previousCustomerKeys.size) * 100 : 0;
  const avgOrdersPerCustomer = currentCustomerKeys.size > 0 ? salesOrders.length / currentCustomerKeys.size : 0;
  const previousAvgOrdersPerCustomer = previousCustomerKeys.size > 0 ? previousSalesOrders.length / previousCustomerKeys.size : 0;

  const toMetricTrend = (direction: 'up' | 'down' | 'same') => direction === 'up' ? 'up' as const : direction === 'down' ? 'down' as const : 'neutral' as const;
  const customerMetrics = [
    { name: 'New Customers', value: String(newCustomers), change: getMetricChange(newCustomers, previousNewCustomers).text, trend: toMetricTrend(getMetricChange(newCustomers, previousNewCustomers).direction) },
    { name: 'Returning Customers', value: String(returningCustomers), change: getMetricChange(returningCustomers, previousReturningCustomers).text, trend: toMetricTrend(getMetricChange(returningCustomers, previousReturningCustomers).direction) },
    { name: 'Avg Orders per Customer', value: avgOrdersPerCustomer.toFixed(1), change: getMetricChange(avgOrdersPerCustomer, previousAvgOrdersPerCustomer).text, trend: toMetricTrend(getMetricChange(avgOrdersPerCustomer, previousAvgOrdersPerCustomer).direction) },
    { name: 'Customer Retention', value: `${retentionRate.toFixed(1)}%`, change: getMetricChange(retentionRate, previousRetentionRate).text, trend: toMetricTrend(getMetricChange(retentionRate, previousRetentionRate).direction) },
  ];

  // All charts and rankings are scoped to the selected date range.
  const revenueData = useMemo(() => {
    const dailyMap = new Map<string, { revenue: number; orders: number }>();
    salesOrders.forEach(order => {
      const date = order.orderDate.split('T')[0];
      const existing = dailyMap.get(date) || { revenue: 0, orders: 0 };
      existing.revenue += order.totalAmount;
      existing.orders += 1;
      dailyMap.set(date, existing);
    });
    return Array.from(dailyMap.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, data]) => ({ date, ...data }));
  }, [salesOrders]);

  const ordersByStatus = useMemo(() => {
    const statusMap = new Map<string, number>();
    periodOrders.forEach(order => {
      statusMap.set(order.statusName, (statusMap.get(order.statusName) || 0) + 1);
    });
    const statusColors: Record<string, string> = {
      'Pending': '#E8B8A8',
      'Confirmed': '#C2D9C2',
      'Preparing': '#96C096',
      'Ready for Pickup': '#826B61',
      'Completed': '#3D6B3D',
      'Cancelled': '#B8545C',
    };
    return Array.from(statusMap.entries()).map(([name, value]) => ({ name, value, color: statusColors[name] || '#E8B8A8' }));
  }, [periodOrders]);

  const revenueByCategory = useMemo(() => {
    const categoryMap = new Map<string, { revenue: number; orders: number }>();
    salesOrders.forEach(order => {
      order.items.forEach(item => {
        const name = item.categoryName || 'Uncategorized';
        const existing = categoryMap.get(name) || { revenue: 0, orders: 0 };
        existing.revenue += item.lineTotal;
        existing.orders += item.quantity;
        categoryMap.set(name, existing);
      });
    });
    return Array.from(categoryMap.entries())
      .map(([name, data]) => ({ name, ...data }))
      .sort((a, b) => b.revenue - a.revenue);
  }, [salesOrders]);

  const topProducts = useMemo(() => {
    const productMap = new Map<string, { orders: number; revenue: number }>();
    salesOrders.forEach(order => {
      order.items.forEach(item => {
        const existing = productMap.get(item.productName) || { orders: 0, revenue: 0 };
        existing.orders += item.quantity;
        existing.revenue += item.lineTotal;
        productMap.set(item.productName, existing);
      });
    });
    return Array.from(productMap.entries())
      .map(([productName, data]) => ({ productName, ...data }))
      .sort((a, b) => b.orders - a.orders)
      .slice(0, 5);
  }, [salesOrders]);

  const periodComparison = [
    { name: 'Previous Period', value: previousRevenue },
    { name: 'Selected Period', value: totalRevenue },
  ];

  const handleExportReport = () => {
    downloadCsv(
      `corecescake-analytics-${new Date().toISOString().split('T')[0]}.csv`,
      ['Section', 'Metric', 'Value'],
      [
        ['Summary', 'Date Range', periodLabels[dateRange]],
        ['Summary', 'Total Revenue', totalRevenue],
        ['Summary', 'Total Orders', totalOrders],
        ['Summary', 'Average Order Value', Math.round(avgOrderValue)],
        ['Summary', 'Active Customers', activeCustomers],
        ...ordersByStatus.map(status => ['Orders by Status', status.name, status.value]),
        ...topProducts.map(product => ['Top Products', product.productName, product.revenue]),
      ]
    );
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-display-md font-display font-medium text-charcoal-900">Analytics</h1>
          <p className="text-body text-text-muted mt-1">Recorded order analytics · refreshes every 10 seconds</p>
        </div>
        <div className="flex w-full flex-nowrap items-center gap-2 sm:w-auto">
          <div className="min-w-0 flex-1 sm:flex-none">
            <Select
              fullWidth={false}
              value={dateRange}
            onChange={(event) => setDateRange(event.target.value as typeof dateRange)}
              options={[
                { value: 'week', label: 'Last 7 Days' },
                { value: 'month', label: 'Last 30 Days' },
                { value: 'quarter', label: 'Last 90 Days' },
                { value: 'year', label: 'Last Year' },
              ]}
              className="w-full sm:w-48"
            />
          </div>
          <Button variant="outline" className="shrink-0" onClick={handleExportReport} leftIcon={<Download className="w-4 h-4" />}>
            Export Report
          </Button>
        </div>
      </div>

      {ordersError && (
        <Alert variant="error" className="mb-6">
          {ordersError}
        </Alert>
      )}

      {/* Key Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          title="Total Revenue"
          value={formatCurrency(totalRevenue)}
          change={revenueChange.text}
          changeType={revenueChange.direction === 'up' ? 'positive' : revenueChange.direction === 'down' ? 'negative' : 'neutral'}
          icon={<DollarSign className="w-6 h-6" />}
          subtitle={`${periodLabels[dateRange]} • ${formatters.currencyShort(avgDailyRevenue)}/day avg`}
        />
        <StatCard
          title="Total Orders"
          value={totalOrders.toLocaleString()}
          change={ordersChange.text}
          changeType={ordersChange.direction === 'up' ? 'positive' : ordersChange.direction === 'down' ? 'negative' : 'neutral'}
          icon={<ShoppingCart className="w-6 h-6" />}
          subtitle={`${periodLabels[dateRange]} • ${(totalOrders / Math.max(1, revenueData.length)).toFixed(1)} orders/day avg`}
        />
        <StatCard
          title="Avg Order Value"
          value={formatCurrency(Math.round(avgOrderValue))}
          change={averageChange.text}
          changeType={averageChange.direction === 'up' ? 'positive' : averageChange.direction === 'down' ? 'negative' : 'neutral'}
          icon={<Target className="w-6 h-6" />}
          subtitle={`${periodLabels[dateRange]} • Target: ₱500+`}
        />
        <StatCard
          title="Active Customers"
          value={activeCustomers.toString()}
          change={customersChange.text}
          changeType={customersChange.direction === 'up' ? 'positive' : customersChange.direction === 'down' ? 'negative' : 'neutral'}
          icon={<Users className="w-6 h-6" />}
          subtitle={`${periodLabels[dateRange]} • ${retentionRate}% retention rate`}
        />
      </div>

      {/* Customer Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
        {customerMetrics.map((metric, index) => (
          <Card key={index} className="text-center p-6">
            <div className={cn('w-10 h-10 rounded-xl flex items-center justify-center mx-auto mb-3',
              metric.trend === 'up' ? 'bg-sage-100' : metric.trend === 'down' ? 'bg-warm-100' : 'bg-charcoal-100'
            )}>
              {metric.trend === 'up'
                ? <TrendingUp className="w-5 h-5 text-sage-600" />
                : metric.trend === 'down'
                  ? <TrendingDown className="w-5 h-5 text-warm-600" />
                  : <Target className="w-5 h-5 text-charcoal-500" />}
            </div>
            <p className="text-display-sm font-semibold text-charcoal-900">{metric.value}</p>
            <p className="text-caption text-text-muted">{metric.name}</p>
            <Badge variant={metric.trend === 'up' ? 'success' : metric.trend === 'down' ? 'warning' : 'neutral'} className="mt-2">{metric.change}</Badge>
          </Card>
        ))}
      </div>

      {/* Charts Row 1 */}
      <div className="grid lg:grid-cols-2 gap-6">
        {/* Revenue Trend */}
        <Card>
          <div className="p-6 border-b border-border flex items-center justify-between">
            <h2 className="text-heading-lg font-medium text-charcoal-900">Revenue Trend</h2>
            <Select
              value={metricView}
              onChange={(event) => setMetricView(event.target.value as typeof metricView)}
              options={[
                { value: 'revenue', label: 'Revenue' },
                { value: 'orders', label: 'Orders' },
                { value: 'both', label: 'Both' },
              ]}
              className="w-auto"
            />
          </div>
          <div className="p-6">
            {metricView === 'revenue' && (
              <LineChartComponent
                data={revenueData.map(d => ({ name: formatDate(d.date), Revenue: d.revenue }))}
                xKey="name"
                lines={[{ key: 'Revenue', name: 'Revenue', color: '#8B5E52' }]}
                height={300}
                formatter={formatters.currency}
              />
            )}
            {metricView === 'orders' && (
              <LineChartComponent
                data={revenueData.map(d => ({ name: formatDate(d.date), Orders: d.orders }))}
                xKey="name"
                lines={[{ key: 'Orders', name: 'Orders', color: '#D49B88' }]}
                height={300}
                formatter={formatters.number}
              />
            )}
            {metricView === 'both' && (
              <LineChartComponent
                data={revenueData.map(d => ({ name: formatDate(d.date), Revenue: d.revenue, Orders: d.orders * 10000 }))}
                xKey="name"
                lines={[
                  { key: 'Revenue', name: 'Revenue (₱)', color: '#8B5E52' },
                  { key: 'Orders', name: 'Orders (×10K)', color: '#D49B88' },
                ]}
                height={300}
                formatter={formatters.currency}
              />
            )}
            {revenueData.length === 0 && (
              <div className="h-80 flex items-center justify-center text-text-muted">No data for selected period</div>
            )}
          </div>
        </Card>

        {/* Orders by Status */}
        <Card>
          <div className="p-6 border-b border-border">
            <h2 className="text-heading-lg font-medium text-charcoal-900">Orders by Status</h2>
          </div>
          <div className="p-6">
            {ordersByStatus.length > 0 ? (
              <>
                <PieChartComponent
                  data={ordersByStatus.map(s => ({ name: s.name, value: s.value }))}
                  height={300}
                  innerRadius={70}
                  formatter={formatters.number}
                />
                <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {ordersByStatus.map((status) => (
                    <div key={status.name} className="flex items-center gap-2 p-2 bg-warm-50 rounded-lg">
                      <span className="w-3 h-3 rounded-full" style={{ backgroundColor: status.color }} />
                      <span className="text-body-sm font-medium text-charcoal-900">{status.name}</span>
                      <span className="text-body-sm text-text-muted ml-auto">{status.value}</span>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <div className="h-80 flex items-center justify-center text-text-muted">No order data</div>
            )}
          </div>
        </Card>
      </div>

      {/* Charts Row 2 */}
      <div className="grid lg:grid-cols-2 gap-6">
        {/* Revenue by Category */}
        <Card>
          <div className="p-6 border-b border-border">
            <h2 className="text-heading-lg font-medium text-charcoal-900">Revenue by Category</h2>
          </div>
          <div className="p-6">
            {revenueByCategory.length > 0 ? (
              <BarChartComponent
                data={revenueByCategory.map(d => ({ name: d.name, Revenue: d.revenue, Orders: d.orders }))}
                xKey="name"
                bars={[
                  { key: 'Revenue', name: 'Revenue', color: '#8B5E52' },
                  { key: 'Orders', name: 'Orders', color: '#D49B88' },
                ]}
                height={350}
                horizontal
                formatter={formatters.currency}
              />
            ) : (
              <div className="h-96 flex items-center justify-center text-text-muted">No category data</div>
            )}
          </div>
        </Card>

        {/* Selected period compared with the immediately preceding period */}
        <Card>
          <div className="p-6 border-b border-border">
            <h2 className="text-heading-lg font-medium text-charcoal-900">Revenue Period Comparison</h2>
          </div>
          <div className="p-6">
            <BarChartComponent
              data={periodComparison}
              xKey="name"
              bars={[{ key: 'value', name: 'Revenue', color: '#8B5E52' }]}
              height={350}
              stacked={false}
              formatter={formatters.currencyShort}
            />
          </div>
        </Card>
      </div>

      {/* Top Products Table */}
      <Card>
        <div className="p-6 border-b border-border flex items-center justify-between">
          <h2 className="text-heading-lg font-medium text-charcoal-900">Top Products</h2>
          <Button variant="ghost" size="sm">View All</Button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-border">
                <th className="px-4 py-3 text-left text-caption font-medium text-text-secondary uppercase tracking-wider">Rank</th>
                <th className="px-4 py-3 text-left text-caption font-medium text-text-secondary uppercase tracking-wider">Product</th>
                <th className="px-4 py-3 text-right text-caption font-medium text-text-secondary uppercase tracking-wider">Orders</th>
                <th className="px-4 py-3 text-right text-caption font-medium text-text-secondary uppercase tracking-wider">Revenue</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {topProducts.map((product, index) => (
                <tr key={product.productName}>
                  <td className="px-4 py-3">
                    <span className={cn('w-8 h-8 rounded-lg flex items-center justify-center font-medium text-body-sm',
                      index === 0 ? 'bg-warm-500 text-white' :
                      index === 1 ? 'bg-charcoal-300 text-white' :
                      index === 2 ? 'bg-warm-600 text-white' : 'bg-charcoal-100 text-charcoal-400'
                    )}>
                      {index + 1}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-medium text-charcoal-900">{product.productName}</p>
                  </td>
                  <td className="px-4 py-3 text-right font-medium text-charcoal-900">{product.orders}</td>
                  <td className="px-4 py-3 text-right font-semibold text-primary">{formatCurrency(product.revenue)}</td>
                </tr>
              ))}
              {topProducts.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-4 py-8 text-center text-text-muted">No product data for this period</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Insights */}
      <div className="grid lg:grid-cols-3 gap-6">
        <Card className="border-sage-200">
          <div className="p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-sage-100 flex items-center justify-center">
                <TrendingUp className="w-5 h-5 text-sage-600" />
              </div>
              <div>
                <h3 className="font-medium text-charcoal-900">Revenue Growth</h3>
                <p className="text-body-sm text-text-muted">Compared with previous period</p>
              </div>
            </div>
            <p className={cn('text-display-md font-semibold', revenueChange.direction === 'down' ? 'text-warm-600' : 'text-sage-600')}>{revenueChange.text}</p>
            <p className="text-body-sm text-text-muted">
              {revenueChange.direction === 'up' ? 'Revenue is higher than the previous period.' : revenueChange.direction === 'down' ? 'Revenue is lower than the previous period.' : 'Revenue is unchanged or there is not enough prior-period data.'}
            </p>
          </div>
        </Card>

        <Card className="border-warm-200">
          <div className="p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-warm-100 flex items-center justify-center">
                <TrendingDown className="w-5 h-5 text-warm-600" />
              </div>
              <div>
                <h3 className="font-medium text-charcoal-900">Avg Order Value</h3>
                <p className="text-body-sm text-text-muted">Compared with previous period</p>
              </div>
            </div>
            <p className={cn('text-display-md font-semibold', averageChange.direction === 'down' ? 'text-warm-600' : 'text-sage-600')}>{averageChange.text}</p>
            <p className="text-body-sm text-text-muted">
              {averageChange.direction === 'up' ? 'Average order value increased.' : averageChange.direction === 'down' ? 'Average order value decreased.' : 'Average order value is unchanged or there is not enough prior-period data.'}
            </p>
          </div>
        </Card>

        <Card className="border-primary-light">
          <div className="p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-primary-light flex items-center justify-center">
                <Award className="w-5 h-5 text-primary" />
              </div>
              <div>
                <h3 className="font-medium text-charcoal-900">Top Performer</h3>
                <p className="text-body-sm text-text-muted">This period</p>
              </div>
            </div>
            <p className="text-heading-md font-semibold text-primary">{topProducts[0]?.productName || 'No product data'}</p>
            <p className="text-body-sm text-text-muted">{topProducts[0] ? `${formatCurrency(topProducts[0].revenue)} revenue • ${topProducts[0].orders} items sold in ${periodLabels[dateRange].toLowerCase()}` : 'No sales recorded for this period.'}</p>
          </div>
        </Card>
      </div>
    </div>
  );
}