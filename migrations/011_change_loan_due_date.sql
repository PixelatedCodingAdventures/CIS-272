-- Convert loan due dates to calendar dates while preserving existing records.
-- Update the constraint to compare calendar dates instead of timestamps.
ALTER TABLE loans
    DROP CHECK chk_loans_due_date,
    MODIFY COLUMN due_date DATE NOT NULL,
    ADD CONSTRAINT chk_loans_due_date
        CHECK (due_date >= DATE(checkout_date));