CREATE TYPE "public"."ai_feature" AS ENUM('explanation', 'chat', 'content_draft');--> statement-breakpoint
CREATE TYPE "public"."ai_role" AS ENUM('user', 'assistant');--> statement-breakpoint
CREATE TYPE "public"."attempt_mode" AS ENUM('learn', 'speed', 'exam');--> statement-breakpoint
CREATE TYPE "public"."attempt_status" AS ENUM('in_progress', 'submitted', 'expired', 'abandoned');--> statement-breakpoint
CREATE TYPE "public"."exam_kind" AS ENUM('trial', 'diagnostic', 'mini', 'full');--> statement-breakpoint
CREATE TYPE "public"."passage_kind" AS ENUM('reading', 'listening_script');--> statement-breakpoint
CREATE TYPE "public"."lesson_category" AS ENUM('vocabulary', 'kanji', 'grammar', 'reading', 'listening', 'strategy');--> statement-breakpoint
CREATE TYPE "public"."report_reason" AS ENUM('wrong_answer', 'typo', 'bad_explanation', 'media_problem', 'other');--> statement-breakpoint
CREATE TYPE "public"."report_status" AS ENUM('open', 'resolved', 'dismissed');--> statement-breakpoint
CREATE TYPE "public"."review_decision" AS ENUM('approved', 'changes_requested', 'rejected');--> statement-breakpoint
CREATE TYPE "public"."review_entity" AS ENUM('question_revision', 'vocabulary_sense', 'kanji', 'grammar_point', 'example_sentence', 'lesson', 'ai_explanation');--> statement-breakpoint
CREATE TYPE "public"."content_origin" AS ENUM('imported', 'ai', 'human');--> statement-breakpoint
CREATE TYPE "public"."jlpt_level" AS ENUM('N5', 'N4', 'N3', 'N2', 'N1');--> statement-breakpoint
CREATE TYPE "public"."jlpt_section" AS ENUM('moji_goi', 'bunpou', 'dokkai', 'choukai');--> statement-breakpoint
CREATE TYPE "public"."publish_status" AS ENUM('draft', 'in_review', 'published', 'archived');--> statement-breakpoint
CREATE TYPE "public"."question_type" AS ENUM('kanji_reading', 'orthography', 'word_formation', 'context', 'paraphrase', 'usage', 'grammar_form', 'sentence_composition', 'text_grammar', 'reading_short', 'reading_medium', 'reading_long', 'reading_integrated', 'reading_thematic', 'info_retrieval', 'listening_task', 'listening_point', 'listening_outline', 'listening_expression', 'listening_response', 'listening_integrated');--> statement-breakpoint
CREATE TYPE "public"."review_status" AS ENUM('unreviewed', 'approved', 'rejected');--> statement-breakpoint
CREATE TYPE "public"."score_group" AS ENUM('language_knowledge', 'reading', 'language_reading', 'listening');--> statement-breakpoint
CREATE TYPE "public"."progress_status" AS ENUM('started', 'completed');--> statement-breakpoint
CREATE TYPE "public"."import_status" AS ENUM('running', 'succeeded', 'failed');--> statement-breakpoint
CREATE TYPE "public"."media_kind" AS ENUM('audio', 'image', 'stroke_svg');--> statement-breakpoint
CREATE TABLE "ai_conversation" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"user_id" text NOT NULL,
	"revision_id" uuid,
	"title" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "ai_daily_quota" (
	"user_id" text NOT NULL,
	"day" date NOT NULL,
	"feature" "ai_feature" NOT NULL,
	"used" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "ai_daily_quota_user_id_day_feature_pk" PRIMARY KEY("user_id","day","feature"),
	CONSTRAINT "ai_daily_quota_used_chk" CHECK ("ai_daily_quota"."used" >= 0)
);
--> statement-breakpoint
CREATE TABLE "ai_explanation" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"revision_id" uuid NOT NULL,
	"locale" text DEFAULT 'vi' NOT NULL,
	"model" text NOT NULL,
	"prompt_version" text NOT NULL,
	"content" jsonb NOT NULL,
	"status" "review_status" DEFAULT 'unreviewed' NOT NULL,
	"batch_id" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "ai_explanation_unq" UNIQUE("revision_id","locale","prompt_version","model")
);
--> statement-breakpoint
CREATE TABLE "ai_message" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"conversation_id" uuid NOT NULL,
	"role" "ai_role" NOT NULL,
	"content" jsonb NOT NULL,
	"model" text,
	"stop_reason" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "ai_usage" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"user_id" text,
	"feature" "ai_feature" NOT NULL,
	"model" text NOT NULL,
	"input_tokens" integer DEFAULT 0 NOT NULL,
	"output_tokens" integer DEFAULT 0 NOT NULL,
	"cache_read_tokens" integer DEFAULT 0 NOT NULL,
	"cache_write_tokens" integer DEFAULT 0 NOT NULL,
	"cost_micro_usd" bigint NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "attempt" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"user_id" text NOT NULL,
	"exam_id" uuid,
	"level" "jlpt_level" NOT NULL,
	"mode" "attempt_mode" NOT NULL,
	"status" "attempt_status" DEFAULT 'in_progress' NOT NULL,
	"result" jsonb,
	"started_at" timestamp with time zone DEFAULT now() NOT NULL,
	"submitted_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "attempt_answer" (
	"attempt_id" uuid NOT NULL,
	"position" smallint NOT NULL,
	"revision_id" uuid NOT NULL,
	"choice_index" smallint,
	"is_correct" boolean,
	"flagged" boolean DEFAULT false NOT NULL,
	"time_ms" integer,
	"answered_at" timestamp with time zone,
	CONSTRAINT "attempt_answer_attempt_id_position_pk" PRIMARY KEY("attempt_id","position"),
	CONSTRAINT "attempt_answer_revision_unq" UNIQUE("attempt_id","revision_id"),
	CONSTRAINT "attempt_answer_choice_chk" CHECK ("attempt_answer"."choice_index" is null or "attempt_answer"."choice_index" between 0 and 3)
);
--> statement-breakpoint
CREATE TABLE "attempt_section" (
	"attempt_id" uuid NOT NULL,
	"section_id" uuid NOT NULL,
	"started_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deadline_at" timestamp with time zone,
	"submitted_at" timestamp with time zone,
	CONSTRAINT "attempt_section_attempt_id_section_id_pk" PRIMARY KEY("attempt_id","section_id")
);
--> statement-breakpoint
CREATE TABLE "exam" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"slug" text NOT NULL,
	"level" "jlpt_level" NOT NULL,
	"kind" "exam_kind" NOT NULL,
	"title" text NOT NULL,
	"description" text,
	"source_id" uuid NOT NULL,
	"status" "publish_status" DEFAULT 'draft' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "exam_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "exam_item" (
	"section_id" uuid NOT NULL,
	"position" smallint NOT NULL,
	"revision_id" uuid NOT NULL,
	CONSTRAINT "exam_item_section_id_position_pk" PRIMARY KEY("section_id","position"),
	CONSTRAINT "exam_item_revision_unq" UNIQUE("section_id","revision_id")
);
--> statement-breakpoint
CREATE TABLE "exam_section" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"exam_id" uuid NOT NULL,
	"position" smallint NOT NULL,
	"title" text NOT NULL,
	"duration_seconds" integer,
	CONSTRAINT "exam_section_position_unq" UNIQUE("exam_id","position"),
	CONSTRAINT "exam_section_duration_chk" CHECK ("exam_section"."duration_seconds" is null or "exam_section"."duration_seconds" > 0)
);
--> statement-breakpoint
CREATE TABLE "passage" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"external_key" text NOT NULL,
	"level" "jlpt_level" NOT NULL,
	"kind" "passage_kind" NOT NULL,
	"body" text NOT NULL,
	"translation_vi" text,
	"audio_asset_id" uuid,
	"image_asset_id" uuid,
	"source_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "passage_external_key_unique" UNIQUE("external_key")
);
--> statement-breakpoint
CREATE TABLE "question" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"external_key" text NOT NULL,
	"level" "jlpt_level" NOT NULL,
	"section" "jlpt_section" NOT NULL,
	"type" "question_type" NOT NULL,
	"status" "publish_status" DEFAULT 'draft' NOT NULL,
	"published_revision_id" uuid,
	"source_id" uuid NOT NULL,
	"created_by" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "question_external_key_unique" UNIQUE("external_key"),
	CONSTRAINT "question_published_has_revision_chk" CHECK ("question"."status" <> 'published' or "question"."published_revision_id" is not null)
);
--> statement-breakpoint
CREATE TABLE "question_revision" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"question_id" uuid NOT NULL,
	"version" integer NOT NULL,
	"instruction_ja" text NOT NULL,
	"instruction_vi" text NOT NULL,
	"stem" text NOT NULL,
	"choices" jsonb NOT NULL,
	"answer_index" smallint NOT NULL,
	"explanation" jsonb NOT NULL,
	"extra" jsonb,
	"passage_id" uuid,
	"audio_asset_id" uuid,
	"image_asset_id" uuid,
	"content_hash" text NOT NULL,
	"created_by" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "question_revision_version_unq" UNIQUE("question_id","version"),
	CONSTRAINT "question_revision_owner_unq" UNIQUE("id","question_id"),
	CONSTRAINT "question_revision_choices_chk" CHECK (case when jsonb_typeof("question_revision"."choices") = 'array'
          then jsonb_array_length("question_revision"."choices") between 3 and 4
            and "question_revision"."answer_index" >= 0
            and "question_revision"."answer_index" < jsonb_array_length("question_revision"."choices")
          else false end)
);
--> statement-breakpoint
CREATE TABLE "question_target" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"question_id" uuid NOT NULL,
	"vocabulary_id" uuid,
	"kanji_literal" text,
	"grammar_point_id" uuid,
	CONSTRAINT "question_target_one_chk" CHECK (num_nonnulls("question_target"."vocabulary_id", "question_target"."kanji_literal", "question_target"."grammar_point_id") = 1)
);
--> statement-breakpoint
CREATE TABLE "account" (
	"id" text PRIMARY KEY NOT NULL,
	"account_id" text NOT NULL,
	"provider_id" text NOT NULL,
	"user_id" text NOT NULL,
	"access_token" text,
	"refresh_token" text,
	"id_token" text,
	"access_token_expires_at" timestamp,
	"refresh_token_expires_at" timestamp,
	"scope" text,
	"password" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp NOT NULL
);
--> statement-breakpoint
CREATE TABLE "session" (
	"id" text PRIMARY KEY NOT NULL,
	"expires_at" timestamp NOT NULL,
	"token" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp NOT NULL,
	"ip_address" text,
	"user_agent" text,
	"user_id" text NOT NULL,
	"impersonated_by" text,
	CONSTRAINT "session_token_unique" UNIQUE("token")
);
--> statement-breakpoint
CREATE TABLE "user" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"email_verified" boolean DEFAULT false NOT NULL,
	"image" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	"is_anonymous" boolean DEFAULT false,
	"role" text,
	"banned" boolean DEFAULT false,
	"ban_reason" text,
	"ban_expires" timestamp,
	CONSTRAINT "user_email_unique" UNIQUE("email")
);
--> statement-breakpoint
CREATE TABLE "verification" (
	"id" text PRIMARY KEY NOT NULL,
	"identifier" text NOT NULL,
	"value" text NOT NULL,
	"expires_at" timestamp NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "example_sentence" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"source_id" uuid NOT NULL,
	"external_id" text,
	"text_ja" text NOT NULL,
	"text_vi" text,
	"text_vi_origin" "content_origin",
	"credit" text,
	"audio_asset_id" uuid,
	"status" "publish_status" DEFAULT 'draft' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "grammar_example" (
	"grammar_point_id" uuid NOT NULL,
	"example_id" uuid NOT NULL,
	CONSTRAINT "grammar_example_grammar_point_id_example_id_pk" PRIMARY KEY("grammar_point_id","example_id")
);
--> statement-breakpoint
CREATE TABLE "grammar_point" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"slug" text NOT NULL,
	"level" "jlpt_level" NOT NULL,
	"pattern" text NOT NULL,
	"structure" text,
	"meaning_vi" text NOT NULL,
	"explanation_vi" text,
	"source_id" uuid NOT NULL,
	"status" "publish_status" DEFAULT 'draft' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "grammar_point_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "kanji" (
	"literal" text PRIMARY KEY NOT NULL,
	"source_id" uuid NOT NULL,
	"level" "jlpt_level",
	"level_source_id" uuid,
	"onyomi" text[] DEFAULT '{}' NOT NULL,
	"kunyomi" text[] DEFAULT '{}' NOT NULL,
	"meanings_en" text[] DEFAULT '{}' NOT NULL,
	"meaning_vi" text,
	"meaning_vi_origin" "content_origin",
	"han_viet" text[] DEFAULT '{}' NOT NULL,
	"han_viet_source_id" uuid,
	"han_viet_review" "review_status" DEFAULT 'unreviewed' NOT NULL,
	"stroke_count" smallint,
	"radical" smallint,
	"school_grade" smallint,
	"frequency_rank" integer,
	"stroke_asset_id" uuid,
	"status" "publish_status" DEFAULT 'draft' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "kanji_literal_chk" CHECK (char_length("kanji"."literal") = 1)
);
--> statement-breakpoint
CREATE TABLE "lesson" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"slug" text NOT NULL,
	"level" "jlpt_level" NOT NULL,
	"category" "lesson_category" NOT NULL,
	"title" text NOT NULL,
	"summary" text,
	"body" jsonb NOT NULL,
	"position" integer DEFAULT 0 NOT NULL,
	"source_id" uuid NOT NULL,
	"status" "publish_status" DEFAULT 'draft' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "lesson_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "lesson_item" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"lesson_id" uuid NOT NULL,
	"position" integer NOT NULL,
	"vocabulary_id" uuid,
	"kanji_literal" text,
	"grammar_point_id" uuid,
	CONSTRAINT "lesson_item_position_unq" UNIQUE("lesson_id","position"),
	CONSTRAINT "lesson_item_one_target_chk" CHECK (num_nonnulls("lesson_item"."vocabulary_id", "lesson_item"."kanji_literal", "lesson_item"."grammar_point_id") = 1)
);
--> statement-breakpoint
CREATE TABLE "vocabulary" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"source_id" uuid NOT NULL,
	"external_id" text NOT NULL,
	"headword" text NOT NULL,
	"reading" text NOT NULL,
	"part_of_speech" text[] DEFAULT '{}' NOT NULL,
	"is_common" boolean DEFAULT false NOT NULL,
	"level" "jlpt_level",
	"level_source_id" uuid,
	"han_viet" text,
	"han_viet_origin" "content_origin",
	"audio_asset_id" uuid,
	"status" "publish_status" DEFAULT 'draft' NOT NULL,
	"removed_at_source" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "vocabulary_source_external_unq" UNIQUE("source_id","external_id")
);
--> statement-breakpoint
CREATE TABLE "vocabulary_example" (
	"vocabulary_id" uuid NOT NULL,
	"example_id" uuid NOT NULL,
	CONSTRAINT "vocabulary_example_vocabulary_id_example_id_pk" PRIMARY KEY("vocabulary_id","example_id")
);
--> statement-breakpoint
CREATE TABLE "vocabulary_form" (
	"vocabulary_id" uuid NOT NULL,
	"text" text NOT NULL,
	"is_kana" boolean NOT NULL,
	CONSTRAINT "vocabulary_form_vocabulary_id_text_pk" PRIMARY KEY("vocabulary_id","text")
);
--> statement-breakpoint
CREATE TABLE "vocabulary_kanji" (
	"vocabulary_id" uuid NOT NULL,
	"position" smallint NOT NULL,
	"kanji_literal" text NOT NULL,
	CONSTRAINT "vocabulary_kanji_vocabulary_id_position_pk" PRIMARY KEY("vocabulary_id","position")
);
--> statement-breakpoint
CREATE TABLE "vocabulary_sense" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"vocabulary_id" uuid NOT NULL,
	"locale" text NOT NULL,
	"position" smallint NOT NULL,
	"glosses" text[] NOT NULL,
	"source_id" uuid NOT NULL,
	"origin" "content_origin" NOT NULL,
	"review_status" "review_status" DEFAULT 'unreviewed' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "vocabulary_sense_unq" UNIQUE("vocabulary_id","locale","position"),
	CONSTRAINT "vocabulary_sense_locale_chk" CHECK ("vocabulary_sense"."locale" in ('vi', 'en')),
	CONSTRAINT "vocabulary_sense_glosses_chk" CHECK (cardinality("vocabulary_sense"."glosses") > 0)
);
--> statement-breakpoint
CREATE TABLE "audit_log" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "audit_log_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"actor_id" text,
	"action" text NOT NULL,
	"entity_type" text NOT NULL,
	"entity_id" text NOT NULL,
	"changes" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "content_report" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"reporter_id" text,
	"question_id" uuid NOT NULL,
	"revision_id" uuid NOT NULL,
	"reason" "report_reason" NOT NULL,
	"message" text,
	"status" "report_status" DEFAULT 'open' NOT NULL,
	"resolved_by" text,
	"resolved_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "content_review" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"entity_type" "review_entity" NOT NULL,
	"entity_id" text NOT NULL,
	"reviewer_id" text NOT NULL,
	"decision" "review_decision" NOT NULL,
	"comment" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "bookmark" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"user_id" text NOT NULL,
	"question_id" uuid,
	"vocabulary_id" uuid,
	"kanji_literal" text,
	"grammar_point_id" uuid,
	"note" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "bookmark_one_item_chk" CHECK (num_nonnulls("bookmark"."question_id", "bookmark"."vocabulary_id", "bookmark"."kanji_literal", "bookmark"."grammar_point_id") = 1)
);
--> statement-breakpoint
CREATE TABLE "learner_profile" (
	"user_id" text PRIMARY KEY NOT NULL,
	"target_level" "jlpt_level" DEFAULT 'N5' NOT NULL,
	"exam_date" date,
	"daily_minutes" smallint DEFAULT 20 NOT NULL,
	"timezone" text DEFAULT 'Asia/Ho_Chi_Minh' NOT NULL,
	"settings" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "learner_daily_minutes_chk" CHECK ("learner_profile"."daily_minutes" between 5 and 600)
);
--> statement-breakpoint
CREATE TABLE "lesson_progress" (
	"user_id" text NOT NULL,
	"lesson_id" uuid NOT NULL,
	"status" "progress_status" DEFAULT 'started' NOT NULL,
	"completed_at" timestamp with time zone,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "lesson_progress_user_id_lesson_id_pk" PRIMARY KEY("user_id","lesson_id")
);
--> statement-breakpoint
CREATE TABLE "mistake" (
	"user_id" text NOT NULL,
	"question_id" uuid NOT NULL,
	"wrong_count" integer DEFAULT 1 NOT NULL,
	"last_wrong_at" timestamp with time zone DEFAULT now() NOT NULL,
	"resolved_at" timestamp with time zone,
	CONSTRAINT "mistake_user_id_question_id_pk" PRIMARY KEY("user_id","question_id")
);
--> statement-breakpoint
CREATE TABLE "srs_card" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"user_id" text NOT NULL,
	"vocabulary_id" uuid,
	"kanji_literal" text,
	"grammar_point_id" uuid,
	"due" timestamp with time zone DEFAULT now() NOT NULL,
	"stability" double precision DEFAULT 0 NOT NULL,
	"difficulty" double precision DEFAULT 0 NOT NULL,
	"scheduled_days" integer DEFAULT 0 NOT NULL,
	"learning_steps" smallint DEFAULT 0 NOT NULL,
	"reps" integer DEFAULT 0 NOT NULL,
	"lapses" integer DEFAULT 0 NOT NULL,
	"state" smallint DEFAULT 0 NOT NULL,
	"last_review" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "srs_card_one_item_chk" CHECK (num_nonnulls("srs_card"."vocabulary_id", "srs_card"."kanji_literal", "srs_card"."grammar_point_id") = 1),
	CONSTRAINT "srs_card_state_chk" CHECK ("srs_card"."state" between 0 and 3)
);
--> statement-breakpoint
CREATE TABLE "srs_review" (
	"id" uuid PRIMARY KEY NOT NULL,
	"card_id" uuid NOT NULL,
	"rating" smallint NOT NULL,
	"state" smallint NOT NULL,
	"due" timestamp with time zone NOT NULL,
	"stability" double precision NOT NULL,
	"difficulty" double precision NOT NULL,
	"scheduled_days" integer NOT NULL,
	"learning_steps" smallint NOT NULL,
	"reviewed_at" timestamp with time zone NOT NULL,
	CONSTRAINT "srs_review_rating_chk" CHECK ("srs_review"."rating" between 1 and 4)
);
--> statement-breakpoint
CREATE TABLE "study_day" (
	"user_id" text NOT NULL,
	"day" date NOT NULL,
	"seconds" integer DEFAULT 0 NOT NULL,
	"reviews" integer DEFAULT 0 NOT NULL,
	"answers" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "study_day_user_id_day_pk" PRIMARY KEY("user_id","day")
);
--> statement-breakpoint
CREATE TABLE "content_source" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"code" text NOT NULL,
	"name" text NOT NULL,
	"homepage_url" text,
	"license" text NOT NULL,
	"license_url" text,
	"attribution" text NOT NULL,
	"license_verified" boolean DEFAULT false NOT NULL,
	"refresh_every_days" integer,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "content_source_code_unique" UNIQUE("code")
);
--> statement-breakpoint
CREATE TABLE "import_run" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"source_id" uuid NOT NULL,
	"status" "import_status" DEFAULT 'running' NOT NULL,
	"source_version" text,
	"stats" jsonb,
	"error" text,
	"started_at" timestamp with time zone DEFAULT now() NOT NULL,
	"finished_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "media_asset" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"kind" "media_kind" NOT NULL,
	"storage_key" text NOT NULL,
	"mime_type" text NOT NULL,
	"byte_size" integer NOT NULL,
	"duration_ms" integer,
	"sha256" text NOT NULL,
	"source_id" uuid NOT NULL,
	"credit" text,
	"created_by" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "media_asset_storage_key_unique" UNIQUE("storage_key"),
	CONSTRAINT "media_asset_sha256_unique" UNIQUE("sha256")
);
--> statement-breakpoint
ALTER TABLE "ai_conversation" ADD CONSTRAINT "ai_conversation_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ai_conversation" ADD CONSTRAINT "ai_conversation_revision_id_question_revision_id_fk" FOREIGN KEY ("revision_id") REFERENCES "public"."question_revision"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ai_daily_quota" ADD CONSTRAINT "ai_daily_quota_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ai_explanation" ADD CONSTRAINT "ai_explanation_revision_id_question_revision_id_fk" FOREIGN KEY ("revision_id") REFERENCES "public"."question_revision"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ai_message" ADD CONSTRAINT "ai_message_conversation_id_ai_conversation_id_fk" FOREIGN KEY ("conversation_id") REFERENCES "public"."ai_conversation"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ai_usage" ADD CONSTRAINT "ai_usage_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "attempt" ADD CONSTRAINT "attempt_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "attempt" ADD CONSTRAINT "attempt_exam_id_exam_id_fk" FOREIGN KEY ("exam_id") REFERENCES "public"."exam"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "attempt_answer" ADD CONSTRAINT "attempt_answer_attempt_id_attempt_id_fk" FOREIGN KEY ("attempt_id") REFERENCES "public"."attempt"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "attempt_answer" ADD CONSTRAINT "attempt_answer_revision_id_question_revision_id_fk" FOREIGN KEY ("revision_id") REFERENCES "public"."question_revision"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "attempt_section" ADD CONSTRAINT "attempt_section_attempt_id_attempt_id_fk" FOREIGN KEY ("attempt_id") REFERENCES "public"."attempt"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "attempt_section" ADD CONSTRAINT "attempt_section_section_id_exam_section_id_fk" FOREIGN KEY ("section_id") REFERENCES "public"."exam_section"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "exam" ADD CONSTRAINT "exam_source_id_content_source_id_fk" FOREIGN KEY ("source_id") REFERENCES "public"."content_source"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "exam_item" ADD CONSTRAINT "exam_item_section_id_exam_section_id_fk" FOREIGN KEY ("section_id") REFERENCES "public"."exam_section"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "exam_item" ADD CONSTRAINT "exam_item_revision_id_question_revision_id_fk" FOREIGN KEY ("revision_id") REFERENCES "public"."question_revision"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "exam_section" ADD CONSTRAINT "exam_section_exam_id_exam_id_fk" FOREIGN KEY ("exam_id") REFERENCES "public"."exam"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "passage" ADD CONSTRAINT "passage_audio_asset_id_media_asset_id_fk" FOREIGN KEY ("audio_asset_id") REFERENCES "public"."media_asset"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "passage" ADD CONSTRAINT "passage_image_asset_id_media_asset_id_fk" FOREIGN KEY ("image_asset_id") REFERENCES "public"."media_asset"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "passage" ADD CONSTRAINT "passage_source_id_content_source_id_fk" FOREIGN KEY ("source_id") REFERENCES "public"."content_source"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "question" ADD CONSTRAINT "question_source_id_content_source_id_fk" FOREIGN KEY ("source_id") REFERENCES "public"."content_source"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "question" ADD CONSTRAINT "question_created_by_user_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "question" ADD CONSTRAINT "question_published_revision_fk" FOREIGN KEY ("published_revision_id","id") REFERENCES "public"."question_revision"("id","question_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "question_revision" ADD CONSTRAINT "question_revision_question_id_question_id_fk" FOREIGN KEY ("question_id") REFERENCES "public"."question"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "question_revision" ADD CONSTRAINT "question_revision_passage_id_passage_id_fk" FOREIGN KEY ("passage_id") REFERENCES "public"."passage"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "question_revision" ADD CONSTRAINT "question_revision_audio_asset_id_media_asset_id_fk" FOREIGN KEY ("audio_asset_id") REFERENCES "public"."media_asset"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "question_revision" ADD CONSTRAINT "question_revision_image_asset_id_media_asset_id_fk" FOREIGN KEY ("image_asset_id") REFERENCES "public"."media_asset"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "question_target" ADD CONSTRAINT "question_target_question_id_question_id_fk" FOREIGN KEY ("question_id") REFERENCES "public"."question"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "question_target" ADD CONSTRAINT "question_target_vocabulary_id_vocabulary_id_fk" FOREIGN KEY ("vocabulary_id") REFERENCES "public"."vocabulary"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "question_target" ADD CONSTRAINT "question_target_kanji_literal_kanji_literal_fk" FOREIGN KEY ("kanji_literal") REFERENCES "public"."kanji"("literal") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "question_target" ADD CONSTRAINT "question_target_grammar_point_id_grammar_point_id_fk" FOREIGN KEY ("grammar_point_id") REFERENCES "public"."grammar_point"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "account" ADD CONSTRAINT "account_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "session" ADD CONSTRAINT "session_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "example_sentence" ADD CONSTRAINT "example_sentence_source_id_content_source_id_fk" FOREIGN KEY ("source_id") REFERENCES "public"."content_source"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "example_sentence" ADD CONSTRAINT "example_sentence_audio_asset_id_media_asset_id_fk" FOREIGN KEY ("audio_asset_id") REFERENCES "public"."media_asset"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "grammar_example" ADD CONSTRAINT "grammar_example_grammar_point_id_grammar_point_id_fk" FOREIGN KEY ("grammar_point_id") REFERENCES "public"."grammar_point"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "grammar_example" ADD CONSTRAINT "grammar_example_example_id_example_sentence_id_fk" FOREIGN KEY ("example_id") REFERENCES "public"."example_sentence"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "grammar_point" ADD CONSTRAINT "grammar_point_source_id_content_source_id_fk" FOREIGN KEY ("source_id") REFERENCES "public"."content_source"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "kanji" ADD CONSTRAINT "kanji_source_id_content_source_id_fk" FOREIGN KEY ("source_id") REFERENCES "public"."content_source"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "kanji" ADD CONSTRAINT "kanji_level_source_id_content_source_id_fk" FOREIGN KEY ("level_source_id") REFERENCES "public"."content_source"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "kanji" ADD CONSTRAINT "kanji_han_viet_source_id_content_source_id_fk" FOREIGN KEY ("han_viet_source_id") REFERENCES "public"."content_source"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "kanji" ADD CONSTRAINT "kanji_stroke_asset_id_media_asset_id_fk" FOREIGN KEY ("stroke_asset_id") REFERENCES "public"."media_asset"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lesson" ADD CONSTRAINT "lesson_source_id_content_source_id_fk" FOREIGN KEY ("source_id") REFERENCES "public"."content_source"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lesson_item" ADD CONSTRAINT "lesson_item_lesson_id_lesson_id_fk" FOREIGN KEY ("lesson_id") REFERENCES "public"."lesson"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lesson_item" ADD CONSTRAINT "lesson_item_vocabulary_id_vocabulary_id_fk" FOREIGN KEY ("vocabulary_id") REFERENCES "public"."vocabulary"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lesson_item" ADD CONSTRAINT "lesson_item_kanji_literal_kanji_literal_fk" FOREIGN KEY ("kanji_literal") REFERENCES "public"."kanji"("literal") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lesson_item" ADD CONSTRAINT "lesson_item_grammar_point_id_grammar_point_id_fk" FOREIGN KEY ("grammar_point_id") REFERENCES "public"."grammar_point"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "vocabulary" ADD CONSTRAINT "vocabulary_source_id_content_source_id_fk" FOREIGN KEY ("source_id") REFERENCES "public"."content_source"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "vocabulary" ADD CONSTRAINT "vocabulary_level_source_id_content_source_id_fk" FOREIGN KEY ("level_source_id") REFERENCES "public"."content_source"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "vocabulary" ADD CONSTRAINT "vocabulary_audio_asset_id_media_asset_id_fk" FOREIGN KEY ("audio_asset_id") REFERENCES "public"."media_asset"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "vocabulary_example" ADD CONSTRAINT "vocabulary_example_vocabulary_id_vocabulary_id_fk" FOREIGN KEY ("vocabulary_id") REFERENCES "public"."vocabulary"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "vocabulary_example" ADD CONSTRAINT "vocabulary_example_example_id_example_sentence_id_fk" FOREIGN KEY ("example_id") REFERENCES "public"."example_sentence"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "vocabulary_form" ADD CONSTRAINT "vocabulary_form_vocabulary_id_vocabulary_id_fk" FOREIGN KEY ("vocabulary_id") REFERENCES "public"."vocabulary"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "vocabulary_kanji" ADD CONSTRAINT "vocabulary_kanji_vocabulary_id_vocabulary_id_fk" FOREIGN KEY ("vocabulary_id") REFERENCES "public"."vocabulary"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "vocabulary_kanji" ADD CONSTRAINT "vocabulary_kanji_kanji_literal_kanji_literal_fk" FOREIGN KEY ("kanji_literal") REFERENCES "public"."kanji"("literal") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "vocabulary_sense" ADD CONSTRAINT "vocabulary_sense_vocabulary_id_vocabulary_id_fk" FOREIGN KEY ("vocabulary_id") REFERENCES "public"."vocabulary"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "vocabulary_sense" ADD CONSTRAINT "vocabulary_sense_source_id_content_source_id_fk" FOREIGN KEY ("source_id") REFERENCES "public"."content_source"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "audit_log" ADD CONSTRAINT "audit_log_actor_id_user_id_fk" FOREIGN KEY ("actor_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "content_report" ADD CONSTRAINT "content_report_reporter_id_user_id_fk" FOREIGN KEY ("reporter_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "content_report" ADD CONSTRAINT "content_report_question_id_question_id_fk" FOREIGN KEY ("question_id") REFERENCES "public"."question"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "content_report" ADD CONSTRAINT "content_report_revision_id_question_revision_id_fk" FOREIGN KEY ("revision_id") REFERENCES "public"."question_revision"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "content_report" ADD CONSTRAINT "content_report_resolved_by_user_id_fk" FOREIGN KEY ("resolved_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "content_review" ADD CONSTRAINT "content_review_reviewer_id_user_id_fk" FOREIGN KEY ("reviewer_id") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bookmark" ADD CONSTRAINT "bookmark_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bookmark" ADD CONSTRAINT "bookmark_question_id_question_id_fk" FOREIGN KEY ("question_id") REFERENCES "public"."question"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bookmark" ADD CONSTRAINT "bookmark_vocabulary_id_vocabulary_id_fk" FOREIGN KEY ("vocabulary_id") REFERENCES "public"."vocabulary"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bookmark" ADD CONSTRAINT "bookmark_kanji_literal_kanji_literal_fk" FOREIGN KEY ("kanji_literal") REFERENCES "public"."kanji"("literal") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bookmark" ADD CONSTRAINT "bookmark_grammar_point_id_grammar_point_id_fk" FOREIGN KEY ("grammar_point_id") REFERENCES "public"."grammar_point"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learner_profile" ADD CONSTRAINT "learner_profile_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lesson_progress" ADD CONSTRAINT "lesson_progress_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lesson_progress" ADD CONSTRAINT "lesson_progress_lesson_id_lesson_id_fk" FOREIGN KEY ("lesson_id") REFERENCES "public"."lesson"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "mistake" ADD CONSTRAINT "mistake_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "mistake" ADD CONSTRAINT "mistake_question_id_question_id_fk" FOREIGN KEY ("question_id") REFERENCES "public"."question"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "srs_card" ADD CONSTRAINT "srs_card_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "srs_card" ADD CONSTRAINT "srs_card_vocabulary_id_vocabulary_id_fk" FOREIGN KEY ("vocabulary_id") REFERENCES "public"."vocabulary"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "srs_card" ADD CONSTRAINT "srs_card_kanji_literal_kanji_literal_fk" FOREIGN KEY ("kanji_literal") REFERENCES "public"."kanji"("literal") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "srs_card" ADD CONSTRAINT "srs_card_grammar_point_id_grammar_point_id_fk" FOREIGN KEY ("grammar_point_id") REFERENCES "public"."grammar_point"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "srs_review" ADD CONSTRAINT "srs_review_card_id_srs_card_id_fk" FOREIGN KEY ("card_id") REFERENCES "public"."srs_card"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "study_day" ADD CONSTRAINT "study_day_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "import_run" ADD CONSTRAINT "import_run_source_id_content_source_id_fk" FOREIGN KEY ("source_id") REFERENCES "public"."content_source"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "media_asset" ADD CONSTRAINT "media_asset_source_id_content_source_id_fk" FOREIGN KEY ("source_id") REFERENCES "public"."content_source"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "media_asset" ADD CONSTRAINT "media_asset_created_by_user_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "ai_conversation_user_idx" ON "ai_conversation" USING btree ("user_id","updated_at");--> statement-breakpoint
CREATE INDEX "ai_explanation_queue_idx" ON "ai_explanation" USING btree ("status","created_at");--> statement-breakpoint
CREATE INDEX "ai_message_conversation_idx" ON "ai_message" USING btree ("conversation_id","created_at");--> statement-breakpoint
CREATE INDEX "ai_usage_time_idx" ON "ai_usage" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "ai_usage_user_idx" ON "ai_usage" USING btree ("user_id","created_at");--> statement-breakpoint
CREATE INDEX "attempt_user_idx" ON "attempt" USING btree ("user_id","started_at");--> statement-breakpoint
CREATE UNIQUE INDEX "attempt_one_open_per_exam_idx" ON "attempt" USING btree ("user_id","exam_id") WHERE "attempt"."status" = 'in_progress' and "attempt"."exam_id" is not null;--> statement-breakpoint
CREATE INDEX "attempt_answer_revision_idx" ON "attempt_answer" USING btree ("revision_id");--> statement-breakpoint
CREATE INDEX "exam_listing_idx" ON "exam" USING btree ("level","kind","status");--> statement-breakpoint
CREATE INDEX "question_bank_idx" ON "question" USING btree ("level","type","status");--> statement-breakpoint
CREATE INDEX "question_target_question_idx" ON "question_target" USING btree ("question_id");--> statement-breakpoint
CREATE INDEX "account_userId_idx" ON "account" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "session_userId_idx" ON "session" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "verification_identifier_idx" ON "verification" USING btree ("identifier");--> statement-breakpoint
CREATE UNIQUE INDEX "example_source_external_idx" ON "example_sentence" USING btree ("source_id","external_id") WHERE "example_sentence"."external_id" is not null;--> statement-breakpoint
CREATE INDEX "grammar_point_level_idx" ON "grammar_point" USING btree ("level","status");--> statement-breakpoint
CREATE INDEX "kanji_level_idx" ON "kanji" USING btree ("level","status");--> statement-breakpoint
CREATE INDEX "lesson_listing_idx" ON "lesson" USING btree ("level","category","position");--> statement-breakpoint
CREATE INDEX "vocabulary_level_idx" ON "vocabulary" USING btree ("level","status");--> statement-breakpoint
CREATE INDEX "vocabulary_headword_idx" ON "vocabulary" USING btree ("headword");--> statement-breakpoint
CREATE INDEX "vocabulary_reading_idx" ON "vocabulary" USING btree ("reading");--> statement-breakpoint
CREATE INDEX "vocabulary_form_text_idx" ON "vocabulary_form" USING btree ("text");--> statement-breakpoint
CREATE INDEX "vocabulary_kanji_literal_idx" ON "vocabulary_kanji" USING btree ("kanji_literal");--> statement-breakpoint
CREATE INDEX "audit_log_entity_idx" ON "audit_log" USING btree ("entity_type","entity_id");--> statement-breakpoint
CREATE INDEX "content_report_queue_idx" ON "content_report" USING btree ("status","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "content_report_one_open_idx" ON "content_report" USING btree ("reporter_id","revision_id","reason") WHERE "content_report"."status" = 'open';--> statement-breakpoint
CREATE INDEX "content_review_entity_idx" ON "content_review" USING btree ("entity_type","entity_id");--> statement-breakpoint
CREATE INDEX "bookmark_user_idx" ON "bookmark" USING btree ("user_id","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "bookmark_question_idx" ON "bookmark" USING btree ("user_id","question_id") WHERE "bookmark"."question_id" is not null;--> statement-breakpoint
CREATE UNIQUE INDEX "bookmark_vocabulary_idx" ON "bookmark" USING btree ("user_id","vocabulary_id") WHERE "bookmark"."vocabulary_id" is not null;--> statement-breakpoint
CREATE UNIQUE INDEX "bookmark_kanji_idx" ON "bookmark" USING btree ("user_id","kanji_literal") WHERE "bookmark"."kanji_literal" is not null;--> statement-breakpoint
CREATE UNIQUE INDEX "bookmark_grammar_idx" ON "bookmark" USING btree ("user_id","grammar_point_id") WHERE "bookmark"."grammar_point_id" is not null;--> statement-breakpoint
CREATE INDEX "mistake_open_idx" ON "mistake" USING btree ("user_id","resolved_at");--> statement-breakpoint
CREATE INDEX "srs_card_due_idx" ON "srs_card" USING btree ("user_id","due");--> statement-breakpoint
CREATE UNIQUE INDEX "srs_card_vocabulary_idx" ON "srs_card" USING btree ("user_id","vocabulary_id") WHERE "srs_card"."vocabulary_id" is not null;--> statement-breakpoint
CREATE UNIQUE INDEX "srs_card_kanji_idx" ON "srs_card" USING btree ("user_id","kanji_literal") WHERE "srs_card"."kanji_literal" is not null;--> statement-breakpoint
CREATE UNIQUE INDEX "srs_card_grammar_idx" ON "srs_card" USING btree ("user_id","grammar_point_id") WHERE "srs_card"."grammar_point_id" is not null;--> statement-breakpoint
CREATE INDEX "srs_review_card_idx" ON "srs_review" USING btree ("card_id","reviewed_at");--> statement-breakpoint
CREATE INDEX "import_run_source_idx" ON "import_run" USING btree ("source_id","started_at");--> statement-breakpoint
CREATE UNIQUE INDEX "import_run_one_running_idx" ON "import_run" USING btree ("source_id") WHERE "import_run"."status" = 'running';