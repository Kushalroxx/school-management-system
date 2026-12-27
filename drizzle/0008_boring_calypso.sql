CREATE TABLE `attendance_records` (
	`application_id` integer NOT NULL,
	`academic_year_class_id` integer NOT NULL,
	`section_id` integer NOT NULL,
	`attendance_date` text NOT NULL,
	`status` text DEFAULT 'present' NOT NULL,
	`marked_by` text NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	PRIMARY KEY(`application_id`, `attendance_date`),
	FOREIGN KEY (`academic_year_class_id`) REFERENCES `academic_year_classes`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`marked_by`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`application_id`,`academic_year_class_id`) REFERENCES `enrollments`(`application_id`,`academic_year_class_id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`section_id`,`academic_year_class_id`) REFERENCES `sections`(`id`,`academic_year_class_id`) ON UPDATE no action ON DELETE restrict
);
--> statement-breakpoint
CREATE INDEX `attendance_section_date_index` ON `attendance_records` (`section_id`,`attendance_date`);