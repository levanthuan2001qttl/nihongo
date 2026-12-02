-- Phiên bản câu hỏi là bất biến: kết quả thi cũ phải luôn trỏ đúng nội dung đã làm.
CREATE FUNCTION forbid_revision_change() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'question_revision khong duoc sua hoac xoa, hay them phien ban moi'
    USING ERRCODE = 'restrict_violation';
END;
$$;
--> statement-breakpoint
CREATE TRIGGER question_revision_immutable
BEFORE UPDATE OR DELETE ON "question_revision"
FOR EACH ROW EXECUTE FUNCTION forbid_revision_change();
