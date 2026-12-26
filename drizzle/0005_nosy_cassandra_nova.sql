CREATE TABLE `exams` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`academic_year_class_id` integer NOT NULL,
	`semester` integer NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`academic_year_class_id`) REFERENCES `academic_year_classes`(`id`) ON UPDATE no action ON DELETE restrict,
	CONSTRAINT "exams_semester_range" CHECK("exams"."semester" BETWEEN 1 AND 12)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `exams_id_offering_unique` ON `exams` (`id`,`academic_year_class_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `exams_class_semester_unique` ON `exams` (`academic_year_class_id`,`semester`);--> statement-breakpoint
CREATE TABLE `papers` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`exam_id` integer NOT NULL,
	`academic_year_class_id` integer NOT NULL,
	`subject_id` integer NOT NULL,
	`exam_date` text NOT NULL,
	`start_time` text NOT NULL,
	`end_time` text NOT NULL,
	`max_marks` integer NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`academic_year_class_id`) REFERENCES `academic_year_classes`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`exam_id`,`academic_year_class_id`) REFERENCES `exams`(`id`,`academic_year_class_id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`subject_id`,`academic_year_class_id`) REFERENCES `subjects`(`id`,`academic_year_class_id`) ON UPDATE no action ON DELETE restrict,
	CONSTRAINT "papers_max_marks_positive" CHECK("papers"."max_marks" > 0),
	CONSTRAINT "papers_time_range" CHECK("papers"."end_time" > "papers"."start_time")
);
--> statement-breakpoint
CREATE UNIQUE INDEX `papers_exam_subject_unique` ON `papers` (`exam_id`,`subject_id`);--> statement-breakpoint
CREATE INDEX `papers_subject_index` ON `papers` (`subject_id`);