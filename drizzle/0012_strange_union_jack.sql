CREATE TABLE `student_promotion_subjects` (
	`promotion_id` integer NOT NULL,
	`subject_id` integer NOT NULL,
	PRIMARY KEY(`promotion_id`, `subject_id`),
	FOREIGN KEY (`promotion_id`) REFERENCES `student_promotions`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`subject_id`) REFERENCES `subjects`(`id`) ON UPDATE no action ON DELETE restrict
);
--> statement-breakpoint
CREATE INDEX `student_promotion_subjects_subject_index` ON `student_promotion_subjects` (`subject_id`);--> statement-breakpoint
CREATE TABLE `student_promotions` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`source_academic_year_id` integer NOT NULL,
	`source_academic_year_class_id` integer NOT NULL,
	`source_application_id` integer NOT NULL,
	`user_id` text NOT NULL,
	`decision` text NOT NULL,
	`status` text NOT NULL,
	`target_academic_year_id` integer,
	`target_academic_year_class_id` integer,
	`target_stream_id` integer,
	`target_section_id` integer,
	`target_application_id` integer,
	`placed_at` text,
	`created_by` text NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`source_academic_year_id`) REFERENCES `academic_years`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`source_academic_year_class_id`) REFERENCES `academic_year_classes`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`target_academic_year_id`) REFERENCES `academic_years`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`target_academic_year_class_id`) REFERENCES `academic_year_classes`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`target_application_id`) REFERENCES `admission_applications`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`created_by`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`source_application_id`,`source_academic_year_class_id`) REFERENCES `enrollments`(`application_id`,`academic_year_class_id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`target_stream_id`,`target_academic_year_class_id`) REFERENCES `streams`(`id`,`academic_year_class_id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`target_section_id`,`target_academic_year_class_id`) REFERENCES `sections`(`id`,`academic_year_class_id`) ON UPDATE no action ON DELETE restrict
);
--> statement-breakpoint
CREATE UNIQUE INDEX `student_promotions_source_application_unique` ON `student_promotions` (`source_application_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `student_promotions_target_application_unique` ON `student_promotions` (`target_application_id`);--> statement-breakpoint
CREATE INDEX `student_promotions_source_year_index` ON `student_promotions` (`source_academic_year_id`);--> statement-breakpoint
CREATE INDEX `student_promotions_user_index` ON `student_promotions` (`user_id`);--> statement-breakpoint
ALTER TABLE `admission_applications` ADD `source` text DEFAULT 'admission' NOT NULL;--> statement-breakpoint
ALTER TABLE `students` ADD `status` text DEFAULT 'active' NOT NULL;--> statement-breakpoint
ALTER TABLE `students` ADD `status_changed_at` text;--> statement-breakpoint
ALTER TABLE `students` ADD `exit_reason` text;--> statement-breakpoint
CREATE INDEX `students_status_index` ON `students` (`status`);