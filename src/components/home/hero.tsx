export function Hero() {
  return (
    <section className="relative overflow-hidden bg-ink-950 py-28 md:py-44">
      <div className="relative mx-auto max-w-7xl px-6 text-center">
        {/* Top ornament */}
        <div className="mb-10 flex items-center justify-center gap-4">
          <span className="h-px w-16 bg-ink-700" />
          <span className="font-mono text-2xs uppercase tracking-widest text-ink-400">
            Est. 2026
          </span>
          <span className="h-px w-16 bg-ink-700" />
        </div>

        {/* Main headline */}
        <h1 className="font-display text-8xl md:text-10xl lg:text-11xl tracking-display text-paper leading-tighter mb-8 animate-fade-in">
          Syntax<span className="text-press-light">Press</span>
        </h1>

        {/* Subheadline */}
        <p
          className="font-display text-xl md:text-2xl text-ink-300 italic tracking-display mb-3 animate-slide-up"
          style={{ animationDelay: '100ms' }}
        >
          Artfully typeset sayings &amp; words,
        </p>
        <p
          className="font-display text-xl md:text-2xl text-ink-300 italic tracking-display mb-12 animate-slide-up"
          style={{ animationDelay: '200ms' }}
        >
          pressed onto things you actually wear.
        </p>

        {/* CTA */}
        <div
          className="flex flex-col items-center gap-4 sm:flex-row sm:justify-center animate-slide-up"
          style={{ animationDelay: '350ms' }}
        >
          <a href="/products" className="btn-press-inverted">
            Browse the Collection
          </a>
          <a href="/about" className="btn-outline-inverted">
            Our Story
          </a>
        </div>

        {/* Bottom ornament */}
        <div className="mt-20 flex items-center justify-center gap-6">
          <span className="h-px flex-1 max-w-[100px] bg-ink-800" />
          <div className="flex items-center gap-3">
            {['T-Shirts', 'Mugs', 'Stickers', 'Wall Art'].map((item, i) => (
              <span key={item}>
                <span className="font-mono text-2xs uppercase tracking-widest text-ink-500">
                  {item}
                </span>
                {i < 3 && <span className="ml-3 text-ink-700">&middot;</span>}
              </span>
            ))}
          </div>
          <span className="h-px flex-1 max-w-[100px] bg-ink-800" />
        </div>
      </div>
    </section>
  );
}
