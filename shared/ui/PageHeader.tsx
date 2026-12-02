export function PageHeader({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <header>
      <h1 className="text-3xl leading-tight font-bold">{title}</h1>
      <p className="mt-1 text-muted">{description}</p>
    </header>
  );
}
