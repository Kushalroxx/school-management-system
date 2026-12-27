CREATE TABLE `fee_due_items` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`fee_due_id` integer NOT NULL,
	`fee_structure_id` integer,
	`description` text NOT NULL,
	`amount_paise` integer NOT NULL,
	FOREIGN KEY (`fee_due_id`) REFERENCES `fee_dues`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`fee_structure_id`) REFERENCES `fee_structures`(`id`) ON UPDATE no action ON DELETE set null,
	CONSTRAINT "fee_due_items_amount_nonnegative" CHECK("fee_due_items"."amount_paise" >= 0)
);
--> statement-breakpoint
CREATE INDEX `fee_due_items_due_index` ON `fee_due_items` (`fee_due_id`);--> statement-breakpoint
CREATE TABLE `fee_dues` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`application_id` integer NOT NULL,
	`user_id` text NOT NULL,
	`academic_year_class_id` integer NOT NULL,
	`semester` integer NOT NULL,
	`total_paise` integer NOT NULL,
	`paid_paise` integer DEFAULT 0 NOT NULL,
	`status` text DEFAULT 'unpaid' NOT NULL,
	`created_by` text NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`application_id`) REFERENCES `enrollments`(`application_id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`academic_year_class_id`) REFERENCES `academic_year_classes`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`created_by`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`application_id`,`academic_year_class_id`) REFERENCES `enrollments`(`application_id`,`academic_year_class_id`) ON UPDATE no action ON DELETE restrict,
	CONSTRAINT "fee_dues_semester_range" CHECK("fee_dues"."semester" BETWEEN 1 AND 12),
	CONSTRAINT "fee_dues_amounts_valid" CHECK("fee_dues"."total_paise" >= 0 AND "fee_dues"."paid_paise" >= 0 AND "fee_dues"."paid_paise" <= "fee_dues"."total_paise")
);
--> statement-breakpoint
CREATE UNIQUE INDEX `fee_dues_student_semester_unique` ON `fee_dues` (`application_id`,`semester`);--> statement-breakpoint
CREATE INDEX `fee_dues_user_index` ON `fee_dues` (`user_id`);--> statement-breakpoint
CREATE INDEX `fee_dues_status_index` ON `fee_dues` (`status`);--> statement-breakpoint
CREATE TABLE `fee_payments` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`fee_due_id` integer NOT NULL,
	`amount_paise` integer NOT NULL,
	`recorded_by` text NOT NULL,
	`recorded_at` text NOT NULL,
	FOREIGN KEY (`fee_due_id`) REFERENCES `fee_dues`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`recorded_by`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE restrict,
	CONSTRAINT "fee_payments_amount_positive" CHECK("fee_payments"."amount_paise" > 0)
);
--> statement-breakpoint
CREATE INDEX `fee_payments_due_index` ON `fee_payments` (`fee_due_id`);--> statement-breakpoint
CREATE INDEX `fee_payments_recorded_index` ON `fee_payments` (`recorded_at`);--> statement-breakpoint
CREATE TABLE `fee_receipts` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`payment_id` integer NOT NULL,
	`receipt_number` text NOT NULL,
	`student_name` text NOT NULL,
	`student_number` text NOT NULL,
	`class_name` text NOT NULL,
	`section_name` text NOT NULL,
	`semester` integer NOT NULL,
	`amount_paise` integer NOT NULL,
	`balance_paise` integer NOT NULL,
	`issued_at` text NOT NULL,
	FOREIGN KEY (`payment_id`) REFERENCES `fee_payments`(`id`) ON UPDATE no action ON DELETE restrict
);
--> statement-breakpoint
CREATE UNIQUE INDEX `fee_receipts_payment_unique` ON `fee_receipts` (`payment_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `fee_receipts_number_unique` ON `fee_receipts` (`receipt_number`);
--> statement-breakpoint
CREATE TRIGGER `fee_payments_capacity_before_insert`
BEFORE INSERT ON `fee_payments`
WHEN NEW.`amount_paise` > (
  SELECT `total_paise` - `paid_paise`
  FROM `fee_dues`
  WHERE `id` = NEW.`fee_due_id`
)
BEGIN
  SELECT RAISE(ABORT, 'payment exceeds outstanding balance');
END;
--> statement-breakpoint
CREATE TRIGGER `fee_dues_paid_after_payment_insert`
AFTER INSERT ON `fee_payments`
BEGIN
  UPDATE `fee_dues`
  SET
    `paid_paise` = (
      SELECT COALESCE(SUM(`amount_paise`), 0)
      FROM `fee_payments`
      WHERE `fee_due_id` = NEW.`fee_due_id`
    ),
    `status` = CASE
      WHEN (
        SELECT COALESCE(SUM(`amount_paise`), 0)
        FROM `fee_payments`
        WHERE `fee_due_id` = NEW.`fee_due_id`
      ) >= `total_paise` THEN 'paid'
      WHEN (
        SELECT COALESCE(SUM(`amount_paise`), 0)
        FROM `fee_payments`
        WHERE `fee_due_id` = NEW.`fee_due_id`
      ) > 0 THEN 'partly_paid'
      ELSE 'unpaid'
    END,
    `updated_at` = NEW.`recorded_at`
  WHERE `id` = NEW.`fee_due_id`;
END;
--> statement-breakpoint
CREATE TRIGGER `fee_dues_paid_after_payment_delete`
AFTER DELETE ON `fee_payments`
BEGIN
  UPDATE `fee_dues`
  SET
    `paid_paise` = (
      SELECT COALESCE(SUM(`amount_paise`), 0)
      FROM `fee_payments`
      WHERE `fee_due_id` = OLD.`fee_due_id`
    ),
    `status` = CASE
      WHEN (
        SELECT COALESCE(SUM(`amount_paise`), 0)
        FROM `fee_payments`
        WHERE `fee_due_id` = OLD.`fee_due_id`
      ) >= `total_paise` THEN 'paid'
      WHEN (
        SELECT COALESCE(SUM(`amount_paise`), 0)
        FROM `fee_payments`
        WHERE `fee_due_id` = OLD.`fee_due_id`
      ) > 0 THEN 'partly_paid'
      ELSE 'unpaid'
    END,
    `updated_at` = OLD.`recorded_at`
  WHERE `id` = OLD.`fee_due_id`;
END;
