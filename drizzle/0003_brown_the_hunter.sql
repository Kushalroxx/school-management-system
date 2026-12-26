CREATE TABLE `notices` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`academic_year_id` integer NOT NULL,
	`target_type` text NOT NULL,
	`academic_year_class_id` integer,
	`section_id` integer,
	`stream_id` integer,
	`subject_id` integer,
	`title` text NOT NULL,
	`body` text NOT NULL,
	`created_by` text NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`academic_year_id`) REFERENCES `academic_years`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`academic_year_class_id`) REFERENCES `academic_year_classes`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`created_by`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`section_id`,`academic_year_class_id`) REFERENCES `sections`(`id`,`academic_year_class_id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`stream_id`,`academic_year_class_id`) REFERENCES `streams`(`id`,`academic_year_class_id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`subject_id`,`academic_year_class_id`) REFERENCES `subjects`(`id`,`academic_year_class_id`) ON UPDATE no action ON DELETE restrict,
	CONSTRAINT "notices_target_scope_valid" CHECK(
        ("notices"."target_type" = 'school'  AND "notices"."academic_year_class_id" IS NULL     AND "notices"."section_id" IS NULL     AND "notices"."stream_id" IS NULL     AND "notices"."subject_id" IS NULL) OR
        ("notices"."target_type" = 'class'   AND "notices"."academic_year_class_id" IS NOT NULL AND "notices"."section_id" IS NULL     AND "notices"."stream_id" IS NULL     AND "notices"."subject_id" IS NULL) OR
        ("notices"."target_type" = 'section' AND "notices"."academic_year_class_id" IS NOT NULL AND "notices"."section_id" IS NOT NULL AND "notices"."stream_id" IS NULL     AND "notices"."subject_id" IS NULL) OR
        ("notices"."target_type" = 'stream'  AND "notices"."academic_year_class_id" IS NOT NULL AND "notices"."section_id" IS NULL     AND "notices"."stream_id" IS NOT NULL AND "notices"."subject_id" IS NULL) OR
        ("notices"."target_type" = 'subject' AND "notices"."academic_year_class_id" IS NOT NULL AND "notices"."section_id" IS NULL     AND "notices"."stream_id" IS NULL     AND "notices"."subject_id" IS NOT NULL)
      )
);
--> statement-breakpoint
CREATE INDEX `notices_year_created_index` ON `notices` (`academic_year_id`,`created_at`);--> statement-breakpoint
CREATE INDEX `notices_offering_index` ON `notices` (`academic_year_class_id`);