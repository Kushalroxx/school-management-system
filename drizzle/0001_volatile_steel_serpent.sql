CREATE TABLE `academic_year_classes` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`academic_year_id` integer NOT NULL,
	`class_id` integer NOT NULL,
	`streams_enabled` integer DEFAULT false NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`academic_year_id`) REFERENCES `academic_years`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`class_id`) REFERENCES `classes`(`id`) ON UPDATE no action ON DELETE restrict
);
--> statement-breakpoint
CREATE UNIQUE INDEX `academic_year_classes_year_class_unique` ON `academic_year_classes` (`academic_year_id`,`class_id`);--> statement-breakpoint
CREATE INDEX `academic_year_classes_class_index` ON `academic_year_classes` (`class_id`);--> statement-breakpoint
CREATE TABLE `auth_accounts` (
	`id` text PRIMARY KEY NOT NULL,
	`account_id` text NOT NULL,
	`provider_id` text NOT NULL,
	`user_id` text NOT NULL,
	`access_token` text,
	`refresh_token` text,
	`id_token` text,
	`access_token_expires_at` integer,
	`refresh_token_expires_at` integer,
	`scope` text,
	`password` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `auth_accounts_provider_account_unique` ON `auth_accounts` (`provider_id`,`account_id`);--> statement-breakpoint
CREATE INDEX `auth_accounts_user_id_index` ON `auth_accounts` (`user_id`);--> statement-breakpoint
CREATE TABLE `auth_sessions` (
	`id` text PRIMARY KEY NOT NULL,
	`expires_at` integer NOT NULL,
	`token` text NOT NULL,
	`ip_address` text,
	`user_agent` text,
	`user_id` text NOT NULL,
	`impersonated_by` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `auth_sessions_token_unique` ON `auth_sessions` (`token`);--> statement-breakpoint
CREATE INDEX `auth_sessions_user_id_index` ON `auth_sessions` (`user_id`);--> statement-breakpoint
CREATE TABLE `auth_verifications` (
	`id` text PRIMARY KEY NOT NULL,
	`identifier` text NOT NULL,
	`value` text NOT NULL,
	`expires_at` integer NOT NULL,
	`created_at` integer,
	`updated_at` integer
);
--> statement-breakpoint
CREATE INDEX `auth_verifications_identifier_index` ON `auth_verifications` (`identifier`);--> statement-breakpoint
CREATE TABLE `board_rules` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`academic_year_class_id` integer NOT NULL,
	`board_name` text NOT NULL,
	`semester_count` integer NOT NULL,
	`minimum_languages` integer NOT NULL,
	`minimum_compulsory` integer NOT NULL,
	`minimum_electives` integer NOT NULL,
	`pass_percentage` integer NOT NULL,
	`combination_notes` text DEFAULT '' NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`academic_year_class_id`) REFERENCES `academic_year_classes`(`id`) ON UPDATE no action ON DELETE restrict,
	CONSTRAINT "board_rules_semesters_range" CHECK("board_rules"."semester_count" BETWEEN 1 AND 12),
	CONSTRAINT "board_rules_pass_percentage_range" CHECK("board_rules"."pass_percentage" BETWEEN 1 AND 100),
	CONSTRAINT "board_rules_minimum_subjects_nonnegative" CHECK("board_rules"."minimum_languages" >= 0 AND "board_rules"."minimum_compulsory" >= 0 AND "board_rules"."minimum_electives" >= 0)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `board_rules_class_unique` ON `board_rules` (`academic_year_class_id`);--> statement-breakpoint
CREATE TABLE `classes` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`name` text NOT NULL,
	`sort_order` integer NOT NULL,
	`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `classes_name_case_insensitive_unique` ON `classes` (lower("name"));--> statement-breakpoint
CREATE UNIQUE INDEX `classes_order_unique` ON `classes` (`sort_order`);--> statement-breakpoint
CREATE TABLE `fee_structures` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`academic_year_class_id` integer NOT NULL,
	`semester` integer NOT NULL,
	`stream_id` integer,
	`subject_id` integer,
	`amount_paise` integer NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`academic_year_class_id`) REFERENCES `academic_year_classes`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`stream_id`,`academic_year_class_id`) REFERENCES `streams`(`id`,`academic_year_class_id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`subject_id`,`academic_year_class_id`) REFERENCES `subjects`(`id`,`academic_year_class_id`) ON UPDATE no action ON DELETE restrict,
	CONSTRAINT "fee_structures_semester_range" CHECK("fee_structures"."semester" BETWEEN 1 AND 12),
	CONSTRAINT "fee_structures_amount_nonnegative" CHECK("fee_structures"."amount_paise" >= 0),
	CONSTRAINT "fee_structures_scope_exclusive" CHECK("fee_structures"."stream_id" IS NULL OR "fee_structures"."subject_id" IS NULL)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `fee_structures_base_scope_unique` ON `fee_structures` (`academic_year_class_id`,`semester`) WHERE "fee_structures"."stream_id" IS NULL AND "fee_structures"."subject_id" IS NULL;--> statement-breakpoint
CREATE UNIQUE INDEX `fee_structures_stream_scope_unique` ON `fee_structures` (`academic_year_class_id`,`semester`,`stream_id`) WHERE "fee_structures"."stream_id" IS NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX `fee_structures_subject_scope_unique` ON `fee_structures` (`academic_year_class_id`,`semester`,`subject_id`) WHERE "fee_structures"."subject_id" IS NOT NULL;--> statement-breakpoint
CREATE TABLE `sections` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`academic_year_class_id` integer NOT NULL,
	`name` text NOT NULL,
	`seat_limit` integer NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`academic_year_class_id`) REFERENCES `academic_year_classes`(`id`) ON UPDATE no action ON DELETE restrict,
	CONSTRAINT "sections_seat_limit_positive" CHECK("sections"."seat_limit" > 0)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `sections_class_name_unique` ON `sections` (`academic_year_class_id`,`name`);--> statement-breakpoint
CREATE UNIQUE INDEX `sections_id_offering_unique` ON `sections` (`id`,`academic_year_class_id`);--> statement-breakpoint
CREATE TABLE `streams` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`academic_year_class_id` integer NOT NULL,
	`name` text NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`academic_year_class_id`) REFERENCES `academic_year_classes`(`id`) ON UPDATE no action ON DELETE restrict
);
--> statement-breakpoint
CREATE UNIQUE INDEX `streams_class_name_unique` ON `streams` (`academic_year_class_id`,`name`);--> statement-breakpoint
CREATE UNIQUE INDEX `streams_id_offering_unique` ON `streams` (`id`,`academic_year_class_id`);--> statement-breakpoint
CREATE TABLE `subjects` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`academic_year_class_id` integer NOT NULL,
	`stream_id` integer,
	`code` text NOT NULL,
	`name` text NOT NULL,
	`category` text NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`academic_year_class_id`) REFERENCES `academic_year_classes`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`stream_id`,`academic_year_class_id`) REFERENCES `streams`(`id`,`academic_year_class_id`) ON UPDATE no action ON DELETE restrict
);
--> statement-breakpoint
CREATE UNIQUE INDEX `subjects_id_offering_unique` ON `subjects` (`id`,`academic_year_class_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `subjects_base_code_unique` ON `subjects` (`academic_year_class_id`,`code`) WHERE "subjects"."stream_id" IS NULL;--> statement-breakpoint
CREATE UNIQUE INDEX `subjects_stream_code_unique` ON `subjects` (`academic_year_class_id`,`stream_id`,`code`) WHERE "subjects"."stream_id" IS NOT NULL;--> statement-breakpoint
CREATE TABLE `teacher_assignments` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`teacher_id` integer NOT NULL,
	`section_id` integer NOT NULL,
	`subject_id` integer NOT NULL,
	`academic_year_class_id` integer NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`teacher_id`) REFERENCES `teachers`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`academic_year_class_id`) REFERENCES `academic_year_classes`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`section_id`,`academic_year_class_id`) REFERENCES `sections`(`id`,`academic_year_class_id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`subject_id`,`academic_year_class_id`) REFERENCES `subjects`(`id`,`academic_year_class_id`) ON UPDATE no action ON DELETE restrict
);
--> statement-breakpoint
CREATE UNIQUE INDEX `teacher_assignments_unique` ON `teacher_assignments` (`teacher_id`,`section_id`,`subject_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `teacher_assignments_section_subject_unique` ON `teacher_assignments` (`section_id`,`subject_id`);--> statement-breakpoint
CREATE TABLE `teachers` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`user_id` text NOT NULL,
	`employee_code` text NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `teachers_user_unique` ON `teachers` (`user_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `teachers_employee_code_unique` ON `teachers` (`employee_code`);--> statement-breakpoint
CREATE TABLE `users` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`email` text NOT NULL,
	`email_verified` integer DEFAULT false NOT NULL,
	`image` text,
	`username` text,
	`display_username` text,
	`role` text DEFAULT 'student' NOT NULL,
	`banned` integer DEFAULT false NOT NULL,
	`ban_reason` text,
	`ban_expires` integer,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `users_email_unique` ON `users` (`email`);--> statement-breakpoint
CREATE UNIQUE INDEX `users_email_case_insensitive_unique` ON `users` (lower("email"));--> statement-breakpoint
CREATE UNIQUE INDEX `users_username_unique` ON `users` (`username`);--> statement-breakpoint
CREATE INDEX `users_role_index` ON `users` (`role`);--> statement-breakpoint
CREATE UNIQUE INDEX `academic_year_single_active_unique` ON `academic_years` (`is_active`) WHERE "academic_years"."is_active" = 1;