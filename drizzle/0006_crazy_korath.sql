CREATE TABLE `marks` (
	`paper_id` integer NOT NULL,
	`application_id` integer NOT NULL,
	`academic_year_class_id` integer NOT NULL,
	`subject_id` integer NOT NULL,
	`score` integer,
	`is_absent` integer DEFAULT false NOT NULL,
	`entered_by` text NOT NULL,
	`updated_by` text NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	PRIMARY KEY(`paper_id`, `application_id`),
	FOREIGN KEY (`entered_by`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`updated_by`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`paper_id`,`academic_year_class_id`,`subject_id`) REFERENCES `papers`(`id`,`academic_year_class_id`,`subject_id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`application_id`,`academic_year_class_id`) REFERENCES `enrollments`(`application_id`,`academic_year_class_id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`application_id`,`subject_id`) REFERENCES `enrollment_subjects`(`application_id`,`subject_id`) ON UPDATE no action ON DELETE restrict,
	CONSTRAINT "marks_value_valid" CHECK(
        ("marks"."is_absent" = 1 AND "marks"."score" IS NULL) OR
        ("marks"."is_absent" = 0 AND "marks"."score" IS NOT NULL AND "marks"."score" >= 0)
      )
);
--> statement-breakpoint
CREATE INDEX `marks_application_index` ON `marks` (`application_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `papers_id_offering_subject_unique` ON `papers` (`id`,`academic_year_class_id`,`subject_id`);