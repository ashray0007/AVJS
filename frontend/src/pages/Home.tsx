import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  CalendarCheck,
  ClipboardCheck,
  Clock,
  HeartPulse,
  MapPin,
  ShieldCheck,
  Stethoscope,
  UserPlus,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { apiGet } from "@/lib/api";
import type { CampInfo } from "@/lib/types";

const ORGANIZATION = "Agrawal Vikash Jankalyan Samiti";
const FALLBACK_TIME = "8:00 AM - 2:00 PM";
const FALLBACK_LOCATION = "Community Health Centre, Sector 12 (placeholder address)";
const FALLBACK_DEPARTMENTS = ["General Physician", "Eye Checkup", "Dental", "Orthopedic", "Pediatric"];

const HERO_IMAGE =
  "https://images.unsplash.com/photo-1631217868264-e5b90bb7e133?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NDk1Nzh8MHwxfHNlYXJjaHwyfHxkb2N0b3IlMjBwYXRpZW50JTIwY2hlY2t1cHxlbnwwfHx8fDE3OTcyNTM1MjN8MA&ixlib=rb-4.1.0&q=85";

const STEPS = [
  {
    icon: UserPlus,
    title: "Register online",
    text: "Create your free account with a mobile number or email — takes under a minute.",
  },
  {
    icon: ClipboardCheck,
    title: "Get your token / Booking ID",
    text: "Book a Sunday slot and receive an instant token number for the camp queue.",
  },
  {
    icon: CalendarCheck,
    title: "Visit the camp on Sunday",
    text: "Arrive 15 minutes early with your token — the checkup is completely free.",
  },
];

export default function Home() {
  // Non-blocking probe: the page renders fully even when the backend is unreachable.
  const campQuery = useQuery({
    queryKey: ["camp"],
    queryFn: () => apiGet<CampInfo>("/camp"),
    staleTime: 60_000,
  });
  const camp = campQuery.data;
  const departments = camp?.departments.length
    ? camp.departments.map((d) => d.name)
    : FALLBACK_DEPARTMENTS;

  return (
    <div>
      {/* Hero */}
      <section className="bg-accent">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-10 md:px-6 lg:grid-cols-2 lg:py-16">
          <div className="animate-fade-up grid gap-6">
            <Badge className="w-fit bg-[#E0F2FE] text-[#0369A1] hover:bg-[#E0F2FE]" data-testid="hero-free-badge">
              FREE HEALTH CHECKUP · EVERY SUNDAY
            </Badge>
            <h1 className="font-heading text-4xl font-bold leading-tight text-[#064E3B] md:text-5xl">
              Sunday Medical Health Checkup Camp
            </h1>
            <p className="text-base leading-relaxed text-[#047857] md:text-lg">
              {ORGANIZATION} runs a free weekly health checkup camp every Sunday — general
              physicians, eye, dental, orthopedic and pediatric care under one roof. No fees, no
              payments, ever.
            </p>
            <div className="flex flex-col gap-3 sm:flex-row">
              <Link
                to="/book"
                className={`${buttonVariants({ size: "lg" })} min-h-12 text-base font-semibold`}
                data-testid="home-book-cta"
              >
                Book Sunday Appointment
              </Link>
              <a
                href="#how-it-works"
                className={`${buttonVariants({ variant: "outline", size: "lg" })} min-h-12 bg-white/60 text-base`}
                data-testid="home-how-it-works-cta"
              >
                How the camp works
              </a>
            </div>
            <ul className="grid gap-2 text-sm font-medium text-[#064E3B]">
              <li className="flex items-center gap-2">
                <Clock className="h-4 w-4 shrink-0" /> {camp?.camp_time ?? FALLBACK_TIME}
              </li>
              <li className="flex items-start gap-2">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{camp?.location ?? FALLBACK_LOCATION}</span>
              </li>
            </ul>
          </div>
          <div className="animate-fade-up relative pb-6">
            <img
              src={HERO_IMAGE}
              alt="Doctor caring for a patient at the health camp"
              className="h-64 w-full rounded-3xl object-cover shadow-lg md:h-96"
              loading="eager"
            />
            <div className="absolute bottom-0 left-4 rounded-2xl border border-border bg-card px-4 py-3 shadow-md sm:left-6">
              <p className="text-xs font-medium text-muted-foreground">Instant token on booking</p>
              <p className="font-heading text-lg font-bold text-primary" data-testid="hero-token-sample">
                Token #042 · SUN-20261214-042
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Stats strip */}
      <section className="border-b border-border bg-card">
        <div className="mx-auto grid max-w-6xl grid-cols-2 gap-4 px-4 py-6 text-center md:grid-cols-4 md:px-6">
          {[
            ["Every", "Sunday"],
            ["100%", "Free of cost"],
            [`${departments.length}+`, "Departments"],
            ["All are", "Welcome"],
          ].map(([big, small]) => (
            <div key={small} className="grid gap-0.5">
              <p className="font-heading text-2xl font-bold text-primary">{big}</p>
              <p className="text-sm text-muted-foreground">{small}</p>
            </div>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section id="how-it-works" className="mx-auto max-w-6xl px-4 py-12 md:px-6 lg:py-16">
        <div className="grid gap-2 text-center">
          <h2 className="font-heading text-3xl font-bold">How the camp works</h2>
          <p className="text-muted-foreground">Three simple steps — no payment, no paperwork.</p>
        </div>
        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {STEPS.map((step, index) => (
            <Card key={step.title} className="animate-fade-up">
              <CardContent className="grid gap-3 p-6">
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <step.icon className="h-5 w-5" />
                  </span>
                  <span className="font-heading text-sm font-bold text-muted-foreground">
                    STEP {index + 1}
                  </span>
                </div>
                <h3 className="font-heading text-lg font-bold">{step.title}</h3>
                <p className="text-sm leading-relaxed text-muted-foreground">{step.text}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* Departments */}
      <section className="bg-card py-12 lg:py-16">
        <div className="mx-auto max-w-6xl px-4 md:px-6">
          <div className="grid gap-2">
            <h2 className="flex items-center gap-2 font-heading text-3xl font-bold">
              <Stethoscope className="h-7 w-7 text-primary" /> Departments at the camp
            </h2>
            <p className="text-muted-foreground">Choose the right specialist while booking your Sunday slot.</p>
          </div>
          <div className="mt-6 flex flex-wrap gap-3">
            {departments.map((name) => (
              <span
                key={name}
                className="rounded-full border border-border bg-background px-4 py-2 text-sm font-medium"
              >
                {name}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* Visit us */}
      <section className="mx-auto max-w-6xl px-4 py-12 md:px-6 lg:py-16">
        <Card className="border-primary/20 bg-accent">
          <CardContent className="grid gap-6 p-6 md:grid-cols-3 md:p-8">
            <div className="grid gap-1">
              <p className="flex items-center gap-2 text-sm font-semibold text-[#064E3B]">
                <Clock className="h-4 w-4" /> Camp timing
              </p>
              <p className="font-heading text-xl font-bold text-[#064E3B]">
                {camp?.camp_time ?? FALLBACK_TIME}
              </p>
              <p className="text-sm text-[#047857]">Every Sunday, rain or shine.</p>
            </div>
            <div className="grid gap-1">
              <p className="flex items-center gap-2 text-sm font-semibold text-[#064E3B]">
                <MapPin className="h-4 w-4" /> Location
              </p>
              <p className="font-heading text-xl font-bold leading-snug text-[#064E3B]">
                {camp?.location ?? FALLBACK_LOCATION}
              </p>
            </div>
            <div className="grid content-start gap-1">
              <p className="flex items-center gap-2 text-sm font-semibold text-[#064E3B]">
                <ShieldCheck className="h-4 w-4" /> Completely free
              </p>
              <p className="font-heading text-xl font-bold text-[#064E3B]">No fees, no payments</p>
              <Link
                to="/book"
                className={`${buttonVariants({ size: "sm" })} mt-1 w-fit`}
                data-testid="home-visit-book-cta"
              >
                Book Sunday Appointment
              </Link>
            </div>
          </CardContent>
        </Card>
      </section>

      {/* Footer */}
      <footer className="border-t border-border bg-card">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-8 text-sm text-muted-foreground md:flex-row md:items-center md:justify-between md:px-6">
          <p className="flex items-center gap-2 font-medium text-foreground">
            <HeartPulse className="h-4 w-4 text-primary" /> {camp?.organization ?? ORGANIZATION}
          </p>
          <p>Free weekly Sunday medical health checkup camp — in service of the community.</p>
          <Link
            to="/admin/login"
            className="font-medium transition-colors hover:text-primary"
            data-testid="footer-admin-link"
          >
            Admin portal
          </Link>
        </div>
      </footer>
    </div>
  );
}
