CREATE TABLE `admit_card_exceptions` (
	`exam_id` integer NOT NULL,
	`application_id` integer NOT NULL,
	`academic_year_class_id` integer NOT NULL,
	`status` text DEFAULT 'pending' NOT NULL,
	`reason` text NOT NULL,
	`decision_note` text DEFAULT '' NOT NULL,
	`requested_by` text NOT NULL,
	`reviewed_by` text,
	`reviewed_at` text,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	PRIMARY KEY(`exam_id`, `application_id`),
	FOREIGN KEY (`academic_year_class_id`) REFERENCES `academic_year_classes`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`requested_by`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`reviewed_by`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`exam_id`,`academic_year_class_id`) REFERENCES `exams`(`id`,`academic_year_class_id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`application_id`,`academic_year_class_id`) REFERENCES `enrollments`(`application_id`,`academic_year_class_id`) ON UPDATE no action ON DELETE restrict,
	CONSTRAINT "admit_card_exceptions_status_valid" CHECK("admit_card_exceptions"."status" IN ('pending', 'approved', 'rejected'))
);
--> statement-breakpoint
CREATE INDEX `admit_card_exceptions_status_index` ON `admit_card_exceptions` (`status`);