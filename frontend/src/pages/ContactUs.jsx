import SiteHeader from '../components/SiteHeader.jsx'
export default function ContactUs() {
  return (
    <>
      <div className="bg-surface text-on-surface font-body antialiased min-h-[1024px] flex flex-col">
      
        
        <div className="bg-primary text-on-primary py-2 px-6 text-center">
          <p className="font-label text-label-md">
            Welcome to Sangbe Tech – Your Trusted Technology Store in Ghana.
          </p>
        </div>
      
        
        <SiteHeader />
      
        <main className="flex-1 bg-surface-container-low py-section-sm">
          <div className="max-w-7xl mx-auto px-6 flex flex-col gap-gutter-xl">
            <div className="flex flex-col gap-gutter-xs">
              <h1 className="font-headline text-headline-lg text-on-surface">Contact Sangbe Tech</h1>
              <p className="font-body text-body-md text-on-surface-variant">
                Reach out for product availability, order support, or device trade-in enquiries.
              </p>
            </div>
      
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
              
              <section className="lg:col-span-7 rounded-lg bg-surface border border-outline-variant p-6 flex flex-col gap-gutter-md">
                <h2 className="font-title text-title-lg text-on-surface">Send Us a Message</h2>
                <form className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
                  <label className="flex flex-col gap-gutter-xs">
                    <span className="font-label text-label-md text-on-surface">Full Name</span>
                    <input type="text" required className="rounded border border-outline-variant bg-surface px-3 py-2.5 font-body text-body-md text-on-surface placeholder:text-on-surface-variant focus:border-primary focus-visible:ring-2 focus-visible:ring-primary focus:outline-none"/>
                  </label>
                  <label className="flex flex-col gap-gutter-xs">
                    <span className="font-label text-label-md text-on-surface">Phone Number</span>
                    <input type="tel" required className="rounded border border-outline-variant bg-surface px-3 py-2.5 font-body text-body-md text-on-surface placeholder:text-on-surface-variant focus:border-primary focus-visible:ring-2 focus-visible:ring-primary focus:outline-none"/>
                  </label>
                  <label className="flex flex-col gap-gutter-xs sm:col-span-2">
                    <span className="font-label text-label-md text-on-surface">Email Address</span>
                    <input type="email" required className="rounded border border-outline-variant bg-surface px-3 py-2.5 font-body text-body-md text-on-surface placeholder:text-on-surface-variant focus:border-primary focus-visible:ring-2 focus-visible:ring-primary focus:outline-none"/>
                  </label>
                  <label className="flex flex-col gap-gutter-xs sm:col-span-2">
                    <span className="font-label text-label-md text-on-surface">Message</span>
                    <textarea rows="4" required className="rounded border border-outline-variant bg-surface px-3 py-2.5 font-body text-body-md text-on-surface placeholder:text-on-surface-variant focus:border-primary focus-visible:ring-2 focus-visible:ring-primary focus:outline-none"></textarea>
                  </label>
                  <div className="sm:col-span-2">
                    <button type="submit" className="w-full py-3.5 px-6 rounded bg-primary text-on-primary hover:bg-primary-hover font-label text-label-lg">
                      Send Message
                    </button>
                  </div>
                </form>
              </section>
      
              
              <aside className="lg:col-span-5 flex flex-col gap-gutter-lg">
                <div className="rounded-lg bg-primary text-on-primary p-6 flex flex-col gap-gutter-sm">
                  <h2 className="font-title text-title-lg text-on-primary">Fastest Response on WhatsApp</h2>
                  <p className="font-body text-body-md text-on-dark-surface-variant">
                    Chat directly with Sangbe Tech for stock checks, photos, or trade-in questions.
                  </p>
                  <a href="#whatsapp" className="inline-flex items-center justify-center gap-gutter-sm px-5 py-3 rounded bg-surface text-primary hover:bg-primary-container font-label text-label-lg w-fit mt-1">
                    <span className="material-symbols-outlined text-title-md" aria-hidden="true">chat</span>
                    Chat on WhatsApp
                  </a>
                </div>
      
                <div className="rounded-lg bg-surface border border-outline-variant p-6 flex flex-col gap-gutter-sm">
                  <h2 className="font-title text-title-lg text-on-surface">Store Information</h2>
                  <p className="font-body text-body-md text-on-surface-variant">Phone: +233 XX XXX XXXX (Placeholder)</p>
                  <p className="font-body text-body-md text-on-surface-variant">Email: support@sangbetech.example (Placeholder)</p>
                  <p className="font-body text-body-md text-on-surface-variant">Location: Accra, Ghana (Placeholder)</p>
                  <p className="font-body text-body-md text-on-surface-variant">Hours: Mon–Sat, 9:00 AM – 6:00 PM (Placeholder)</p>
      
                  <div className="mt-2 rounded-md bg-surface-container-low border border-outline-variant p-6 text-center flex flex-col items-center gap-gutter-xs">
                    <span className="material-symbols-outlined text-headline-md text-primary" aria-hidden="true">location_on</span>
                    <span className="font-label text-label-md text-on-surface">Google Maps Location Placeholder</span>
                  </div>
                </div>
              </aside>
            </div>
          </div>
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
