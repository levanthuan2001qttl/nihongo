import { Construction } from "lucide-react";
import Link from "next/link";

/** Trạng thái trống: nói rõ sẽ có gì và đưa ra việc làm được ngay. */
export function ComingSoon({ items }: { items: string[] }) {
  return (
    <section className="card flex flex-col items-center gap-4 border-dashed px-6 py-12 text-center">
      <span className="flex size-16 items-center justify-center rounded-full bg-primary-light text-primary">
        <Construction aria-hidden className="size-8" />
      </span>
      <h2 className="text-xl font-bold">Phần này đang được xây dựng</h2>
      <ul className="space-y-1 text-muted">
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
      <Link href="/thu" className="btn btn-primary">
        Làm thử 5 câu N5
      </Link>
    </section>
  );
}
