ALTER TABLE inventory_items
  ADD COLUMN is_archived BOOLEAN NOT NULL DEFAULT FALSE AFTER is_discontinued;
