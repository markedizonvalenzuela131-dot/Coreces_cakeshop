// ============================================================================
// SweetCrumb Bakery - Admin Categories Page (Refactored)
// ============================================================================

import React, { useState, useCallback } from 'react';
import { Plus, Search, Edit, Trash2, GripVertical, ChevronUp, ChevronDown, MoreHorizontal } from 'lucide-react';
import { Button, Input, Textarea, Modal, ConfirmModal, Card, Table, Badge, DropdownMenu } from '@/components/ui';
import { FormField, FormActions, FormLayout, FormSection } from '@/components/forms/FormField';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { cn } from '@/lib/utils';
import { useCategories } from '@/hooks';
import type { CategoryFilters } from '@/hooks/useCategories';
import { createCategoryColumns, CategoryForm } from '@/components/categories';
import { toast } from '@/context';
import type { CategoryRecord } from '@/data/mockData.types';

// -----------------------------------------------------------------------------
// Validation Schema
// -----------------------------------------------------------------------------

const categorySchema = z.object({
  categoryName: z.string().min(1, 'Category name is required').max(50, 'Name too long'),
  description: z.string().max(500, 'Description too long').optional(),
  sortOrder: z.number().min(1, 'Sort order must be positive'),
});

type CategoryFormData = z.infer<typeof categorySchema>;

// -----------------------------------------------------------------------------
// Categories Page
// -----------------------------------------------------------------------------

export function Categories() {
  const [reorderMode, setReorderMode] = useState(false);
  const [draggedItem, setDraggedItem] = useState<string | null>(null);
  const [dragOverItem, setDragOverItem] = useState<string | null>(null);

  const {
    categories,
    filteredCategories,
    totalCount,
    filters,
    setFilters,
    createCategory,
    updateCategory,
    deleteCategory,
    reorderCategories,
  } = useCategories();

  const form = useForm<CategoryFormData>({
    resolver: zodResolver(categorySchema),
    defaultValues: {
      categoryName: '',
      description: '',
      sortOrder: categories.length + 1,
    },
  });

  const [selectedCategory, setSelectedCategory] = useState<CategoryRecord | null>(null);
  const [isCategoryFormOpen, setIsCategoryFormOpen] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState<CategoryRecord | null>(null);

  const handleSubmit = async (data: { categoryName: string; description?: string; sortOrder?: number }) => {
    try {
      const categoryData = {
        categoryName: data.categoryName,
        description: data.description ?? '',
        sortOrder: data.sortOrder ?? categories.length + 1,
        imageUrl: undefined,
        isActive: true,
      };
      if (selectedCategory?.categoryId) {
        await updateCategory(selectedCategory.categoryId, categoryData);
      } else {
        await createCategory(categoryData);
      }
      setSelectedCategory(null);
      setIsCategoryFormOpen(false);
      form.reset({ categoryName: '', description: '', sortOrder: categories.length + 1 });
      toast.success('Category saved', `${data.categoryName} was saved.`);
    } catch (saveError) {
      toast.error('Category not saved', saveError instanceof Error ? saveError.message : 'Please try again.');
    }
  };

  const handleDelete = (category: CategoryRecord) => {
    setDeleteConfirm(category);
  };

  const confirmDelete = async () => {
    if (deleteConfirm) {
      try {
        await deleteCategory(deleteConfirm.categoryId);
        setDeleteConfirm(null);
        toast.success('Category deleted', `${deleteConfirm.categoryName} was removed.`);
      } catch {
        toast.error('Delete failed', 'The category could not be deleted.');
      }
    }
  };

  const saveCategoryOrder = useCallback(async (orderedCategories: CategoryRecord[]) => {
    try {
      await reorderCategories(orderedCategories.map((category, index) => ({
        categoryId: category.categoryId,
        sortOrder: index + 1,
      })));
      toast.success('Categories reordered', 'The new order has been saved.');
    } catch {
      toast.error('Failed to reorder', 'Could not save the new order.');
    }
  }, [reorderCategories]);

  // Drag and drop handlers
  const handleDragStart = useCallback((e: React.DragEvent, categoryId: string) => {
    setDraggedItem(categoryId);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', categoryId);
  }, []);

  const handleDragOver = useCallback((e: React.DragEvent, targetCategoryId: string) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    setDragOverItem(targetCategoryId);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    // Only clear if leaving the element entirely
    if (!e.currentTarget.contains(e.relatedTarget as Node)) {
      setDragOverItem(null);
    }
  }, []);

  const handleDrop = useCallback(async (e: React.DragEvent, targetCategoryId: string) => {
    e.preventDefault();
    setDragOverItem(null);

    const sourceCategoryId = e.dataTransfer.getData('text/plain');
    if (!sourceCategoryId || sourceCategoryId === targetCategoryId) {
      setDraggedItem(null);
      return;
    }

    const sourceIndex = filteredCategories.findIndex(c => c.categoryId === sourceCategoryId);
    const targetIndex = filteredCategories.findIndex(c => c.categoryId === targetCategoryId);

    if (sourceIndex === -1 || targetIndex === -1) {
      setDraggedItem(null);
      return;
    }

    // Create new order
    const newCategories = [...filteredCategories];
    const [removed] = newCategories.splice(sourceIndex, 1);
    newCategories.splice(targetIndex, 0, removed);

    // Update sortOrder for all categories
    const reorderedCategories = newCategories.map((cat, index) => ({
      ...cat,
      sortOrder: index + 1,
    }));

    await saveCategoryOrder(reorderedCategories);

    setDraggedItem(null);
  }, [filteredCategories, saveCategoryOrder]);

  const columns = createCategoryColumns({
    onView: (category) => { setSelectedCategory(category); setIsCategoryFormOpen(true); form.reset(category); },
    onEdit: (category) => { setSelectedCategory(category); setIsCategoryFormOpen(true); form.reset(category); },
    onDelete: handleDelete,
    onReorder: (orderedCategories) => { void saveCategoryOrder(orderedCategories); },
  }, reorderMode);

  const handleSortChange = (key: string, direction: 'asc' | 'desc') => {
    const sortMap: Record<string, CategoryFilters['sortBy']> = {
      'sortOrder_asc': 'order-asc',
      'sortOrder_desc': 'order-desc',
      'categoryName_asc': 'name-asc',
      'categoryName_desc': 'name-desc',
    };
    setFilters({ sortBy: sortMap[`${key}_${direction}`] });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-display-md font-display font-medium text-charcoal-900">Categories</h1>
          <p className="text-body text-text-muted mt-1">Organize your cake catalog</p>
        </div>
        <Button size="icon" className="h-11 w-11" onClick={() => { setSelectedCategory(null); setIsCategoryFormOpen(true); form.reset({ categoryName: '', description: '', sortOrder: categories.length + 1 }); }} aria-label="Add Category" title="Add Category">
          <Plus className="w-5 h-5" aria-hidden="true" />
        </Button>
      </div>

      {/* Search */}
      <Card className="p-4 mb-6">
        <Input
          type="search"
          placeholder="Search categories..."
          value={filters.search || ''}
          onChange={e => setFilters({ search: e.target.value })}
          leftIcon={<Search className="w-4 h-4" />}
          className="max-w-md"
        />
      </Card>

      {/* Categories List */}
      <Card>
        {reorderMode ? (
          // Drag-and-Drop Reorder Mode
          <div className="p-4">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-heading-lg font-medium text-charcoal-900">Drag to Reorder</h2>
              <p className="text-body-sm text-text-muted">Drag categories to change their display order</p>
            </div>
            <div className="space-y-2">
              {filteredCategories.map((category, index) => (
                <div
                  key={category.categoryId}
                  className={cn(
                    'flex items-center gap-4 p-4 bg-warm-50 rounded-xl transition-all duration-200 cursor-move',
                    draggedItem === category.categoryId && 'opacity-50',
                    dragOverItem === category.categoryId && 'bg-primary-light/50 border-l-4 border-l-primary'
                  )}
                  draggable
                  onDragStart={e => handleDragStart(e, category.categoryId)}
                  onDragOver={e => handleDragOver(e, category.categoryId)}
                  onDragLeave={handleDragLeave}
                  onDrop={e => handleDrop(e, category.categoryId)}
                >
                  <GripVertical className="w-5 h-5 text-primary cursor-grab active:cursor-grabbing" aria-label="Drag to reorder" />
                  <div className="w-8 h-8 rounded-lg bg-primary-light flex items-center justify-center text-primary font-medium">
                    {index + 1}
                  </div>
                  <div className="flex-1">
                    <p className="font-medium text-charcoal-900">{category.categoryName}</p>
                    <p className="text-body-sm text-text-muted">{category.description}</p>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => {
                        if (index > 0) {
                          const newCategories = [...filteredCategories];
                          const [removed] = newCategories.splice(index, 1);
                          newCategories.splice(index - 1, 0, removed);
                          const reorderedCategories = newCategories.map((cat, i) => ({ ...cat, sortOrder: i + 1 }));
                          void saveCategoryOrder(reorderedCategories);
                        }
                      }}
                      disabled={index === 0}
                      aria-label="Move up"
                    >
                      <ChevronUp className="w-5 h-5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => {
                        if (index < filteredCategories.length - 1) {
                          const newCategories = [...filteredCategories];
                          const [removed] = newCategories.splice(index, 1);
                          newCategories.splice(index + 1, 0, removed);
                          const reorderedCategories = newCategories.map((cat, i) => ({ ...cat, sortOrder: i + 1 }));
                          void saveCategoryOrder(reorderedCategories);
                        }
                      }}
                      disabled={index === filteredCategories.length - 1}
                      aria-label="Move down"
                    >
                      <ChevronDown className="w-5 h-5" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-4 flex justify-end">
              <Button variant="ghost" onClick={() => setReorderMode(false)}>Done Reordering</Button>
            </div>
          </div>
        ) : (
          // Normal View
          <>
            <Table
              columns={columns}
              data={filteredCategories}
              keyExtractor={cat => cat.categoryId}
              sortable
              onSort={handleSortChange}
              defaultSortKey="sortOrder"
              defaultSortDirection="asc"
              emptyMessage="No categories found"
            />

            {filteredCategories.length > 0 && (
              <div className="p-4 border-t border-border flex items-center justify-between">
                <span className="text-body-sm text-text-secondary">{totalCount} categories total</span>
                <Button variant="outline" size="sm" onClick={() => { setFilters({ search: '' }); setReorderMode(true); }}>
                  <GripVertical className="w-4 h-4 mr-1" /> Reorder
                </Button>
              </div>
            )}
          </>
        )}

        {/* Add/Edit Modal */}
        <CategoryForm
          isOpen={isCategoryFormOpen}
          onClose={() => { setIsCategoryFormOpen(false); setSelectedCategory(null); form.reset({ categoryName: '', description: '', sortOrder: categories.length + 1 }); }}
          onSubmit={handleSubmit}
          initialData={selectedCategory}
          title={selectedCategory ? 'Edit Category' : 'Add Category'}
          submitLabel={selectedCategory ? 'Save Changes' : 'Create Category'}
        />

        {/* Delete Confirm Modal */}
        <ConfirmModal
          isOpen={!!deleteConfirm}
          onClose={() => setDeleteConfirm(null)}
          onConfirm={confirmDelete}
          title="Delete Category"
          message={`Are you sure you want to delete "${deleteConfirm?.categoryName}"? This will also affect ${deleteConfirm?.productCount} product(s).`}
          confirmText="Delete"
          cancelText="Cancel"
          variant="danger"
        />
      </Card>
    </div>
  );
}