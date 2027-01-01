import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Voronyz — Contact",
  description:
    "Contact Voronyz — 3D-printed footwear questions, partnerships, and support.",
  alternates: { canonical: "/contact" },
};

export default function ContactPage() {
  return (
    <div className="studio-white-page bg-[#FFFFFF]">
      {/* Hero — pure white studio */}
      <div className="relative overflow-hidden bg-[#FFFFFF]">
        <div className="relative container py-24 text-center">
          <h1 className="text-4xl md:text-6xl font-bold text-[#111111] mb-6">
            Get In Touch
          </h1>
          <p className="text-xl text-[#374151] max-w-2xl mx-auto leading-relaxed">
            Ready to step into the future of footwear? We&apos;d love to hear from you.
            Whether you&apos;re interested in our products, partnership opportunities, or joining our team.
          </p>
        </div>
      </div>

      {/* Contact Methods */}
      <div className="container py-20">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-16">
          {/* Contact Form Section */}
          <div>
            <h2 className="text-2xl font-bold text-[#111111] mb-6">Send us a message</h2>
            <form className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-[#374151] mb-2">First name</label>
                  <input
                    type="text"
                    className="w-full px-4 py-3 border border-neutral-500 rounded-[2px] focus:ring-2 focus:ring-black focus:border-transparent text-[#111111]"
                    placeholder="John"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#374151] mb-2">Last name</label>
                  <input
                    type="text"
                    className="w-full px-4 py-3 border border-neutral-500 rounded-[2px] focus:ring-2 focus:ring-black focus:border-transparent text-[#111111]"
                    placeholder="Doe"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-[#374151] mb-2">Email</label>
                <input
                  type="email"
                  className="w-full px-4 py-3 border border-neutral-500 rounded-[2px] focus:ring-2 focus:ring-black focus:border-transparent text-[#111111]"
                  placeholder="john@example.com"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-[#374151] mb-2">Subject</label>
                <select className="w-full px-4 py-3 border border-neutral-500 rounded-[2px] focus:ring-2 focus:ring-black focus:border-transparent text-[#111111]">
                  <option>General Inquiry</option>
                  <option>Product Questions</option>
                  <option>Partnership Opportunities</option>
                  <option>Affiliate / Influencer Application</option>
                  <option>Media Inquiry</option>
                  <option>Career Opportunity</option>
                  <option>Technical Support</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-[#374151] mb-2">Message</label>
                <textarea
                  rows={6}
                  className="w-full px-4 py-3 border border-neutral-500 rounded-[2px] focus:ring-2 focus:ring-black focus:border-transparent resize-none text-[#111111]"
                  placeholder="Tell us what's on your mind..."
                />
              </div>

              <button
                type="submit"
                className="w-full bg-black text-white py-3 px-6 rounded-[2px] hover:bg-neutral-800 transition-colors font-medium"
              >
                Send Message
              </button>
            </form>
          </div>

          {/* Contact Info & Social */}
          <div className="space-y-8">
            <div>
              <h2 className="text-2xl font-bold text-[#111111] mb-6">Contact Information</h2>

              <div className="space-y-4">
                <div className="flex items-start gap-3">
                  <div className="w-7 h-7 border border-neutral-300 rounded-[2px] flex items-center justify-center flex-shrink-0 mt-0.5 bg-[#FFFFFF] text-[#111111]">
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="1.75" viewBox="0 0 24 24" aria-hidden>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                    </svg>
                  </div>
                  <div>
                    <div className="font-medium text-[#111111]">Email</div>
                    <div className="flex flex-col gap-1">
                      <a href="mailto:maximus.chapman.23@gmail.com" className="text-[#374151] hover:text-black transition-colors">
                        maximus.chapman.23@gmail.com
                      </a>
                      <a href="mailto:voronyzfootwear@gmail.com" className="text-[#374151] hover:text-black transition-colors">
                        voronyzfootwear@gmail.com
                      </a>
                    </div>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="w-7 h-7 border border-neutral-300 rounded-[2px] flex items-center justify-center flex-shrink-0 mt-0.5 bg-[#FFFFFF] text-[#111111]">
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="1.75" viewBox="0 0 24 24" aria-hidden>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                    </svg>
                  </div>
                  <div>
                    <div className="font-medium text-[#111111]">Phone</div>
                    <a href="tel:+12066788381" className="text-[#374151] hover:text-black transition-colors">
                      206 678 8381
                    </a>
                  </div>
                </div>
              </div>
            </div>

            {/* Social Media */}
            <div>
              <h3 className="text-xl font-bold text-[#111111] mb-4">Follow Us</h3>
              <p className="text-[#374151] mb-6">
                Stay updated with our latest innovations, behind-the-scenes content, and footwear insights.
              </p>

              <div className="grid grid-cols-2 gap-4">
                <SocialCard
                  platform="Instagram"
                  handle="@voronyz"
                  url="https://instagram.com/voronyz"
                  icon={
                    <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/>
                    </svg>
                  }
                  description="Daily updates on our 3D printing process and custom footwear designs"
                />
                <SocialCard
                  platform="X (Twitter)"
                  handle="@voronyz"
                  url="https://x.com/voronyz"
                  icon={
                    <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
                    </svg>
                  }
                  description="Industry insights, tech updates, and real-time company news"
                />
                <SocialCard
                  platform="TikTok"
                  handle="@voronyz"
                  url="https://www.tiktok.com/@voronyz"
                  icon={
                    <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z"/>
                    </svg>
                  }
                  description="Short clips of new drops, behind-the-scenes 3D printing, and footwear in motion"
                />
              </div>
            </div>

          </div>
        </div>
      </div>

      {/* FAQ Section */}
      <div className="bg-[#FFFFFF] py-20 border-t border-neutral-200">
        <div className="container">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-[#111111] mb-4">Frequently Asked Questions</h2>
            <p className="text-[#374151] max-w-2xl mx-auto">
              Quick answers to common questions about our products and services.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-4xl mx-auto">
            <FAQItem
              question="How long does custom production take?"
              answer="Most orders are printed within under 7 business days before shipping. We currently ship within the US only."
            />
            <FAQItem
              question="Do you offer size exchanges?"
              answer={
                <>
                  Custom products are made to order and exchanges are not available. Please use our{" "}
                  <Link href="/size-guide" className="underline underline-offset-2 hover:text-neutral-900">
                    size guide
                  </Link>{" "}
                  for the best fit.
                </>
              }
            />
            <FAQItem
              question="Are your shoes waterproof?"
              answer="They're water-resistant and easy to clean. Avoid extended high-heat exposure."
            />
            <FAQItem
              question="Do you ship internationally?"
              answer="We currently only ship within the United States. Domestic US shipping is free on all orders!"
            />
          </div>
        </div>
      </div>

      {/* Bottom CTA — pure white studio */}
      <div className="bg-[#FFFFFF] py-16 border-t border-neutral-200">
        <div className="container text-center">
          <h2 className="text-2xl font-bold text-[#111111] mb-4">Ready to Get Started?</h2>
          <p className="text-[#374151] mb-6 max-w-xl mx-auto">
            Join thousands of satisfied customers who&apos;ve discovered the perfect fit for their feet.
          </p>
          <Link
            href="/products"
            className="inline-flex items-center gap-2 px-8 py-4 bg-black text-white rounded-[2px] hover:bg-neutral-800 transition-colors font-medium"
          >
            Shop Our Products
            <span>→</span>
          </Link>
        </div>
      </div>
    </div>
  );
}

function SocialCard({ platform, handle, url, icon, description }: {
  platform: string;
  handle: string;
  url: string;
  icon: React.ReactNode;
  description: string;
}) {
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className="block p-4 bg-white rounded-[2px] border border-neutral-200 hover:shadow-md transition-shadow"
    >
      <div className="flex items-center gap-3 mb-2">
        <div className="text-[#111111]">{icon}</div>
        <div>
          <div className="font-medium text-[#111111]">{platform}</div>
          <div className="text-sm text-[#374151]">{handle}</div>
        </div>
      </div>
      <p className="text-sm text-[#374151]">{description}</p>
    </a>
  );
}

function FAQItem({
  question,
  answer,
}: {
  question: string;
  answer: ReactNode;
}) {
  return (
    <div className="bg-white p-6 rounded-[2px] border border-neutral-200">
      <h3 className="font-medium text-[#111111] mb-2">{question}</h3>
      <p className="text-sm text-[#374151]">{answer}</p>
    </div>
  );
}
