"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useMemo, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
import { UserAvatar } from "@/components/ui/user-avatar";
import type { User } from "@/lib/types";

const INSTITUTIONS = ["University of Pretoria", "University of Cape Town", "University of the Witwatersrand", "Rhodes University", "Stellenbosch University", "University of KwaZulu-Natal", "North-West University"];

const CAMPUS_SLIDES = [
  {
    src: "/edulink-assets/university-of-pretoria-campus-plan-1930.jpg",
    alt: "Historic map of University of Pretoria campus",
  },
  {
    src: "/edulink-assets/tugwell-hall-cape-town-south-africa.jpg",
    alt: "Tugwell Hall, University of Cape Town",
  },
  {
    src: "/edulink-assets/south-africa-east-london-rhodes-fort-hare.jpg",
    alt: "Rhodes University / Fort Hare historic building",
  },
  {
    src: "/edulink-assets/nwu.jpg",
    alt: "North-West University Potchefstroom campus",
  },
  {
    src: "/edulink-assets/tugwell-hall-cape-town-south-africa.jpg",
    alt: "University of Cape Town campus",
  },
  {
    src: "/edulink-assets/university-of-pretoria-campus-plan-1930.jpg",
    alt: "University of Pretoria",
  },
];

export default function Home() {
  const [user, setUser] = useState<User | null>(null);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [displayName, setDisplayName] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [filterInst, setFilterInst] = useState("");
  const [currentSlide, setCurrentSlide] = useState(0);
  const menuRef = useRef<HTMLDivElement>(null);
  const supabase = useMemo(() => createClient(), []);
  const router = useRouter();

  useEffect(() => {
    supabase.auth.getUser().then(async ({ data: { user } }) => {
      setUser(user);
      if (user) {
        setDisplayName(user.user_metadata?.display_name || user.email || null);
        const { data } = await supabase.from("profiles").select("avatar_url, display_name").eq("id", user.id).single();
        if (data?.avatar_url) setAvatarUrl(data.avatar_url);
        if (data?.display_name) setDisplayName(data.display_name);
      }
    });
  }, [supabase]);

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % CAMPUS_SLIDES.length);
    }, 3500);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (open && menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [open]);

  async function signOut() {
    await supabase.auth.signOut();
    setOpen(false);
    router.refresh();
    window.location.reload();
  }

  return (
    <main className="min-h-screen bg-background" style={{ fontFamily: "Inter, system-ui, sans-serif" }}>
      <header className="border-b border-border bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-3">
            <div>
              <h1 className="text-lg font-black uppercase tracking-tight text-black">EduLink</h1>
              <p className="text-xs text-black/70">Academic Network</p>
            </div>
          </Link>
          <div className="flex items-center gap-2 sm:gap-4">
            {user ? (
              <div className="relative" ref={menuRef}>
                <button
                  onClick={() => setOpen(!open)}
                  className="flex items-center gap-2 text-black hover:opacity-80"
                  aria-label="Profile menu"
                >
                  <UserAvatar avatarUrl={avatarUrl} name={displayName || user.user_metadata?.display_name || user.email} size={24} />
                  <span className="text-sm hidden sm:inline">{displayName || user.user_metadata?.display_name || user.email}</span>
                </button>
                {open && (
                  <div onMouseDown={(e) => e.stopPropagation()} className="absolute right-0 mt-2 w-48 bg-white border border-black/10 rounded-md shadow-lg py-1 z-50">
                    <Link href="/browse" className="block px-4 py-2 text-sm text-foreground hover:bg-secondary" onClick={() => setOpen(false)}>Browse</Link>
                    <Link href="/upload" className="block px-4 py-2 text-sm text-foreground hover:bg-secondary" onClick={() => setOpen(false)}>Upload</Link>
                    <Link href="/my-uploads" className="block px-4 py-2 text-sm text-foreground hover:bg-secondary" onClick={() => setOpen(false)}>My Uploads</Link>
                    <Link href="/favorites" className="block px-4 py-2 text-sm text-foreground hover:bg-secondary" onClick={() => setOpen(false)}>Favorites</Link>
                    <Link href="/profile" className="block px-4 py-2 text-sm text-foreground hover:bg-secondary" onClick={() => setOpen(false)}>Profile</Link>
                    <button onClick={signOut} className="w-full text-left px-4 py-2 text-sm text-destructive hover:bg-secondary">Sign out</button>
                  </div>
                )}
              </div>
            ) : (
              <>
                <Link href="/login" className="text-sm text-black hover:opacity-80">Log in</Link>
                <Link href="/register" className="text-sm bg-primary text-white px-3 sm:px-4 py-2 rounded-md hover:bg-primary/90">Register</Link>
              </>
            )}
          </div>
        </div>
      </header>

      <section className="bg-secondary/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-20">
          <div className="grid lg:grid-cols-2 gap-10 items-center">
            <div>
              <h2 className="text-4xl sm:text-6xl lg:text-7xl font-black uppercase leading-[0.88] tracking-tight mb-6 text-black">
                Share<br/>and discover<br/>academic notes
              </h2>
              <p className="text-lg sm:text-xl text-black/80 mb-8 max-w-xl">
                Connect across South African universities. Share lecture notes and study guides with moderation before publication.
              </p>
              <div className="flex flex-col sm:flex-row gap-3">
                <Link href="/browse" className="bg-primary text-white px-6 py-3 text-center rounded-md hover:bg-primary/90">
                  Browse notes
                </Link>
                <Link href="/upload" className="bg-black text-white px-6 py-3 text-center rounded-md hover:bg-black/90">
                  Upload notes
                </Link>
              </div>
            </div>
            <div className="relative h-[320px] sm:h-[420px]">
              <Image
                src={CAMPUS_SLIDES[currentSlide].src}
                alt={CAMPUS_SLIDES[currentSlide].alt}
                fill
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="object-cover rounded-lg border border-border transition-opacity duration-700"
                priority
              />
              <div className="absolute bottom-3 left-3 bg-accent text-accent-foreground text-xs px-2 py-1 rounded">SA campuses</div>
              <div className="absolute bottom-3 right-3 flex gap-1">
                {CAMPUS_SLIDES.map((_, idx) => (
                  <button
                    key={idx}
                    onClick={() => setCurrentSlide(idx)}
                    className={`w-2 h-2 rounded-full ${idx === currentSlide ? "bg-white" : "bg-white/50"}`}
                    aria-label={`Go to slide ${idx + 1}`}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="bg-secondary/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16">
          <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6 mb-8">
            <div>
              <h3 className="text-3xl sm:text-4xl font-bold text-foreground mb-3">Find by institution</h3>
              <p className="text-muted-foreground max-w-2xl">Filter approved notes by university, course, year and tags.</p>
            </div>
            <div className="flex flex-wrap gap-2">
              {INSTITUTIONS.map((inst) => (
                <button
                  key={inst}
                  onClick={() => setFilterInst(filterInst === inst ? "" : inst)}
                  className={`px-3 py-2 text-sm rounded-md border ${filterInst === inst ? "bg-primary text-white border-primary" : "bg-white text-foreground border-border hover:bg-secondary"}`}
                >
                  {inst}
                </button>
              ))}
            </div>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-border rounded-lg overflow-hidden">
              <Image src="/edulink-assets/university-of-pretoria-campus-plan-1930.jpg" alt="University of Pretoria campus" width={600} height={320} className="w-full h-[160px] object-cover" loading="lazy" />
              <div className="p-4">
                <div className="text-xs text-muted-foreground mb-1">University of Pretoria</div>
                <div className="font-semibold text-foreground">Notes & Summaries</div>
              </div>
            </div>
            <div className="bg-white border border-border rounded-lg overflow-hidden">
              <Image src="/edulink-assets/tugwell-hall-cape-town-south-africa.jpg" alt="Tugwell Hall, Cape Town" width={600} height={320} className="w-full h-[160px] object-cover" loading="lazy" />
              <div className="p-4">
                <div className="text-xs text-muted-foreground mb-1">University of Cape Town</div>
                <div className="font-semibold text-foreground">Engineering Notes</div>
              </div>
            </div>
            <div className="bg-white border border-border rounded-lg overflow-hidden">
              <Image src="/edulink-assets/south-africa-east-london-rhodes-fort-hare.jpg" alt="Historic university building" width={600} height={320} className="w-full h-[160px] object-cover" loading="lazy" />
              <div className="p-4">
                <div className="text-xs text-muted-foreground mb-1">Rhodes University</div>
                <div className="font-semibold text-foreground">Past Papers & Summaries</div>
              </div>
            </div>
            <div className="bg-white border border-border rounded-lg overflow-hidden">
              <Image src="/edulink-assets/nwu.jpg" alt="North-West University Potchefstroom campus" width={600} height={320} className="w-full h-[160px] object-cover" loading="lazy" />
              <div className="p-4">
                <div className="text-xs text-muted-foreground mb-1">North-West University</div>
                <div className="font-semibold text-foreground">Potchefstroom Campus Notes</div>
              </div>
            </div>
          </div>
          <div className="mt-6">
            <Link href={filterInst ? `/browse?institution=${encodeURIComponent(filterInst)}` : "/browse"} className="inline-block bg-primary text-white px-6 py-3 rounded-md hover:bg-primary/90">
              Browse {filterInst ? filterInst : "all"} notes
            </Link>
          </div>
        </div>
      </section>

      <section className="bg-accent/40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16">
          <div className="grid lg:grid-cols-3 gap-6">
            <div className="border border-border rounded-lg p-6 bg-card">
              <h3 className="text-xl font-bold text-foreground mb-2">Upload with clarity</h3>
              <p className="text-muted-foreground">PDF and DOCX up to 100MB. All uploads go pending until a moderator approves.</p>
            </div>
            <div className="border border-border rounded-lg p-6 bg-card">
              <h3 className="text-xl font-bold text-foreground mb-2">Moderated trust</h3>
              <p className="text-muted-foreground">.ac.za student emails are prioritized. Only approved notes are public.</p>
            </div>
            <div className="border border-border rounded-lg p-6 bg-card">
              <h3 className="text-xl font-bold text-foreground mb-2">Rate and review</h3>
              <p className="text-muted-foreground">Ratings, reviews, favorites, reports and view counts keep quality high.</p>
            </div>
          </div>
        </div>
      </section>

      <section className="bg-primary">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
          <div className="grid lg:grid-cols-2 gap-8 items-center">
            <div>
              <h3 className="text-4xl sm:text-5xl font-bold text-white mb-4">Built for SA students</h3>
              <p className="text-white/90 mb-6">Free to browse. Share what helped you pass.</p>
              <div className="flex flex-col sm:flex-row gap-3">
                <Link href="/register" className="bg-white text-primary px-6 py-3 text-center rounded-md hover:bg-white/90">Get started</Link>
                <Link href="/browse" className="border border-white text-white px-6 py-3 text-center rounded-md hover:bg-white/10">Browse notes</Link>
              </div>
            </div>
            <div className="text-sm text-white/80 space-y-1">
              <div>Images: University of Pretoria Campus plan 1930 (public domain), Tugwell Hall Cape Town by Olga Ernst CC BY-SA 4.0, Rhodes/Fort Hare Wool Exchange by Bfluff CC BY-SA 3.0, NWU by Barry Ne CC BY-SA 4.0 (via Wikimedia Commons)</div>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
