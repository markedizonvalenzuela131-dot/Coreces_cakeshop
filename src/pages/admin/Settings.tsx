import React, { useState } from 'react';
import { NavLink, useParams } from 'react-router-dom';
import { Bell, Building2, Palette, ShieldCheck, PlugZap, Users, RefreshCw } from 'lucide-react';
import { Button, Input, Select, Switch, Card } from '@/components/ui';
import { toast } from '@/context';
import type { AdminSettings } from '@/types';
import { useAdminSettings } from '@/hooks';

const SECTIONS = [
  { id: 'general', label: 'General', icon: <Building2 className="w-4 h-4" /> },
  { id: 'appearance', label: 'Appearance', icon: <Palette className="w-4 h-4" /> },
  { id: 'notifications', label: 'Notifications', icon: <Bell className="w-4 h-4" /> },
  { id: 'integrations', label: 'Integrations', icon: <PlugZap className="w-4 h-4" /> },
  { id: 'security', label: 'Security', icon: <ShieldCheck className="w-4 h-4" /> },
  { id: 'users', label: 'Users & Roles', icon: <Users className="w-4 h-4" /> },
] as const;

export function Settings() {
  const { section = 'general' } = useParams();
  const {
    settings,
    isLoading,
    error,
    refresh,
    update: updateSettings,
  } = useAdminSettings();
  const [localSettings, setLocalSettings] = useState<AdminSettings | null>(null);

  // Sync local settings with fetched settings
  if (settings && !localSettings) {
    setLocalSettings(settings);
  }

  const update = <K extends keyof AdminSettings>(key: K, value: AdminSettings[K]) => {
    setLocalSettings(current => current ? { ...current, [key]: value } : null);
  };

  const save = async () => {
    if (!localSettings) return;
    try {
      await updateSettings(localSettings);
      toast.success('Settings saved', 'CorecesCake admin settings were updated.');
    } catch (err) {
      toast.error('Failed to save settings', err instanceof Error ? err.message : 'Unknown error');
    }
  };

  const currentSection = SECTIONS.some(item => item.id === section) ? section : 'general';

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-display-md font-display font-medium text-charcoal-900">Settings</h1>
        <p className="text-body text-text-muted mt-1">Manage store, account, and application preferences</p>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg flex items-center justify-between">
          <span className="text-body-sm">Error: {error}</span>
          <Button variant="ghost" size="sm" onClick={() => refresh()}>
            <RefreshCw className="w-4 h-4 mr-1" /> Retry
          </Button>
        </div>
      )}

      <div className="grid lg:grid-cols-[220px_minmax(0,1fr)] gap-6">
        <Card padding="sm">
          <nav className="space-y-1" aria-label="Settings sections">
            {SECTIONS.map(item => (
              <NavLink
                key={item.id}
                to={`/admin/settings/${item.id}`}
                className={({ isActive }) => `flex items-center gap-3 px-3 py-2.5 rounded-lg text-body-sm font-medium ${
                  isActive
                    ? 'bg-primary/10 text-primary'
                    : 'text-text-secondary hover:bg-warm-50'
                }`}
              >
                {item.icon}
                {item.label}
              </NavLink>
            ))}
          </nav>
        </Card>

        <Card padding="lg">
          {isLoading && !localSettings ? (
            <div className="flex items-center justify-center py-12">
              <RefreshCw className="w-8 h-8 animate-spin text-primary" />
              <span className="ml-2 text-text-secondary">Loading settings...</span>
            </div>
          ) : localSettings && (
            <>
              {currentSection === 'general' && (
                <div className="space-y-5">
                  <div><h2 className="text-heading-lg font-medium">General</h2><p className="text-body-sm text-text-muted">Store information shown to customers</p></div>
                  <div className="grid sm:grid-cols-2 gap-4">
                    <Input label="Store name" value={localSettings.storeName} onChange={e => update('storeName', e.target.value)} />
                    <Input label="Support email" type="email" value={localSettings.supportEmail} onChange={e => update('supportEmail', e.target.value)} />
                    <Input label="Phone number" value={localSettings.phone} onChange={e => update('phone', e.target.value)} />
                    <Input label="Address" value={localSettings.address} onChange={e => update('address', e.target.value)} />
                  </div>
                </div>
              )}

              {currentSection === 'appearance' && (
                <div className="space-y-5">
                  <div><h2 className="text-heading-lg font-medium">Appearance</h2><p className="text-body-sm text-text-muted">Customize the admin interface</p></div>
                  <Select label="Theme" value={localSettings.theme} onValueChange={value => update('theme', value as AdminSettings['theme'])} options={[{ value: 'light', label: 'Classic light' }, { value: 'soft-pink', label: 'Soft pink' }]} />
                  <Switch checked={localSettings.compactSidebar} onChange={value => update('compactSidebar', value)} label="Compact sidebar" />
                </div>
              )}

              {currentSection === 'notifications' && (
                <div className="space-y-5">
                  <div><h2 className="text-heading-lg font-medium">Notifications</h2><p className="text-body-sm text-text-muted">Choose which admin alerts are enabled</p></div>
                  <Switch checked={localSettings.emailNotifications} onChange={value => update('emailNotifications', value)} label="Email notifications" />
                  <Switch checked={localSettings.orderAlerts} onChange={value => update('orderAlerts', value)} label="New and updated order alerts" />
                  <Switch checked={localSettings.lowStockAlerts} onChange={value => update('lowStockAlerts', value)} label="Low-stock alerts" />
                  <Switch checked={localSettings.promotionAlerts} onChange={value => update('promotionAlerts', value)} label="Promotion status alerts" />
                </div>
              )}

              {currentSection === 'integrations' && (
                <div className="space-y-4">
                  <h2 className="text-heading-lg font-medium">Integrations</h2>
                  <p className="text-body-sm text-text-muted">External integrations are intentionally disabled in this frontend-only stage.</p>
                  <div className="rounded-lg border border-border p-4"><p className="font-medium">Payment providers</p><p className="text-body-sm text-text-muted">GCash, PayMaya, and card payments use mock statuses.</p></div>
                  <div className="rounded-lg border border-border p-4"><p className="font-medium">Email provider</p><p className="text-body-sm text-text-muted">No external email service is configured.</p></div>
                </div>
              )}

              {currentSection === 'security' && (
                <div className="space-y-5">
                  <div><h2 className="text-heading-lg font-medium">Security</h2><p className="text-body-sm text-text-muted">Frontend-only mock session preferences</p></div>
                  <Switch checked={localSettings.twoFactorEnabled} onChange={value => update('twoFactorEnabled', value)} label="Two-factor authentication (mock)" />
                  <Input label="Session timeout (minutes)" type="number" min={5} value={localSettings.sessionTimeout} onChange={e => update('sessionTimeout', Math.max(5, Number(e.target.value) || 5))} />
                </div>
              )}

              {currentSection === 'users' && (
                <div className="space-y-4">
                  <h2 className="text-heading-lg font-medium">Users & Roles</h2>
                  <div className="rounded-lg border border-border p-4"><p className="font-medium">Admin User</p><p className="text-body-sm text-text-muted">admin@corecescake.com · Full access</p></div>
                  <div className="rounded-lg border border-border p-4"><p className="font-medium">Staff and manager roles</p><p className="text-body-sm text-text-muted">Role management is available when a backend is connected.</p></div>
                </div>
              )}

              <div className="mt-8 flex justify-end border-t border-border pt-5">
                <Button onClick={save}>Save Changes</Button>
              </div>
            </>
          )}
        </Card>
      </div>
    </div>
  );
}