import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Voronyz — Careers",
  description:
    "Careers at Voronyz — help engineer the future of next-generation 3D-printed footwear.",
  alternates: { canonical: "/careers" },
};

export default function CareersPage() {
  return (
    <div className="studio-white-page bg-[#FFFFFF]">
      {/* Hero — pure white studio, no hero-bg overlay */}
      <div className="relative overflow-hidden bg-[#FFFFFF]">
        <div className="relative container py-24 text-center">
          <h1 className="text-4xl md:text-6xl font-bold text-[#111111] mb-6">
            Join the Future of<br />
            Footwear Innovation
          </h1>
          <p className="text-xl text-[#374151] max-w-2xl mx-auto leading-relaxed">
            We&apos;re pioneering the next generation of custom footwear through cutting-edge 3D printing technology.
            Help us revolutionize how the world thinks about comfort, performance, and sustainability.
          </p>
        </div>
      </div>


      {/* Open Positions */}
      <div className="bg-[#FFFFFF] py-20 border-t border-neutral-200">
        <div className="container">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold text-[#111111] mb-4">Open Positions</h2>
            <p className="text-[#374151] max-w-2xl mx-auto">
              We&apos;re always looking for talented individuals who share our passion for innovation and design.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <JobCard
              title="Senior 3D Printing Engineer"
              department="Engineering"
              location="Dallas, Texas"
              type="Full-time"
              description="Lead the development of our 3D printing processes and optimize material formulations for footwear applications."
            />
            <JobCard
              title="Product Designer"
              department="Design"
              location="Dallas, Texas"
              type="Full-time"
              description="Design the next generation of custom footwear, working at the intersection of fashion, technology, and biomechanics."
            />
            <JobCard
              title="Marketing Engineer"
              department="Marketing"
              location="Dallas, Texas"
              type="Full-time"
              description="Build the platform that powers our custom footwear scanning, design, and manufacturing pipeline."
            />
            <JobCard
              title="Operations Manager"
              department="Operations"
              location="Dallas, Texas"
              type="Full-time"
              description="Scale our manufacturing operations while maintaining our commitment to quality and sustainability."
            />
          </div>

          <div className="text-center mt-12">
            <p className="text-[#374151] mb-4">
              Don&apos;t see your role? We&apos;re always interested in meeting talented people.
            </p>
            <Link
              href="/contact"
              className="inline-flex items-center gap-2 px-6 py-3 bg-black text-white rounded-[2px] hover:bg-neutral-800 transition-colors"
            >
              Get In Touch
              <span className="text-sm">→</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Culture Section */}
      <div className="container py-20">
        <div className="text-center mb-16">
          <h2 className="text-3xl font-bold text-[#111111] mb-4">Our Culture</h2>
          <p className="text-[#374151] max-w-2xl mx-auto">
            We believe in fostering a collaborative environment where creativity thrives and innovation is celebrated.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-12">
          <div>
            <h3 className="text-2xl font-semibold text-[#111111] mb-4">Work-Life Balance</h3>
            <p className="text-[#374151] leading-relaxed mb-6">
              We understand that great work comes from happy, well-rested people. That&apos;s why we offer flexible hours
              and the ability to work from anywhere in the world.
            </p>
            <ul className="space-y-2 text-[#374151]">
              <li className="flex items-center gap-2">
                <span className="w-2 h-2 bg-neutral-400 rounded-[2px]"></span>
                Flexible remote work options
              </li>
              <li className="flex items-center gap-2">
                <span className="w-2 h-2 bg-neutral-400 rounded-[2px]"></span>
                Health and wellness benefits
              </li>
            </ul>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-12 mt-20">
          <div>
            <h3 className="text-2xl font-semibold text-[#111111] mb-4">Continuous Learning</h3>
            <p className="text-[#374151] leading-relaxed mb-6">
              Technology moves fast, and so do we. We provide ongoing training, conference attendance,
              and resources to keep our team at the forefront of 3D printing and footwear innovation.
            </p>
            <ul className="space-y-2 text-[#374151]">
              <li className="flex items-center gap-2">
                <span className="w-2 h-2 bg-neutral-400 rounded-[2px]"></span>
                Professional development budget
              </li>
              <li className="flex items-center gap-2">
                <span className="w-2 h-2 bg-neutral-400 rounded-[2px]"></span>
                Conference and workshop attendance
              </li>
              <li className="flex items-center gap-2">
                <span className="w-2 h-2 bg-neutral-400 rounded-[2px]"></span>
                Access to latest tools and software
              </li>
            </ul>
          </div>
        </div>
      </div>

      {/* Bottom CTA — pure white studio */}
      <div className="bg-[#FFFFFF] py-20 border-t border-neutral-200">
        <div className="container text-center">
          <h2 className="text-3xl font-bold text-[#111111] mb-4">Ready to Make an Impact?</h2>
          <p className="text-[#374151] mb-8 max-w-2xl mx-auto">
            Join us in shaping the future of footwear. We&apos;re looking for passionate individuals
            who want to push boundaries and create something extraordinary.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link
              href="/contact"
              className="inline-flex items-center justify-center gap-2 px-8 py-4 bg-black text-white rounded-[2px] hover:bg-neutral-800 transition-colors font-medium"
            >
              Apply Now
              <span>→</span>
            </Link>
            <Link
              href="/about"
              className="inline-flex items-center justify-center gap-2 px-8 py-4 border border-neutral-300 text-[#111111] rounded-[2px] hover:bg-neutral-50 transition-colors font-medium"
            >
              Learn More About Us
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}


function JobCard({ title, department, location, type, description }: {
  title: string;
  department: string;
  location: string;
  type: string;
  description: string;
}) {
  return (
    <div className="bg-white p-6 rounded-[2px] border border-neutral-200 hover:shadow-lg transition-all">
      <div className="flex items-start justify-between mb-4">
        <div>
          <h3 className="text-xl font-semibold text-[#111111] mb-1">{title}</h3>
          <p className="text-[#374151]">{department}</p>
        </div>
        <span className="px-3 py-1 bg-neutral-100 text-[#374151] rounded-[2px] text-sm font-medium">
          {type}
        </span>
      </div>
      <p className="text-[#374151] mb-4 leading-relaxed">{description}</p>
      <div className="flex items-center justify-between">
        <span className="text-sm text-[#374151]">{location}</span>
        <Link
          href="/contact"
          className="text-sm font-medium text-[#111111] hover:text-neutral-600 transition-colors"
        >
          Apply →
        </Link>
      </div>
    </div>
  );
}
