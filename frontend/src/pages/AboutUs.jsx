import SiteHeader from '../components/SiteHeader.jsx'
export default function AboutUs() {
  return (
    <>
      <div className="bg-surface text-on-surface font-body antialiased min-h-[1024px] flex flex-col">
      
        
        <div className="bg-primary text-on-primary py-2 px-6 text-center">
          <p className="font-label text-label-md">
            Welcome to Sangbe Tech – Your Trusted Technology Store in Ghana.
          </p>
        </div>
      
        
        <SiteHeader />
      
        <main className="flex-1">
          
          <section className="bg-surface-container-low py-section">
            <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 lg:grid-cols-12 items-center gap-gutter-xl">
              <div className="lg:col-span-6 flex flex-col gap-gutter-md">
                <span className="font-label text-label-md text-primary">ABOUT SANGBE TECH</span>
                <h1 className="font-display text-display-lg text-on-surface text-balance">
                  Technology Retail Built Around Trust.
                </h1>
                <p className="font-body text-body-lg text-on-surface-variant max-w-prose">
                  Sangbe Tech is a Ghanaian technology and electronics retail business focused on making quality devices accessible through transparent buying, selling, and device swapping.
                </p>
              </div>
              <div className="lg:col-span-6">
                <img src="/images/placeholder.svg" alt="Sangbe Tech electronics showcase" className="w-full rounded-xl object-cover border border-outline-variant" />
              </div>
            </div>
          </section>
      
          
          <section className="py-section bg-surface">
            <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 md:grid-cols-3 gap-gutter-lg">
              <article className="rounded-lg bg-surface-container-low border border-outline-variant p-6 flex flex-col gap-gutter-sm">
                <span className="material-symbols-outlined text-headline-md text-primary" aria-hidden="true">devices</span>
                <h2 className="font-title text-title-lg text-on-surface">What We Offer</h2>
                <p className="font-body text-body-md text-on-surface-variant">
                  Gaming consoles, games, computer accessories, and speakers and audio gear.
                </p>
              </article>
      
              <article className="rounded-lg bg-surface-container-low border border-outline-variant p-6 flex flex-col gap-gutter-sm">
                <span className="material-symbols-outlined text-headline-md text-primary" aria-hidden="true">support_agent</span>
                <h2 className="font-title text-title-lg text-on-surface">Customer-Focused</h2>
                <p className="font-body text-body-md text-on-surface-variant">
                  Clear product specifications, honest condition grading, and direct communication via WhatsApp and phone.
                </p>
              </article>
            </div>
          </section>
      
          
          <section className="py-section-sm bg-primary text-on-primary">
            <div className="max-w-7xl mx-auto px-6 flex flex-wrap items-center justify-between gap-gutter-lg">
              <div className="flex flex-col gap-gutter-xs">
                <h2 className="font-headline text-headline-md text-on-primary">Have a question for our team?</h2>
                <p className="font-body text-body-md text-on-dark-surface-variant">
                  Reach out directly on WhatsApp or visit our Contact page.
                </p>
              </div>
              <a href="/contact" className="inline-flex items-center justify-center px-6 py-3 rounded bg-surface text-primary hover:bg-primary-container font-label text-label-lg">
                Contact Sangbe Tech
              </a>
            </div>
          </section>
        </main>
      
        <footer className="bg-dark-surface text-on-dark-surface py-10">
          <div className="max-w-7xl mx-auto px-6 flex flex-wrap items-center justify-between gap-gutter-md">
            <div className="flex items-center gap-gutter-sm">
              <img src="/images/705875a212.png" alt="Sangbe Tech logo" className="w-10 h-10 rounded-full object-cover border border-outline-variant" />
              <span className="font-headline text-title-lg text-on-dark-surface">Sangbe Tech</span>
            </div>
            <p className="font-body text-body-sm text-on-dark-surface-variant">© 2026 Sangbe Tech. All rights reserved.</p>
          </div>
        </footer>
      
      
      </div>
    </>
  )
}
