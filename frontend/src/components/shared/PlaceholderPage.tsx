
interface Props {
  title: string
  description?: string
}

export function PlaceholderPage({ title, description }: Props) {
  return (
    <section className="space-y-2">
      <h1 className="text-2xl font-semibold text-text-primary">{title}</h1>
      <p className="text-text-secondary">{description ?? 'This module will be implemented in a later phase.'}</p>
    </section>
  )
}
