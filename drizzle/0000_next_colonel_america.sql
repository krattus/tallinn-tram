CREATE TABLE `runs` (
	`id` text PRIMARY KEY NOT NULL,
	`board` text NOT NULL,
	`name` text NOT NULL,
	`score` integer NOT NULL,
	`seconds` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `standings` ON `runs` (`board`,`score`);