const FEATURES = [
  'Все встречи в одном списке',
  'Ближайшая встреча всегда перед глазами',
  'Светлая и тёмная тема',
];

export default function AuthLayout({ children }: LayoutProps<'/'>) {
  return (
    <div className="grid flex-1 lg:grid-cols-2">
      <aside className="hidden flex-col justify-center gap-8 bg-accent p-16 text-accent-foreground lg:flex">
        <p className="text-4xl font-semibold tracking-tight">Video Meetings</p>
        <ul className="flex flex-col gap-4 text-lg">
          {FEATURES.map((feature) => (
            <li key={feature} className="flex items-center gap-3">
              <span
                aria-hidden="true"
                className="size-2 shrink-0 rounded-full bg-current"
              />
              {feature}
            </li>
          ))}
        </ul>
      </aside>
      <main className="flex items-center justify-center px-4 py-12">
        {children}
      </main>
    </div>
  );
}
