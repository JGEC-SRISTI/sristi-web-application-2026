import { ArrowLeft, CircleAlert, Clock3 } from "lucide-react";
import { Link } from "react-router-dom";
import LiquidGradientBackground from "../components/LiquidGradientBackground";

const RegistrationPaused = () => (
  <main className="relative flex min-h-[100svh] items-center justify-center overflow-hidden px-5 py-16 text-white">
    <LiquidGradientBackground />
    <section className="relative z-10 w-full max-w-xl overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-[#1a101f]/95 via-[#100b16]/95 to-[#0b0911]/95 p-6 shadow-[0_28px_100px_rgba(0,0,0,0.6)] ring-1 ring-white/[0.04] backdrop-blur-2xl sm:p-10">
      <div aria-hidden="true" className="absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-pink-300/80 to-transparent" />
      <div className="mb-7 flex flex-wrap items-center justify-between gap-4">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-pink-300/25 bg-pink-400/[0.08] text-pink-300 shadow-[0_0_28px_rgba(244,114,182,0.12)]">
          <CircleAlert size={24} aria-hidden="true" />
        </div>
        <span className="inline-flex items-center gap-2 rounded-full border border-pink-300/20 bg-pink-400/[0.07] px-3 py-1.5 font-space-mono text-[9px] uppercase tracking-[0.16em] text-pink-200/80">
          <span className="h-1.5 w-1.5 rounded-full bg-pink-300 shadow-[0_0_10px_rgba(249,168,212,0.8)]" />
          Temporarily paused
        </span>
      </div>
      <p className="mb-3 font-space-mono text-[10px] uppercase tracking-[0.24em] text-pink-300/80">
        Sristi 2K26 · Registration update
      </p>
      <h1 className="max-w-md font-squid text-3xl leading-[1.18] sm:text-4xl">
        Registration is taking a short pause.
      </h1>
      <p className="mt-5 max-w-lg text-sm leading-7 text-white/65 sm:text-base">
        Our registration service is temporarily unavailable while the event team restores access. Please check back soon; you can still browse the event lineup.
      </p>
      <div className="mt-7 flex items-start gap-3 rounded-2xl border border-pink-200/10 border-l-2 border-l-pink-300/70 bg-gradient-to-r from-pink-300/[0.08] to-white/[0.025] p-4 text-sm leading-6 text-white/70 sm:p-5">
        <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-pink-300/10 text-pink-200">
          <Clock3 size={17} aria-hidden="true" />
        </span>
        <span>
          <strong className="block font-a24 text-xs font-semibold text-white/90">What’s paused</strong>
          <span className="mt-1 block text-xs leading-5 text-white/60">New sign-ins, event registrations, and team actions are unavailable for now.</span>
        </span>
      </div>
      <Link
        to="/"
        className="mt-8 inline-flex min-h-12 items-center gap-2 rounded-xl border border-pink-300/45 bg-pink-400/[0.08] px-5 font-a24 text-xs uppercase tracking-[0.12em] shadow-[0_8px_26px_rgba(236,72,153,0.08)] transition-all hover:-translate-y-0.5 hover:border-pink-200/70 hover:bg-pink-400/[0.14] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-pink-300"
      >
        <ArrowLeft size={16} aria-hidden="true" />
        Back to home
      </Link>
    </section>
  </main>
);

export default RegistrationPaused;
