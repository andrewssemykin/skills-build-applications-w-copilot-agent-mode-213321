type Props = {
  title: string;
  description: string;
  loading?: boolean;
  emptyText?: string;
  error?: string;
  children?: React.ReactNode;
};
export function CapabilityCard({ title, description, loading, emptyText, error, children }: Props) {
  return (
    <section className="card h-100">
      <div className="card-body">
        <h2 className="h4">{title}</h2>
        <p>{description}</p>
        {loading && <p role="status">Loading {title.toLowerCase()}...</p>}
        {error && <p role="alert">Unable to load {title.toLowerCase()}: {error}</p>}
        {!loading && !error && emptyText && <p>{emptyText}</p>}
        {!loading && !error && children}
      </div>
    </section>
  );
}
