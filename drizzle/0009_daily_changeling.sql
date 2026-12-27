CREATE TABLE `result_publications` (
	`exam_id` integer PRIMARY KEY NOT NULL,
	`published_by` text NOT NULL,
	`published_at` text NOT NULL,
	`version` integer DEFAULT 1 NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`exam_id`) REFERENCES `exams`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`published_by`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE restrict
);
--> statement-breakpoint
CREATE TABLE `student_result_subjects` (
	`exam_id` integer NOT NULL,
	`application_id` integer NOT NULL,
	`paper_id` integer NOT NULL,
	`subject_id` integer NOT NULL,
	`max_marks` integer NOT NULL,
	`score` integer,
	`is_absent` integer DEFAULT false NOT NULL,
	`percentage` integer NOT NULL,
	`grade` text NOT NULL,
	`passed` integer NOT NULL,
	PRIMARY KEY(`exam_id`, `application_id`, `paper_id`),
	FOREIGN KEY (`paper_id`) REFERENCES `papers`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`subject_id`) REFERENCES `subjects`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`exam_id`,`application_id`) REFERENCES `student_results`(`exam_id`,`application_id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `student_result_subjects_paper_index` ON `student_result_subjects` (`paper_id`);--> statement-breakpoint
CREATE TABLE `student_results` (
	`exam_id` integer NOT NULL,
	`application_id` integer NOT NULL,
	`academic_year_class_id` integer NOT NULL,
	`total_score` integer NOT NULL,
	`total_max_marks` integer NOT NULL,
	`percentage` integer NOT NULL,
	`grade` text NOT NULL,
	`passed` integer NOT NULL,
	`subject_count` integer NOT NULL,
	`created_at` text NOT NULL,
	PRIMARY KEY(`exam_id`, `application_id`),
	FOREIGN KEY (`exam_id`) REFERENCES `result_publications`(`exam_id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`application_id`,`academic_year_class_id`) REFERENCES `enrollments`(`application_id`,`academic_year_class_id`) ON UPDATE no action ON DELETE restrict
);
--> statement-breakpoint
CREATE INDEX `student_results_application_index` ON `student_results` (`application_id`);