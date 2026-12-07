// ============================================================================
// SweetCrumb Bakery - Admin Pickup Schedule Page
// ============================================================================

import React, { useMemo, useState } from 'react';
import { Calendar, Plus, Search } from 'lucide-react';
import { Button, Card, ConfirmModal, Input } from '@/components/ui';
import { PickupCalendar, PickupList, PickupForm, BulkPickupForm } from '@/components/pickup';
import type { BulkPickupFormData, PickupFormData } from '@/components/pickup/PickupForm';
import { usePickupSchedules } from '@/hooks';
import type { PickupScheduleRecord } from '@/data/mockData.types';
import { cn, formatDate, formatTime, parseLocalDateInputValue, toLocalDateInputValue } from '@/lib/utils';
import type { PickupScheduleInput } from '@/services/pickupService';

export function PickupSchedule() {
  const [viewMode, setViewMode] = useState<'calendar' | 'list'>('calendar');
  const [selectedSlot, setSelectedSlot] = useState<Partial<PickupScheduleRecord> | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<PickupScheduleRecord | null>(null);
  const [showBulkCreate, setShowBulkCreate] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [operationError, setOperationError] = useState<string | null>(null);
  const [operationNotice, setOperationNotice] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const {
    schedules,
    filteredSchedules,
    timeSlots,
    filters,
    setFilters,
    createSchedule,
    updateSchedule,
    deleteSchedule,
    bulkCreateSchedules,
    isLoading,
    error: scheduleLoadError,
    refreshSchedules,
  } = usePickupSchedules();

  const visibleSchedules = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return filteredSchedules;

    return filteredSchedules.filter((schedule) => {
      const availability = schedule.availabilityFlag ? 'available' : 'unavailable';
      return `${schedule.preferredDate} ${schedule.preferredTime} ${availability}`.toLowerCase().includes(query);
    });
  }, [filteredSchedules, searchQuery]);

  const availableCount = schedules.filter(
    (schedule) => schedule.availabilityFlag && schedule.currentOrders < schedule.maxOrders
  ).length;
  const fullCount = schedules.filter(
    (schedule) => schedule.availabilityFlag && schedule.currentOrders >= schedule.maxOrders
  ).length;
  const unavailableCount = schedules.filter((schedule) => !schedule.availabilityFlag).length;

  const onSubmit = async (data: PickupFormData) => {
    const duplicate = schedules.some((schedule) =>
      schedule.pickupScheduleId !== selectedSlot?.pickupScheduleId &&
      schedule.preferredDate === data.preferredDate &&
      schedule.preferredTime === data.preferredTime
    );

    if (duplicate) {
      setOperationError('A pickup slot already exists for that date and time.');
      return;
    }

    try {
      setSaving(true);
      setOperationError(null);
      if (selectedSlot?.pickupScheduleId) {
        await updateSchedule(selectedSlot.pickupScheduleId, data);
        setOperationNotice('Pickup slot updated and saved to the database.');
      } else {
        await createSchedule({
          preferredDate: data.preferredDate,
          preferredTime: data.preferredTime,
          availabilityFlag: data.availabilityFlag,
          notes: data.notes ?? '',
          maxOrders: data.maxOrders,
        });
        setOperationNotice('Pickup slot created and saved to the database.');
      }
      setSearchQuery('');
      setFilters({ date: viewMode === 'calendar' ? data.preferredDate : '' });
      setSelectedSlot(null);
    } catch (error) {
      console.error('Failed to save pickup slot:', error);
      setOperationError(error instanceof Error ? error.message : 'Could not save the pickup slot. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const onBulkSubmit = async (data: BulkPickupFormData) => {
    const startDate = parseLocalDateInputValue(data.startDate);
    const endDate = parseLocalDateInputValue(data.endDate);
    if (!Number.isFinite(startDate.getTime()) || !Number.isFinite(endDate.getTime()) || endDate < startDate) {
      setOperationError('Choose a valid date range.');
      return;
    }

    try {
      setOperationError(null);
      const existingSlots = new Set(
        schedules.map((schedule) => `${schedule.preferredDate}|${schedule.preferredTime}`)
      );
      const schedulesToCreate: PickupScheduleInput[] = [];

      for (const date = new Date(startDate); date <= endDate; date.setDate(date.getDate() + 1)) {
        const preferredDate = toLocalDateInputValue(date);
        for (const preferredTime of data.timeSlots) {
          const slotKey = `${preferredDate}|${preferredTime}`;
          if (existingSlots.has(slotKey)) continue;
          existingSlots.add(slotKey);
          schedulesToCreate.push({
            preferredDate,
            preferredTime,
            availabilityFlag: data.availabilityFlag,
            notes: data.notes ?? '',
            maxOrders: data.maxOrders,
          });
        }
      }

      if (schedulesToCreate.length === 0) {
        setOperationError('Those dates and time slots already exist. No duplicate slots were created.');
        return;
      }

      setSaving(true);
      const created = await bulkCreateSchedules(schedulesToCreate);
      setFilters({ date: '' });
      setSearchQuery('');
      setViewMode('list');
      setShowBulkCreate(false);
      setOperationNotice(`${created.length} pickup slot${created.length === 1 ? '' : 's'} created and saved to the database.`);
    } catch (error) {
      console.error('Failed to bulk create pickup slots:', error);
      setOperationError(error instanceof Error ? error.message : 'Could not create the pickup slots. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const handleAddSlot = () => {
    setOperationError(null);
    setOperationNotice(null);
    setSelectedSlot({
      preferredDate: filters.date || toLocalDateInputValue(),
      preferredTime: timeSlots[0]?.value ?? '10:00-11:00',
      availabilityFlag: true,
      notes: '',
      maxOrders: 5,
      currentOrders: 0,
    });
  };

  const handleSelectSlot = (slot: PickupScheduleRecord) => {
    setOperationError(null);
    setOperationNotice(null);
    setSelectedSlot(slot);
  };

  const confirmDelete = async () => {
    if (!deleteConfirm) return;
    try {
      setSaving(true);
      await deleteSchedule(deleteConfirm.pickupScheduleId);
      setOperationError(null);
      setOperationNotice('Pickup slot deleted from the database.');
      setDeleteConfirm(null);
    } catch (error) {
      console.error('Failed to delete pickup slot:', error);
      setOperationError(error instanceof Error ? error.message : 'Could not delete the pickup slot. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const toggleAvailability = async (slot: PickupScheduleRecord) => {
    try {
      setSaving(true);
      setOperationError(null);
      await updateSchedule(slot.pickupScheduleId, { availabilityFlag: !slot.availabilityFlag });
      setOperationNotice(`Pickup slot ${slot.availabilityFlag ? 'closed' : 'made available'} and saved.`);
    } catch (error) {
      setOperationError(error instanceof Error ? error.message : 'Could not update the pickup slot.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-display-md font-display font-medium text-charcoal-900">Pickup Schedule</h1>
          <p className="text-body text-text-muted mt-1">Manage available pickup time slots</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            leftIcon={<Plus className="w-4 h-4" aria-hidden="true" />}
            onClick={() => { setOperationError(null); setShowBulkCreate(true); }}
            aria-label="Bulk Create Pickup Slots"
            title="Bulk Create Pickup Slots"
          >
            Bulk Create
          </Button>
          <Button size="icon" className="h-11 w-11" onClick={handleAddSlot} aria-label="Add Time Slot" title="Add Time Slot">
            <Plus className="w-5 h-5" aria-hidden="true" />
          </Button>
        </div>
      </div>

      {scheduleLoadError && (
        <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-body-sm text-red-800 flex items-center justify-between gap-3">
          <span>Could not load pickup schedules from the database: {scheduleLoadError}</span>
          <Button variant="outline" size="sm" onClick={() => { void refreshSchedules().catch(() => undefined); }}>
            Retry
          </Button>
        </div>
      )}
      {isLoading && <p role="status" className="text-body-sm text-text-muted">Loading pickup schedules from the database…</p>}

      {operationError && (
        <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-body-sm text-red-800">
          {operationError}
        </div>
      )}
      {operationNotice && !operationError && (
        <div role="status" className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-body-sm text-green-800">
          {operationNotice}
        </div>
      )}

      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
        {[
          { label: 'Total Slots', value: schedules.length, color: 'text-charcoal-900' },
          { label: 'Available', value: availableCount, color: 'text-green-700' },
          { label: 'Full', value: fullCount, color: 'text-amber-700' },
          { label: 'Unavailable', value: unavailableCount, color: 'text-red-700' },
        ].map((stat) => (
          <Card key={stat.label} className="p-4">
            <p className="text-body-sm text-text-muted">{stat.label}</p>
            <p className={cn('mt-1 text-heading-lg font-semibold', stat.color)}>{stat.value}</p>
          </Card>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 border border-border rounded-lg p-1" role="group" aria-label="Pickup schedule view">
          <button
            type="button"
            aria-pressed={viewMode === 'calendar'}
            onClick={() => setViewMode('calendar')}
            className={cn('flex items-center px-4 py-2 rounded transition-colors', viewMode === 'calendar' ? 'bg-primary text-white' : 'text-text-muted hover:bg-warm-50')}
          >
            <Calendar className="w-5 h-5 mr-1" /> Calendar
          </button>
          <button
            type="button"
            aria-pressed={viewMode === 'list'}
            onClick={() => {
              setFilters({ date: '' });
              setViewMode('list');
            }}
            className={cn('flex items-center px-4 py-2 rounded transition-colors', viewMode === 'list' ? 'bg-primary text-white' : 'text-text-muted hover:bg-warm-50')}
          >
            <span className="mr-2" aria-hidden="true">☷</span> List
          </button>
        </div>
        {filters.date && (
          <Button variant="ghost" size="sm" onClick={() => setFilters({ date: '' })}>
            Clear selected date ({formatDate(filters.date)})
          </Button>
        )}
      </div>

      {viewMode === 'calendar' ? (
        <PickupCalendar
          schedules={schedules}
          timeSlots={timeSlots}
          selectedDate={filters.date}
          onSelectDate={(date) => setFilters({ date })}
          onSelectSlot={handleSelectSlot}
          minDate={toLocalDateInputValue()}
          adminMode
        />
      ) : (
        <Card>
          <div className="p-4 border-b border-border flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <Input
              type="search"
              placeholder="Search by date, time, or availability..."
              className="max-w-md"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              leftIcon={<Search className="w-4 h-4" />}
            />
            <p className="text-body-sm text-text-muted" aria-live="polite">
              Showing {visibleSchedules.length} of {schedules.length} slots
            </p>
          </div>
          <PickupList
            schedules={visibleSchedules}
            onSelectSlot={handleSelectSlot}
            onDeleteSlot={setDeleteConfirm}
            onToggleAvailability={(slot) => { void toggleAvailability(slot); }}
            view="admin"
          />
        </Card>
      )}

      <PickupForm
        isOpen={!!selectedSlot}
        onClose={() => setSelectedSlot(null)}
        onSubmit={onSubmit}
        initialData={selectedSlot}
        timeSlots={timeSlots}
        title={selectedSlot?.pickupScheduleId ? 'Edit Time Slot' : 'Add Time Slot'}
        submitLabel={selectedSlot?.pickupScheduleId ? 'Save Changes' : 'Create Time Slot'}
        loading={saving}
      />

      <BulkPickupForm
        isOpen={showBulkCreate}
        onClose={() => setShowBulkCreate(false)}
        onSubmit={onBulkSubmit}
        timeSlots={timeSlots}
        loading={saving}
      />

      <ConfirmModal
        isOpen={!!deleteConfirm}
        onClose={() => setDeleteConfirm(null)}
        onConfirm={confirmDelete}
        title="Delete Time Slot"
        message={deleteConfirm
          ? `Are you sure you want to delete the slot on ${formatDate(deleteConfirm.preferredDate)} at ${formatTime(deleteConfirm.preferredTime)}? This cannot be undone.`
          : 'Delete this pickup time slot?'}
        confirmText="Delete"
        cancelText="Cancel"
        variant="danger"
      />
    </div>
  );
}
