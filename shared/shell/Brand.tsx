import Link from "next/link";
import { SITE_NAME } from "@/shared/config/site";

export function Brand() {
  return (
    <Link href="/hom-nay" className="flex min-h-11 items-center gap-2 font-bold">
      <span
        aria-hidden
        lang="ja"
        className="flex size-9 items-center justify-center rounded-xl bg-primary text-lg text-white"
      >
        あ
      </span>
      <span className="max-[359px]:sr-only">{SITE_NAME}</span>
    </Link>
  );
}
