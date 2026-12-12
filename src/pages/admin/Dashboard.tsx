// ============================================================================
// SweetCrumb Bakery - Admin Dashboard (Refactored)
// ============================================================================

import { useState, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Users, ShoppingCart, DollarSign, TrendingUp, Package, AlertTriangle, Download, Calendar } from 'lucide-react';
import { Card, StatCard, Badge, Button, LinkButton, Table, createOrderColumns, Alert } from '@/components/ui';
import { formatCurrency, cn } from '@/lib/utils';
import { clsx } from 'clsx';
import { useAdminOrders, useAdminProducts } from '@/hooks';
import { getCustomerIdentity, getDateWindow, getMetricChange, isInDateWindow, localDateKey } from '@/utils/adminDashboardMetrics';
import { AreaChartComponent, BarChartComponent, formatters } from '@/components/charts';
import { downloadCsv } from '@/utils/downloadCsv';

// -----------------------------------------------------------------------------
// Dashboard Page
// -----------------------------------------------------------------------------

export function Dashboard() {
  const [dateRange, setDateRange] = useState<'today' | 'week' | 'month' | 'year'>('week');
  const navigate = useNavigate();

  const {
    orders,
    error: ordersError,
  } = useAdminOrders();
  const {
    products,
    error: productsError,
  } = useAdminProducts();

  const handleDateRangeChange = (range: typeof dateRange) => {
    setDateRange(range);
  };

  const rangeWindow = useMemo(() => getDateWindow(dateRange), [dateRange]);
  const periodOrders = useMemo(
    () => orders.filter(order => isInDateWindow(order.orderDate, rangeWindow.start, rangeWindow.end)),
    [orders, rangeWindow]
  );
  const previousPeriodOrders = useMemo(
    () => orders.filter(order => isInDateWindow(order.orderDate, rangeWindow.previousStart, rangeWindow.previousEnd)),
    [orders, rangeWindow]
  );
  const salesOrders = periodOrders.filter(order => order.statusName !== 'Cancelled');
  const previousSalesOrders = previousPeriodOrders.filter(order => order.statusName !== 'Cancelled');
  const totalOrders = periodOrders.length;
  const totalRevenue = salesOrders.reduce((sum, order) => sum + order.totalAmount, 0);
  const previousRevenue = previousSalesOrders.reduce((sum, order) => sum + order.totalAmount, 0);
  const avgOrderValue = salesOrders.length > 0 ? totalRevenue / salesOrders.length : 0;
  const previousAvgOrderValue = previousSalesOrders.length > 0 ? previousRevenue / previousSalesOrders.length : 0;
  const activeCustomers = new Set(salesOrders.map(getCustomerIdentity)).size;
  const previousActiveCustomers = new Set(previousSalesOrders.map(getCustomerIdentity)).size;
  const revenueChange = getMetricChange(totalRevenue, previousRevenue);
  const ordersChange = getMetricChange(totalOrders, previousPeriodOrders.length);
  const averageChange = getMetricChange(avgOrderValue, previousAvgOrderValue);
  const customersChange = getMetricChange(activeCustomers, previousActiveCustomers);
  const periodName = { today: 'Today', week: 'This Week', month: 'This Month', year: 'This Year' }[dateRange];

  // Recent orders and product performance use only the selected date range.
  const recentOrders = periodOrders.slice(0, 5);
  const productOrderCounts: Record<string, { orders: number; revenue: number }> = {};
  salesOrders.forEach(order => {
    order.items.forEach(item => {
      if (!productOrderCounts[item.productName]) {
        productOrderCounts[item.productName] = { orders: 0, revenue: 0 };
      }
      productOrderCounts[item.productName].orders += item.quantity;
      productOrderCounts[item.productName].revenue += item.lineTotal;
    });
  });
  const topProducts = Object.entries(productOrderCounts)
    .map(([productName, data]) => ({ productName, ...data }))
    .sort((a, b) => b.orders - a.orders)
    .slice(0, 5);

  // Low stock products are pulled from the current product records.
  const lowStockProducts = products
    .filter(p => p.availabilityStatus === 'Out of Stock' || p.availabilityStatus === 'Limited')
    .slice(0, 3)
    .map(p => ({
      productName: p.productName,
      category: p.categoryName,
      status: p.availabilityStatus === 'Out of Stock' ? 'Out of Stock' : 'Low Stock',
    }));

  // Pickups are always today's schedule, independent of the selected report range.
  const today = localDateKey(new Date());
  const pendingPickups = orders
    .filter(o => o.pickupDate === today && ['Confirmed', 'Preparing'].includes(o.statusName))
    .slice(0, 3)
    .map(o => ({
      customerName: o.customerName,
      orderId: o.orderId,
      pickupTime: o.pickupTime,
      items: o.itemCount,
    }));

  // Daily chart buckets respect the chosen date range and use the actual order timestamps.
  const revenueTrendData = useMemo(() => {
    const dailyMap = new Map<string, { revenue: number; orders: number; customers: Set<string> }>();
    const firstDay = new Date(rangeWindow.start);
    firstDay.setHours(0, 0, 0, 0);
    const lastDay = new Date(rangeWindow.end);
    lastDay.setHours(0, 0, 0, 0);

    for (const day = new Date(firstDay); day <= lastDay; day.setDate(day.getDate() + 1)) {
      dailyMap.set(localDateKey(day), { revenue: 0, orders: 0, customers: new Set() });
    }
    salesOrders.forEach(order => {
      const orderDate = new Date(order.orderDate);
      const key = localDateKey(orderDate);
      const daily = dailyMap.get(key);
      if (!daily) return;
      daily.revenue += order.totalAmount;
      daily.orders += 1;
      daily.customers.add(getCustomerIdentity(order));
    });

    return Array.from(dailyMap.entries()).map(([key, data]) => ({
      name: new Date(`${key}T00:00:00`).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
      revenue: data.revenue,
      orders: data.orders,
      customers: data.customers.size,
    }));
  }, [salesOrders, rangeWindow]);

  // Orders by status for the selected date range.
  const ordersByStatus = useMemo(() => {
    const statusMap = new Map<string, number>();
    periodOrders.forEach(order => {
      statusMap.set(order.statusName, (statusMap.get(order.statusName) || 0) + 1);
    });
    return Array.from(statusMap.entries()).map(([name, value]) => ({ name, value }));
  }, [periodOrders]);

  const getChangeType = (direction: 'up' | 'down' | 'same') =>
    direction === 'up' ? 'increase' as const : direction === 'down' ? 'decrease' as const : 'neutral' as const;
  const stats = [
    {
      title: 'Total Revenue',
      value: formatCurrency(totalRevenue),
      change: revenueChange.text,
      changeType: getChangeType(revenueChange.direction),
      icon: <DollarSign className="w-6 h-6" />,
      trend: revenueTrendData.map(point => ({ x: point.name, y: point.revenue })),
    },
    {
      title: 'Total Orders',
      value: totalOrders.toLocaleString(),
      change: ordersChange.text,
      changeType: getChangeType(ordersChange.direction),
      icon: <ShoppingCart className="w-6 h-6" />,
      trend: revenueTrendData.map(point => ({ x: point.name, y: point.orders })),
    },
    {
      title: 'Avg Order Value',
      value: formatCurrency(Math.round(avgOrderValue)),
      change: averageChange.text,
      changeType: getChangeType(averageChange.direction),
      icon: <TrendingUp className="w-6 h-6" />,
      trend: revenueTrendData.map(point => ({
        x: point.name,
        y: point.orders > 0 ? point.revenue / point.orders : 0,
      })),
    },
    {
      title: 'Active Customers',
      value: activeCustomers.toLocaleString(),
      change: customersChange.text,
      changeType: getChangeType(customersChange.direction),
      icon: <Users className="w-6 h-6" />,
      trend: revenueTrendData.map(point => ({ x: point.name, y: point.customers })),
    },
  ];

  const handleExportReport = () => {
    downloadCsv(
      `corecescake-dashboard-${new Date().toISOString().split('T')[0]}.csv`,
      ['Metric', 'Value'],
      [
        ['Date Range', dateRange],
        ['Total Revenue', totalRevenue],
        ['Total Orders', totalOrders],
        ['Average Order Value', Math.round(avgOrderValue)],
        ['Active Customers', activeCustomers],
        ...topProducts.map((product, index) => [`Top Product ${index + 1}`, `${product.productName} (${product.orders} orders)`]),
      ]
    );
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-display-md font-display font-medium text-charcoal-900">Dashboard</h1>
          <p className="text-body text-text-muted mt-1">Live performance data · refreshes every 10 seconds</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={dateRange}
            onChange={e => handleDateRangeChange(e.target.value as typeof dateRange)}
            className="input w-auto px-3 py-2 text-body-sm"
          >
            <option value="today">Today</option>
            <option value="week">This Week</option>
            <option value="month">This Month</option>
            <option value="year">This Year</option>
          </select>
          <Button variant="outline" onClick={handleExportReport} leftIcon={<svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>}>
            Export Report
          </Button>
        </div>
      </div>

      {(ordersError || productsError) && (
        <Alert variant="error" className="mb-6">
          {ordersError || productsError}
        </Alert>
      )}

      {/* Alerts */}
      {lowStockProducts.some(p => p.status === 'Out of Stock') && (
        <Alert variant="warning" className="mb-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <AlertTriangle className="w-5 h-5" />
              <div>
                <p className="font-medium">Low Stock Alert</p>
                <p className="text-body-sm text-text-muted">{lowStockProducts.filter(p => p.status === 'Out of Stock').length} product(s) out of stock, {lowStockProducts.filter(p => p.status === 'Low Stock').length} running low</p>
              </div>
            </div>
            <LinkButton to="/admin/products?stock=low" variant="ghost" size="sm">View Products</LinkButton>
          </div>
        </Alert>
      )}

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {stats.map((stat, index) => (
          <StatCard
            key={index}
            title={stat.title}
            value={stat.value}
            change={stat.change}
            changeType={stat.changeType}
            icon={stat.icon}
            trend={stat.trend}
          />
        ))}
      </div>

      {/* Charts Row */}
      <div className="grid lg:grid-cols-2 gap-6 mb-8">
        {/* Revenue Trend Chart */}
        <Card>
          <div className="p-6 border-b border-border flex items-center justify-between">
            <h2 className="text-heading-lg font-medium text-charcoal-900">Revenue Trend ({periodName})</h2>
            <Download className="w-5 h-5 text-text-muted" />
          </div>
          <div className="p-6">
            {revenueTrendData.some(d => d.revenue > 0) ? (
              <AreaChartComponent
                data={revenueTrendData}
                xKey="name"
                areas={[
                  { key: 'revenue', name: 'Revenue', color: '#8B5E52', opacity: 0.3 },
                ]}
                height={280}
                formatter={formatters.currencyShort}
              />
            ) : (
              <div className="h-72 flex items-center justify-center text-text-muted">No revenue data for this week</div>
            )}
          </div>
        </Card>

        {/* Orders by Status Chart */}
        <Card>
          <div className="p-6 border-b border-border flex items-center justify-between">
            <h2 className="text-heading-lg font-medium text-charcoal-900">Orders by Status</h2>
            <Download className="w-5 h-5 text-text-muted" />
          </div>
          <div className="p-6">
            {ordersByStatus.length > 0 ? (
              <BarChartComponent
                data={ordersByStatus}
                xKey="name"
                bars={[
                  { key: 'value', name: 'Orders', color: '#D49B88' },
                ]}
                height={280}
                formatter={formatters.number}
              />
            ) : (
              <div className="h-72 flex items-center justify-center text-text-muted">No order data</div>
            )}
          </div>
        </Card>
      </div>

      {/* Main Content Grid */}
      <div className="grid lg:grid-cols-3 gap-6">
        {/* Left Column - Recent Orders */}
        <div className="lg:col-span-2 space-y-6">
          {/* Recent Orders */}
          <Card>
            <div className="p-6 border-b border-border flex items-center justify-between">
              <h2 className="text-heading-lg font-medium text-charcoal-900">Recent Orders</h2>
              <LinkButton to="/admin/orders" variant="ghost" size="sm">View All</LinkButton>
            </div>
            <Table
              columns={createOrderColumns(
                (order) => navigate(`/admin/orders?order=${order.orderId}`),
                (order) => navigate(`/admin/orders?order=${order.orderId}&action=status`)
              ).slice(0, 6)}
              data={recentOrders}
              keyExtractor={order => order.orderId}
              sortable={false}
              emptyMessage="No recent orders"
            />
          </Card>

          {/* Top Products */}
          <Card>
            <div className="p-6 border-b border-border flex items-center justify-between">
              <h2 className="text-heading-lg font-medium text-charcoal-900">Top Selling Products</h2>
              <LinkButton to="/admin/products" variant="ghost" size="sm">View All</LinkButton>
            </div>
            <div className="divide-y divide-border">
              {topProducts.map((product, index) => (
                <div key={product.productName} className="p-4 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className={clsx(
                      'w-8 h-8 rounded-lg flex items-center justify-center font-medium text-body-sm flex-shrink-0',
                      index === 0 ? 'bg-warm-500 text-white' :
                      index === 1 ? 'bg-charcoal-300 text-white' :
                      index === 2 ? 'bg-warm-600 text-white' : 'bg-charcoal-100 text-charcoal-400'
                    )}>
                      {index + 1}
                    </div>
                    <div>
                      <p className="font-medium text-charcoal-900">{product.productName}</p>
                      <p className="text-body-sm text-text-muted">{product.orders} orders</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-primary">{formatCurrency(product.revenue)}</p>
                    <p className="text-caption text-text-muted">Revenue</p>
                  </div>
                </div>
              ))}
              {topProducts.length === 0 && (
                <div className="p-8 text-center text-text-muted">No orders yet</div>
              )}
            </div>
          </Card>
        </div>

        {/* Right Column - Quick Actions & Alerts */}
        <div className="space-y-6">
          {/* Quick Actions */}
          <Card>
            <div className="p-6 border-b border-border">
              <h2 className="text-heading-lg font-medium text-charcoal-900">Quick Actions</h2>
            </div>
            <div className="p-6 space-y-3">
              <LinkButton to="/admin/products/new" variant="outline" className="w-full min-w-0 justify-start gap-3 px-3 py-2.5 text-left" leftIcon={<span className="flex h-5 w-5 shrink-0 items-center justify-center"><Package className="h-4 w-4" /></span>}>
                <div className="min-w-0">
                  <p className="whitespace-nowrap text-[13px] font-medium leading-5 text-charcoal-900">Add New Product</p>
                  <p className="whitespace-nowrap text-xs leading-4 text-text-muted">Create a new cake listing</p>
                </div>
              </LinkButton>
              <LinkButton to="/admin/categories" variant="outline" className="w-full min-w-0 justify-start gap-3 px-3 py-2.5 text-left" leftIcon={<span className="flex h-5 w-5 shrink-0 items-center justify-center"><svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414 0.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" /></svg></span>}>
                <div className="min-w-0">
                  <p className="whitespace-nowrap text-[13px] font-medium leading-5 text-charcoal-900">Manage Categories</p>
                  <p className="whitespace-nowrap text-xs leading-4 text-text-muted">Organize your products</p>
                </div>
              </LinkButton>
              <LinkButton to="/admin/pickup" variant="outline" className="w-full min-w-0 justify-start gap-3 px-3 py-2.5 text-left" leftIcon={<span className="flex h-5 w-5 shrink-0 items-center justify-center"><Calendar className="h-4 w-4" /></span>}>
                <div className="min-w-0">
                  <p className="whitespace-nowrap text-[13px] font-medium leading-5 text-charcoal-900">Manage Pickup Schedule</p>
                  <p className="whitespace-nowrap text-xs leading-4 text-text-muted">Set available time slots</p>
                </div>
              </LinkButton>
              <LinkButton to="/admin/orders?status=Pending" variant="outline" className="w-full min-w-0 justify-start gap-3 px-3 py-2.5 text-left" leftIcon={<span className="flex h-5 w-5 shrink-0 items-center justify-center"><ShoppingCart className="h-4 w-4" /></span>}>
                <div className="min-w-0">
                  <p className="whitespace-nowrap text-[13px] font-medium leading-5 text-charcoal-900">Process Pending Orders</p>
                  <p className="whitespace-nowrap text-xs leading-4 text-text-muted">Review and confirm new orders</p>
                </div>
              </LinkButton>
            </div>
          </Card>

          {/* Pending Pickups Today */}
          <Card>
            <div className="p-6 border-b border-border flex items-center justify-between">
              <h2 className="text-heading-lg font-medium text-charcoal-900">Today's Pickups</h2>
              <Badge variant="primary">{pendingPickups.length}</Badge>
            </div>
            <div className="divide-y divide-border">
              {pendingPickups.map((pickup, index) => (
                <div key={index} className="p-4 flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-lg bg-primary-light flex items-center justify-center">
                      <Package className="w-5 h-5 text-primary" />
                    </div>
                    <div>
                      <p className="font-medium text-charcoal-900">{pickup.customerName}</p>
                      <p className="text-body-sm text-text-muted">{pickup.orderId.slice(-8)} • {pickup.items} item{pickup.items !== 1 ? 's' : ''}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-medium text-primary">{pickup.pickupTime}</p>
                    <Button variant="ghost" size="sm" className="mt-1">Ready</Button>
                  </div>
                </div>
              ))}
              {pendingPickups.length === 0 && (
                <div className="p-8 text-center text-text-muted">No pickups scheduled for today</div>
              )}
            </div>
          </Card>

          {/* Low Stock Alert */}
          {lowStockProducts.length > 0 && (
            <Card className="border-rose-200">
              <div className="p-6 border-b border-border flex items-center justify-between">
                <h2 className="text-heading-lg font-medium text-charcoal-900 flex items-center gap-2">
                  <AlertTriangle className="w-5 h-5 text-rose-500" />
                  Low Stock Products
                </h2>
                <Badge variant="error">{lowStockProducts.length}</Badge>
              </div>
              <div className="divide-y divide-border">
                {lowStockProducts.map((product, index) => (
                  <div key={index} className="p-4 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className={clsx(
                        'w-8 h-8 rounded-lg flex items-center justify-center',
                        product.status === 'Out of Stock' ? 'bg-rose-100' : 'bg-warm-100'
                      )}>
                        <svg className={clsx('w-5 h-5', product.status === 'Out of Stock' ? 'text-rose-500' : 'text-warm-500')} fill="currentColor" viewBox="0 0 24 24">
                          <path d="M12 2C13.1 2 14 2.9 14 4C14 5.1 13.1 6 12 6C10.9 6 10 5.1 10 4C10 2.9 10.9 2 12 2ZM12 8C13.1 8 14 8.9 14 10C14 11.1 13.1 12 12 12C10.9 12 10 11.1 10 10C10 8.9 10.9 8 12 8ZM12 14C13.1 14 14 14.9 14 16C14 17.1 13.1 18 12 18C10.9 18 10 17.1 10 16C10 14.9 10.9 14 12 14ZM4 20V18C4 16.34 5.34 15 7 15H17C18.66 15 20 16.34 20 18V20H4Z" />
                        </svg>
                      </div>
                      <div>
                        <p className="font-medium text-charcoal-900">{product.productName}</p>
                        <p className="text-body-sm text-text-muted">{product.category}</p>
                      </div>
                    </div>
                    <Badge variant={product.status === 'Out of Stock' ? 'error' : 'warning'}>{product.status}</Badge>
                  </div>
                ))}
              </div>
              <div className="p-4 border-t border-border">
                <LinkButton to="/admin/products?stock=low" variant="outline" className="w-full" size="sm">View All Products</LinkButton>
              </div>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}