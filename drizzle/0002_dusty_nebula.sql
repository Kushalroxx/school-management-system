CREATE TABLE `admission_application_subjects` (
	`application_id` integer NOT NULL,
	`academic_year_class_id` integer NOT NULL,
	`subject_id` integer NOT NULL,
	FOREIGN KEY (`application_id`,`academic_year_class_id`) REFERENCES `admission_applications`(`id`,`academic_year_class_id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`subject_id`,`academic_year_class_id`) REFERENCES `subjects`(`id`,`academic_year_class_id`) ON UPDATE no action ON DELETE restrict
);
--> statement-breakpoint
CREATE UNIQUE INDEX `admission_application_subjects_unique` ON `admission_application_subjects` (`application_id`,`subject_id`);--> statement-breakpoint
CREATE INDEX `admission_application_subjects_offering_index` ON `admission_application_subjects` (`academic_year_class_id`);--> statement-breakpoint
CREATE TABLE `admission_applications` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`user_id` text NOT NULL,
	`academic_year_class_id` integer NOT NULL,
	`stream_id` integer,
	`date_of_birth` text NOT NULL,
	`gender` text NOT NULL,
	`guardian_name` text NOT NULL,
	`guardian_phone` text NOT NULL,
	`address` text NOT NULL,
	`previous_school` text DEFAULT '' NOT NULL,
	`photo_key` text NOT NULL,
	`status` text DEFAULT 'submitted' NOT NULL,
	`admin_message` text DEFAULT '' NOT NULL,
	`reviewed_by` text,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`academic_year_class_id`) REFERENCES `academic_year_classes`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`reviewed_by`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`stream_id`,`academic_year_class_id`) REFERENCES `streams`(`id`,`academic_year_class_id`) ON UPDATE no action ON DELETE restrict,
	CONSTRAINT "admission_applications_gender_valid" CHECK("admission_applications"."gender" IN ('female', 'male', 'non_binary', 'prefer_not_to_say'))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `admission_applications_user_offering_unique` ON `admission_applications` (`user_id`,`academic_year_class_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `admission_applications_id_offering_unique` ON `admission_applications` (`id`,`academic_year_class_id`);--> statement-breakpoint
CREATE INDEX `admission_applications_status_index` ON `admission_applications` (`status`);--> statement-breakpoint
CREATE INDEX `admission_applications_offering_index` ON `admission_applications` (`academic_year_class_id`);--> statement-breakpoint
CREATE TABLE `enrollment_subjects` (
	`application_id` integer NOT NULL,
	`academic_year_class_id` integer NOT NULL,
	`subject_id` integer NOT NULL,
	FOREIGN KEY (`application_id`,`academic_year_class_id`) REFERENCES `enrollments`(`application_id`,`academic_year_class_id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`subject_id`,`academic_year_class_id`) REFERENCES `subjects`(`id`,`academic_year_class_id`) ON UPDATE no action ON DELETE restrict
);
--> statement-breakpoint
CREATE UNIQUE INDEX `enrollment_subjects_unique` ON `enrollment_subjects` (`application_id`,`subject_id`);--> statement-breakpoint
CREATE INDEX `enrollment_subjects_subject_index` ON `enrollment_subjects` (`subject_id`);--> statement-breakpoint
CREATE TABLE `enrollments` (
	`application_id` integer PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`academic_year_class_id` integer NOT NULL,
	`section_id` integer NOT NULL,
	`stream_id` integer,
	`roll_number` text NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`application_id`) REFERENCES `admission_applications`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`user_id`) REFERENCES `students`(`user_id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`application_id`,`academic_year_class_id`) REFERENCES `admission_applications`(`id`,`academic_year_class_id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`section_id`,`academic_year_class_id`) REFERENCES `sections`(`id`,`academic_year_class_id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`stream_id`,`academic_year_class_id`) REFERENCES `streams`(`id`,`academic_year_class_id`) ON UPDATE no action ON DELETE restrict
);
--> statement-breakpoint
CREATE UNIQUE INDEX `enrollments_user_offering_unique` ON `enrollments` (`user_id`,`academic_year_class_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `enrollments_id_offering_unique` ON `enrollments` (`application_id`,`academic_year_class_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `enrollments_section_roll_unique` ON `enrollments` (`section_id`,`roll_number`);--> statement-breakpoint
CREATE INDEX `enrollments_section_index` ON `enrollments` (`section_id`);--> statement-breakpoint
CREATE TABLE `students` (
	`user_id` text PRIMARY KEY NOT NULL,
	`student_number` text NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE restrict
);
--> statement-breakpoint
CREATE UNIQUE INDEX `students_student_number_unique` ON `students` (`student_number`);
--> statement-breakpoint
CREATE TRIGGER `enrollments_section_capacity_before_insert`
BEFORE INSERT ON `enrollments`
WHEN (
	SELECT COUNT(*)
	FROM `enrollments`
	WHERE `section_id` = NEW.`section_id`
) >= (
	SELECT `seat_limit`
	FROM `sections`
	WHERE `id` = NEW.`section_id`
)
BEGIN
	SELECT RAISE(ABORT, 'section capacity reached');
END;
--> statement-breakpoint
CREATE TRIGGER `enrollments_section_capacity_before_update`
BEFORE UPDATE OF `section_id` ON `enrollments`
WHEN NEW.`section_id` != OLD.`section_id`
	AND (
		SELECT COUNT(*)
		FROM `enrollments`
		WHERE `section_id` = NEW.`section_id`
			AND `application_id` != OLD.`application_id`
	) >= (
		SELECT `seat_limit`
		FROM `sections`
		WHERE `id` = NEW.`section_id`
	)
BEGIN
	SELECT RAISE(ABORT, 'section capacity reached');
END;