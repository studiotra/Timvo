// Marketing pages are dark by design; scope the dark tokens here so a saved light theme on <html> cannot reach them.
export default function MarketingLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="dark" style={{ colorScheme: "dark" }}>
      {children}
    </div>
  );
}
