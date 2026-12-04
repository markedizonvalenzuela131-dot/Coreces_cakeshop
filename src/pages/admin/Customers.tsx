// ============================================================================
// CorecesCake Bakery - Admin Customers Page
// ============================================================================

import React, { useState, useMemo, useEffect } from 'react';
import { Search, ChevronDown, ChevronUp, ChevronLeft, ChevronRight, Plus, Download, RefreshCw, Eye, MoreHorizontal, Activity, Calendar, Trash2, X } from 'lucide-react';
import { Button, Input, Select, Badge, DropdownMenu, Modal, ConfirmModal, Card, Table } from '@/components/ui';
import { formatCurrency, formatDate, cn } from '@/lib/utils';
import { containerPage } from '@/styles';
import { toast } from '@/context';
import type { CustomerProfile, AccountStatus } from '@/types';
import { downloadCsv } from '@/utils/downloadCsv';
import { useAdminCustomers, useAdminOrders } from '@/hooks';

const STATUS_OPTIONS: Array<{ value: AccountStatus | ''; label: string }> = [
  { value: '', label: 'All Statuses' },
  { value: 'Active', label: 'Active' },
  { value: 'Inactive', label: 'Inactive' },
  { value: 'Suspended', label: 'Suspended' },
];

// -----------------------------------------------------------------------------
// Customers Page
// -----------------------------------------------------------------------------

export function Customers() {
  const {
    customers,
    filteredCustomers,
    paginatedCustomers: paginatedItems,
    totalCount,
    totalPages,
    currentPage,
    pageSize,
    filters,
    setFilters,
    setPage,
    setPageSize,
    clearFilters,
    hasActiveFilters,
    isLoading,
    error,
    refresh,
    createCustomer,
    updateCustomer,
    deleteCustomer,
    toggleStatus,
  } = useAdminCustomers();

  const { orders } = useAdminOrders();

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<AccountStatus | ''>('');
  const [dateFrom, setDateFrom] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const [editCustomer, setEditCustomer] = useState<CustomerProfile | null>(null);
  const [editForm, setEditForm] = useState<Partial<CustomerProfile>>({});
  const [isCreatingCustomer, setIsCreatingCustomer] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState<CustomerProfile | null>(null);

  // Keep local filters in sync with hook filters
  useEffect(() => {
    setSearchQuery(filters.search || '');
    setStatusFilter(filters.status || '');
    setDateFrom(filters.dateFrom || '');
  }, [filters]);

  const toggleSelectAll = () => {
    if (selectedIds.length === paginatedItems.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(paginatedItems.map(c => c.customerId));
    }
  };

  const handleDelete = (customerId: string) => {
    setDeleteConfirm(customerId);
  };

  const confirmDelete = async () => {
    if (deleteConfirm) {
      try {
        await deleteCustomer(deleteConfirm);
        toast.success('Customer deactivated');
        setDeleteConfirm(null);
      } catch (error) {
        console.error('Failed to deactivate customer:', error);
        toast.error('Could not deactivate customer.');
      }
    }
  };

  const handleEdit = (customer: CustomerProfile) => {
    setIsCreatingCustomer(false);
    setEditCustomer(customer);
    setEditForm({
      firstName: customer.firstName,
      lastName: customer.lastName,
      email: customer.email,
      contactNumber: customer.contactNumber,
      address: customer.address,
      accountStatus: customer.accountStatus,
    });
  };

  const handleAddCustomer = () => {
    setIsCreatingCustomer(true);
    setEditCustomer({
      customerId: '',
      firstName: '',
      lastName: '',
      email: '',
      contactNumber: '',
      address: '',
      username: '',
      registrationDate: new Date().toISOString(),
      accountStatus: 'Active',
    });
    setEditForm({
      firstName: '',
      lastName: '',
      email: '',
      contactNumber: '',
      address: '',
      accountStatus: 'Active',
    });
  };

  const handleSaveEdit = async () => {
    if (!editCustomer) return;
    const firstName = editForm.firstName?.trim() || '';
    const lastName = editForm.lastName?.trim() || '';
    const email = editForm.email?.trim().toLowerCase() || '';
    if (!firstName || !lastName || !email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      toast.error('Check customer details', 'Enter a first name, last name, and valid email address.');
      return;
    }
    if (customers.some(customer =>
      customer.email.toLowerCase() === email &&
      customer.customerId !== editCustomer.customerId
    )) {
      toast.error('Email already exists', 'Use a different email address for this customer.');
      return;
    }

    if (isCreatingCustomer) {
      try {
        const result = await createCustomer({
          firstName,
          lastName,
          email,
          contactNumber: editForm.contactNumber || '',
          address: editForm.address || '',
          accountStatus: editForm.accountStatus || 'Active',
        });
        toast.success('Customer added', `Share this temporary password with ${firstName}: ${result.temporaryPassword}`);
      } catch (error) {
        console.error('Failed to create customer:', error);
        toast.error('Could not add customer', error instanceof Error ? error.message : 'Please try again.');
        return;
      }
    } else {
      try {
        await updateCustomer(editCustomer.customerId, {
          ...editForm,
          firstName,
          lastName,
          email,
        });
        toast.success('Customer updated', `${firstName} ${lastName} has been updated.`);
      } catch (error) {
        console.error('Failed to update customer:', error);
        toast.error('Could not update customer', error instanceof Error ? error.message : 'Please try again.');
        return;
      }
    }
    setEditCustomer(null);
    setIsCreatingCustomer(false);
  };

  const handleBulkStatus = async (status: AccountStatus) => {
    try {
      for (const id of selectedIds) {
        await updateCustomer(id, { accountStatus: status });
      }
      toast.success('Customers updated', `${selectedIds.length} customer(s) set to ${status}.`);
      setSelectedIds([]);
    } catch (error) {
      console.error('Failed to update selected customers:', error);
      toast.error('Could not update selected customers.');
    }
  };

  const handleBulkDelete = async () => {
    if (!window.confirm(`Deactivate ${selectedIds.length} selected customer(s)? They will no longer be able to sign in.`)) return;
    try {
      for (const id of selectedIds) {
        await deleteCustomer(id);
      }
      toast.success('Customers deactivated', `${selectedIds.length} customer(s) were deactivated.`);
      setSelectedIds([]);
    } catch (error) {
      console.error('Failed to deactivate selected customers:', error);
      toast.error('Could not deactivate selected customers.');
    }
  };

  const selectedCustomerOrders = selectedCustomer
    ? orders.filter(order =>
      order.customerId === selectedCustomer.customerId ||
      order.customerEmail.toLowerCase() === selectedCustomer.email.toLowerCase()
    )
    : [];

  const handleExport = () => {
    downloadCsv(
      `corecescake-customers-${new Date().toISOString().split('T')[0]}.csv`,
      ['Customer ID', 'First Name', 'Last Name', 'Email', 'Phone', 'Address', 'Username', 'Status', 'Registered'],
      filteredCustomers.map(customer => [
        customer.customerId,
        customer.firstName,
        customer.lastName,
        customer.email,
        customer.contactNumber,
        customer.address,
        customer.username,
        customer.accountStatus,
        formatDate(customer.registrationDate),
      ])
    );
    toast.success('Export complete', `${filteredCustomers.length} customer(s) exported.`);
  };

  // Table columns
  const columns = useMemo(() => [
    {
      key: 'customerId',
      header: 'Customer ID',
      accessor: (row: CustomerProfile) => (
        <span className="font-mono text-body-sm font-medium text-charcoal-900">{row.customerId}</span>
      ),
      width: '120px',
    },
    {
      key: 'name',
      header: 'Name',
      accessor: (row: CustomerProfile) => (
        <div>
          <p className="font-medium text-charcoal-900">{row.firstName} {row.lastName}</p>
          <p className="text-body-sm text-text-muted">{row.email}</p>
        </div>
      ),
      minWidth: '200px',
    },
    {
      key: 'contact',
      header: 'Contact',
      accessor: (row: CustomerProfile) => (
        <div className="space-y-1 text-body-sm">
          <div className="flex items-center gap-1 text-text-muted">
            <Calendar className="w-3 h-3" />
            <span>{formatDate(row.registrationDate)}</span>
          </div>
          <div className="flex items-center gap-1 text-text-muted">
            <span>📞</span>
            <span>{row.contactNumber}</span>
          </div>
        </div>
      ),
      width: '180px',
    },
    {
      key: 'accountStatus',
      header: 'Status',
      accessor: (row: CustomerProfile) => {
        const statusConfig: Record<AccountStatus, { label: string; variant: 'success' | 'warning' | 'error' | 'neutral' | 'outline'; icon: React.ReactNode }> = {
          Active: { label: 'Active', variant: 'success', icon: <Activity className="w-3 h-3" /> },
          Inactive: { label: 'Inactive', variant: 'warning', icon: <Calendar className="w-3 h-3" /> },
          Suspended: { label: 'Suspended', variant: 'error', icon: <Trash2 className="w-3 h-3" /> },
        };
        const config = statusConfig[row.accountStatus] || { label: row.accountStatus, variant: 'neutral', icon: <Activity className="w-3 h-3" /> };
        return (
          <Badge variant={config.variant} className="gap-1">
            {config.icon}
            {config.label}
          </Badge>
        );
      },
      width: '120px',
    },
    {
      key: 'actions',
      header: 'Actions',
      accessor: (row: CustomerProfile) => (
        <DropdownMenu
          items={[
            { label: 'View Details', value: 'view', icon: <Eye className="w-4 h-4" />, onClick: () => setSelectedCustomer(row) },
            { label: 'Edit', value: 'edit', icon: <MoreHorizontal className="w-4 h-4" />, onClick: () => handleEdit(row) },
            { label: row.accountStatus === 'Active' ? 'Deactivate' : 'Activate', value: 'toggle-status', icon: <Activity className="w-4 h-4" />, onClick: () => toggleStatus(row.customerId) },
            { label: 'Delete', value: 'delete', icon: <Trash2 className="w-4 h-4" />, onClick: () => handleDelete(row.customerId), dangerous: true },
          ]}
          trigger={
            <Button variant="ghost" size="icon" aria-label="More actions">
              <MoreHorizontal className="w-5 h-5" />
            </Button>
          }
        />
      ),
      width: '100px',
    },
  ], []);

  const stats = useMemo(() => {
    const total = customers.length;
    const active = customers.filter(c => c.accountStatus === 'Active').length;
    const inactive = customers.filter(c => c.accountStatus === 'Inactive').length;
    const suspended = customers.filter(c => c.accountStatus === 'Suspended').length;
    return { total, active, inactive, suspended };
  }, [customers]);

  return (
    <div className="min-h-screen bg-charcoal-50">
      {/* Page Header */}
      <div className="bg-white border-b border-border">
        <div className={containerPage} style={{ paddingTop: '1.5rem', paddingBottom: '1.5rem' }}>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-display-md font-display font-medium text-charcoal-900">
                Customers
              </h1>
              <p className="text-body text-text-muted mt-1">
                Manage customer accounts, view order history, and track engagement
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <Button variant="outline" leftIcon={<Download className="w-4 h-4" />} onClick={handleExport}>
                Export
              </Button>
              <Button variant="outline" leftIcon={<RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />} onClick={() => refresh()} disabled={isLoading}>
                Refresh
              </Button>
              <Button size="icon" className="h-11 w-11" onClick={handleAddCustomer} aria-label="Add Customer" title="Add Customer">
                <Plus className="w-5 h-5" aria-hidden="true" />
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Stats Cards */}
      <div className={containerPage} style={{ paddingTop: '1.5rem', paddingBottom: '1.5rem' }}>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <StatCard title="Total Customers" value={stats.total} icon={<Activity className="w-5 h-5" />} color="primary" />
          <StatCard title="Active" value={stats.active} icon={<Activity className="w-5 h-5" />} color="success" />
          <StatCard title="Inactive" value={stats.inactive} icon={<Calendar className="w-5 h-5" />} color="warning" />
          <StatCard title="Suspended" value={stats.suspended} icon={<Trash2 className="w-5 h-5" />} color="destructive" />
        </div>
      </div>

      {error && (
        <div className={containerPage} style={{ paddingTop: '0.5rem', paddingBottom: '0.5rem' }}>
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg flex items-center justify-between">
            <span className="text-body-sm">Error: {error}</span>
            <Button variant="ghost" size="sm" onClick={() => refresh()}>Retry</Button>
          </div>
        </div>
      )}

      {/* Filters Toolbar */}
      <Card className={containerPage + ' mb-6 p-4 sm:p-5'} style={{ paddingTop: '1rem', paddingBottom: '1rem' }}>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-[minmax(240px,1fr)_minmax(160px,190px)_minmax(140px,160px)_auto] lg:items-center">
          <div className="sm:col-span-2 lg:col-span-1">
            <Input
              type="search"
              placeholder="Search by name, email, phone, username..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setFilters({ search: e.target.value });
              }}
              leftIcon={<Search className="h-4 w-4" aria-hidden="true" />}
              aria-label="Search customers"
            />
          </div>

          <Select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as AccountStatus | '');
              setFilters({ status: e.target.value as AccountStatus | '' });
            }}
            options={STATUS_OPTIONS}
            aria-label="Filter by status"
          />

          <Input
            type="date"
            value={dateFrom}
            onChange={(e) => {
              setDateFrom(e.target.value);
              setFilters({ dateFrom: e.target.value, dateTo: e.target.value });
            }}
            className="w-full"
            leftIcon={<Calendar className="h-4 w-4" aria-hidden="true" />}
            aria-label="Filter customers by date"
          />

          {hasActiveFilters && (
            <Button
              variant="ghost"
              size="sm"
              className="text-error sm:col-span-2 sm:justify-self-end lg:col-span-1"
              onClick={() => {
                clearFilters();
                setSearchQuery('');
                setStatusFilter('');
                setDateFrom('');
              }}
            >
              <X className="mr-1 h-4 w-4" /> Clear filters
            </Button>
          )}
        </div>
      </Card>

      {/* Data Table */}
      <div className={containerPage} style={{ paddingTop: '1.5rem', paddingBottom: '1.5rem' }}>
        <Card>
          <Table
            columns={columns}
            data={paginatedItems}
            keyExtractor={(row) => row.customerId}
            selection={{
              selectedKeys: new Set(selectedIds),
              onSelectionChange: (keys) => setSelectedIds(Array.from(keys)),
            }}
            emptyMessage={isLoading ? 'Loading customers...' : 'No customers found'}
            emptyAction={<p className="text-text-muted">Try adjusting your search or filters</p>}
          />
        </Card>

        {/* Pagination */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mt-4">
          <p className="text-body-sm text-text-muted">
            Showing <span className="font-medium text-charcoal-900">{paginatedItems.length}</span> of{' '}
            <span className="font-medium text-charcoal-900">{totalCount}</span> customers
          </p>
          <div className="flex items-center gap-2">
            <Select
              value={String(pageSize)}
              onChange={(e) => setPageSize(Number(e.target.value))}
              options={[
                { value: '10', label: '10 per page' },
                { value: '20', label: '20 per page' },
                { value: '50', label: '50 per page' },
                { value: '100', label: '100 per page' },
              ]}
              className="w-auto"
            />
            <div className="flex items-center gap-1">
              <Button variant="outline" size="sm" onClick={() => setPage(currentPage - 1)} disabled={currentPage <= 1}>
                <ChevronLeft className="w-4 h-4" />
              </Button>
              <span className="text-body-sm text-text-muted px-2">
                Page {currentPage} of {totalPages || 1}
              </span>
              <Button variant="outline" size="sm" onClick={() => setPage(currentPage + 1)} disabled={currentPage >= totalPages}>
                <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
            {selectedIds.length > 0 && (
              <DropdownMenu
                items={[
                  { label: 'Set Active', value: 'active', onClick: () => handleBulkStatus('Active') },
                  { label: 'Set Inactive', value: 'inactive', onClick: () => handleBulkStatus('Inactive') },
                  { label: 'Set Suspended', value: 'suspended', onClick: () => handleBulkStatus('Suspended') },
                  { label: 'Delete Selected', value: 'delete', onClick: handleBulkDelete, dangerous: true },
                ]}
                trigger={<Button variant="outline" size="sm">Bulk Actions</Button>}
              />
            )}
          </div>
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        isOpen={!!deleteConfirm}
        onClose={() => setDeleteConfirm(null)}
        onConfirm={confirmDelete}
        title="Delete Customer"
        message="Are you sure you want to delete this customer? This action cannot be undone."
        confirmText="Delete"
        variant="danger"
      />

      {/* Edit Customer Modal */}
      <Modal
        isOpen={!!editCustomer}
        onClose={() => { setEditCustomer(null); setIsCreatingCustomer(false); }}
        title={isCreatingCustomer ? 'Add Customer' : 'Edit Customer'}
        size="lg"
      >
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="label">First Name</label>
              <Input
                value={editForm.firstName}
                onChange={(e) => setEditForm(prev => ({ ...prev, firstName: e.target.value }))}
              />
            </div>
            <div>
              <label className="label">Last Name</label>
              <Input
                value={editForm.lastName}
                onChange={(e) => setEditForm(prev => ({ ...prev, lastName: e.target.value }))}
              />
            </div>
          </div>
          <div>
            <label className="label">Email</label>
            <Input
              type="email"
              value={editForm.email}
              onChange={(e) => setEditForm(prev => ({ ...prev, email: e.target.value }))}
            />
          </div>
          <div>
            <label className="label">Contact Number</label>
            <Input
              value={editForm.contactNumber}
              onChange={(e) => setEditForm(prev => ({ ...prev, contactNumber: e.target.value }))}
            />
          </div>
          <div>
            <label className="label">Address</label>
            <Input
              value={editForm.address}
              onChange={(e) => setEditForm(prev => ({ ...prev, address: e.target.value }))}
            />
          </div>
          <div>
            <label className="label">Status</label>
            <Select
              value={editForm.accountStatus}
              onChange={(e) => setEditForm(prev => ({ ...prev, accountStatus: e.target.value as AccountStatus }))}
              options={[
                { value: 'Active', label: 'Active' },
                { value: 'Inactive', label: 'Inactive' },
                { value: 'Suspended', label: 'Suspended' },
              ]}
            >
              Status
            </Select>
          </div>
          <div className="flex gap-3 pt-4 border-t border-border">
            <Button variant="outline" onClick={() => { setEditCustomer(null); setIsCreatingCustomer(false); }} className="flex-1">
              Cancel
            </Button>
            <Button onClick={handleSaveEdit} className="flex-1">
              {isCreatingCustomer ? 'Add Customer' : 'Save Changes'}
            </Button>
          </div>
        </div>
      </Modal>

      <Modal
        isOpen={!!selectedCustomer}
        onClose={() => setSelectedCustomer(null)}
        title="Customer Details"
        size="lg"
      >
        {selectedCustomer && (
          <div className="space-y-5">
            <div className="grid gap-3 sm:grid-cols-2">
              <div><p className="text-body-sm text-text-muted">Name</p><p className="font-medium">{selectedCustomer.firstName} {selectedCustomer.lastName}</p></div>
              <div><p className="text-body-sm text-text-muted">Status</p><Badge>{selectedCustomer.accountStatus}</Badge></div>
              <div><p className="text-body-sm text-text-muted">Email</p><p>{selectedCustomer.email}</p></div>
              <div><p className="text-body-sm text-text-muted">Phone</p><p>{selectedCustomer.contactNumber || '—'}</p></div>
              <div><p className="text-body-sm text-text-muted">Username</p><p>{selectedCustomer.username || '—'}</p></div>
              <div><p className="text-body-sm text-text-muted">Registered</p><p>{formatDate(selectedCustomer.registrationDate)}</p></div>
              <div className="sm:col-span-2"><p className="text-body-sm text-text-muted">Address</p><p>{selectedCustomer.address || '—'}</p></div>
            </div>
            <div>
              <h3 className="font-medium text-charcoal-900 mb-2">Order History ({selectedCustomerOrders.length})</h3>
              {selectedCustomerOrders.length ? (
                <div className="max-h-56 overflow-y-auto divide-y divide-border">
                  {selectedCustomerOrders.map(order => (
                    <div key={order.orderId} className="py-2 flex items-center justify-between gap-4 text-body-sm">
                      <div><p className="font-medium">{order.orderId}</p><p className="text-text-muted">{formatDate(order.orderDate)} · {order.statusName}</p></div>
                      <span className="font-medium">{formatCurrency(order.totalAmount)}</span>
                    </div>
                  ))}
                </div>
              ) : <p className="text-body-sm text-text-muted">No orders are linked to this customer yet.</p>}
            </div>
            <Button variant="outline" onClick={() => setSelectedCustomer(null)} className="w-full">Close</Button>
          </div>
        )}
      </Modal>
    </div>
  );
}

// -----------------------------------------------------------------------------
// Helper Components
// -----------------------------------------------------------------------------

function StatCard({ title, value, icon, color }: { title: string; value: string | number; icon: React.ReactNode; color: 'primary' | 'warning' | 'info' | 'success' | 'default' | 'accent' | 'destructive' }) {
  const colorClasses = {
    primary: 'bg-primary-light text-primary',
    warning: 'bg-warm-100 text-warm-500',
    info: 'bg-blue-100 text-blue-500',
    success: 'bg-green-100 text-green-500',
    default: 'bg-charcoal-100 text-charcoal-500',
    accent: 'bg-amber-100 text-amber-500',
    destructive: 'bg-red-100 text-red-500',
  };

  return (
    <div className="bg-white rounded-xl border border-border p-5">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-body-sm text-text-muted">{title}</p>
          <p className="text-display-sm font-display font-medium text-charcoal-900 mt-1">{value}</p>
        </div>
        <div className={`p-3 rounded-xl ${colorClasses[color]}`}>
          {icon}
        </div>
      </div>
    </div>
  );
}