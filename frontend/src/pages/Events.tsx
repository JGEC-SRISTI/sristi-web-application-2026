import { useState, useCallback, useRef, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Search,
  Users,
  Trophy,
  CircleAlert,
  RefreshCw,
} from "lucide-react";
import Navbar from "../components/Navbar";
import LiquidGradientBackground from "../components/LiquidGradientBackground";
import RegisteredEventsDropdown from "../components/teams/RegisteredEventsDropdown";
import {
  type EventRecord,
  type EventCategory,
  type ParticipationType,
} from "../data/events";
import { getEventImage } from "../data/events";
import { supabase } from "../lib/supabase";
import { prefetchEventBrochureUrls } from "../services/teamService";
import { REGISTRATION_PAUSED } from "../config/serviceAvailability";

interface DropdownProps {
  label: string;
  value: string;
  options: { label: string; value: string }[];
  onChange: (value: string) => void;
}

const Dropdown = ({ label, value, options, onChange }: DropdownProps) => {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);


  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
      }
    };

    document.addEventListener("mousedown", handler);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handler);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const selectedLabel =
    options.find((o) => o.value === value)?.label ?? label;

  const offWhite = "#f2f2f2";

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((p) => !p)}
        aria-expanded={open}
        aria-haspopup="listbox"
        className={`
          flex items-center gap-2.5
          px-5 py-2.5
          rounded-lg
          font-a24 text-[11px] font-medium tracking-[0.02em] uppercase whitespace-nowrap
          border transition-all duration-300
          ${
            open
              ? "bg-[#f2f2f2]/10 shadow-[0_0_24px_rgba(242,242,242,0.1)]"
              : "bg-white/[0.03] hover:border-[#f2f2f2]/40"
          }
        `}
        style={{
          borderColor: open ? offWhite : "rgba(242,242,242,0.2)",
          color: open ? offWhite : "rgba(242,242,242,0.68)",
        }}
      >
        {selectedLabel}
        <ChevronDown
          size={13}
          className={`transition-transform duration-200 ${open ? "rotate-180" : ""}`}
        />
      </button>

      <div
        className={`
            dropdown-menu
            absolute top-full left-0 mt-3 z-50
            min-w-[180px]
            rounded-lg overflow-hidden
            border border-[#f2f2f2]/20
            bg-black/35 backdrop-blur-xl
            shadow-[0_16px_48px_rgba(0,0,0,0.7)]
            ${open ? "is-open" : ""}
          `}
        role="listbox"
        aria-label={label}
        aria-hidden={!open}
      >
        {options.map((opt, index) => (
          <button
            key={opt.value}
            type="button"
            onClick={() => {
              onChange(opt.value);
              setOpen(false);
            }}
            className={`
                dropdown-item
                w-full text-left px-5 py-2.5
                font-a24 text-[11px] font-medium tracking-[-0.01em]
                ${
                  value === opt.value
                    ? "is-selected text-[#f2f2f2]"
                    : "text-[#f2f2f2]"
                }
              `}
            role="option"
            aria-selected={value === opt.value}
            tabIndex={open ? 0 : -1}
            style={{ transitionDelay: `${index * 45}ms` }}
          >
            <span className="dropdown-item-label">{opt.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
};

// EVENT CARDS
interface EventCardProps {
  event: EventRecord;
  position: number; // -2, -1, 0, 1, 2
  onClick: () => void;
}

const EventCardSkeleton = ({ position }: { position: number }) => {
  const distance = Math.abs(position);
  const isCenter = distance === 0;

  return (
    <div
      aria-hidden="true"
      className={`event-card event-card-position-${position} flex-shrink-0 ${isCenter ? "z-20" : "z-10"}`}
      style={{
        width: isCenter ? "360px" : "240px",
        transform: `scale(${isCenter ? 1 : 0.88})`,
        opacity: isCenter ? 1 : 0.55,
      }}
    >
      <div className="event-card-shell overflow-hidden rounded-2xl border border-white/15 bg-[#111116ee] shadow-[0_24px_64px_rgba(0,0,0,0.45)]">
        <div className="h-52 animate-pulse bg-white/[0.06] sm:h-72" />
        <div className="space-y-3 px-4 pb-5 pt-4">
          <div className="h-6 w-2/3 animate-pulse rounded bg-white/10" />
          {isCenter && (
            <>
              <div className="h-3 w-full animate-pulse rounded bg-white/[0.07]" />
              <div className="h-3 w-4/5 animate-pulse rounded bg-white/[0.07]" />
              <div className="flex gap-3 pt-1">
                <div className="h-3 w-1/3 animate-pulse rounded bg-white/[0.06]" />
                <div className="h-3 w-1/3 animate-pulse rounded bg-white/[0.06]" />
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

const EVENTS_CACHE_KEY = "sristi:events-cache-v1";

const readCachedEvents = (): EventRecord[] => {
  try {
    const cached = sessionStorage.getItem(EVENTS_CACHE_KEY);
    if (!cached) return [];
    const parsed: unknown = JSON.parse(cached);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (event): event is EventRecord =>
        typeof event === "object" &&
        event !== null &&
        typeof event.id === "string" &&
        typeof event.name === "string" &&
        typeof event.slug === "string" &&
        typeof event.event_type === "string" &&
        typeof event.category === "string",
    );
  } catch {
    return [];
  }
};

const cacheEvents = (events: EventRecord[]) => {
  try {
    sessionStorage.setItem(EVENTS_CACHE_KEY, JSON.stringify(events));
  } catch {
    // The page still works when session storage is unavailable or full.
  }
};

const EventCard = ({ event, position, onClick }: EventCardProps) => {
  const sceneRef = useRef<HTMLDivElement>(null);
  const isCenter = position === 0;
  const abs = Math.abs(position);

  // card color accents based on category
  const categoryAccent: Record<EventCategory, string> = {
    Civilized:      "#fbbf24",
    Gaming:         "#f472b6",
    Management:     "#34d399",
    Aeronautical:     "#fb923c",
    Robotics:       "#38bdf8",
    Technical:      "#a78bfa",
    Miscellaneous:  "#f472b6",
  };

  const accent = categoryAccent[event.category as EventCategory] ?? "#a78bfa";

  // transform values for 5-card spread
  const transforms: Record<number, { scale: number; blur: string; opacity: number }> = {
    0: { scale: 1,    blur: "0px",  opacity: 1 },
    1: { scale: 0.88, blur: "2px",  opacity: 0.65 },
    2: { scale: 0.75, blur: "4px",  opacity: 0.4 },
  };

  const t = transforms[abs] ?? { scale: 0.6, blur: "6px", opacity: 0.25 };

  // center card is widest and others are smaller
  const widthMap: Record<number, string> = {
    0: "360px",
    1: "240px",
    2: "190px",
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const mobileInput = window.matchMedia("(hover: none), (pointer: coarse), (max-width: 640px)").matches;
    if (mobileInput || !sceneRef.current || e.pointerType !== "mouse") return;

    const rect = sceneRef.current.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width * 2 - 1;
    const y = (e.clientY - rect.top) / rect.height * 2 - 1;
    const sheenX = ((e.clientX - rect.left) / rect.width) * 100;
    const sheenY = ((e.clientY - rect.top) / rect.height) * 100;
    const rotateX = y * 7;
    const rotateY = -x * 9;

    sceneRef.current.style.setProperty("--card-sheen-x", `${sheenX.toFixed(2)}%`);
    sceneRef.current.style.setProperty("--card-sheen-y", `${sheenY.toFixed(2)}%`);
    sceneRef.current.style.transform =
      `scale(var(--card-hover-scale)) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg)`;
  };

  const resetTilt = () => {
    const mobileInput = window.matchMedia("(hover: none), (pointer: coarse), (max-width: 640px)").matches;
    if (mobileInput) return;

    if (sceneRef.current) {
      sceneRef.current.style.setProperty("--card-sheen-x", "50%");
      sceneRef.current.style.setProperty("--card-sheen-y", "35%");
      sceneRef.current.style.transform =
        "scale(var(--card-hover-scale)) rotateX(0deg) rotateY(0deg)";
    }
  };

  return (
    <div
      onClick={onClick}
      className={`
        event-card
        event-card-position-${position}
        flex-shrink-0
        transition-[transform,width,filter,opacity] duration-1200 ease-[cubic-bezier(0.02,1,0.7,1)]
        ${isCenter ? "z-20 cursor-pointer" : "z-10 cursor-pointer"}
      `}
      style={{
        width: widthMap[abs] ?? "160px",
        transform: `scale(${t.scale})`,
        filter: `blur(${t.blur})`,
        opacity: t.opacity,
        perspective: "1200px",
      }}
    >
      <div
        ref={sceneRef}
        onPointerMove={handlePointerMove}
        onPointerLeave={resetTilt}
        className="event-card-scene"
        style={{
          transform: "scale(var(--card-hover-scale)) rotateX(0deg) rotateY(0deg)",
          color: accent,
        }}
      >
        <div
          className="event-card-shell relative rounded-2xl backdrop-blur-md transition-all duration-500"
          style={{
            background: "#111116ee",
            color: accent,
            border: `1px solid ${accent}`,
            boxShadow: isCenter
              ? `0 0 40px ${accent}20, 0 24px 64px rgba(0,0,0,0.7), inset 0 0 0 1px ${accent}18`
              : `0 8px 32px rgba(0,0,0,0.4), inset 0 0 0 1px ${accent}12`,
          }}
        >
          <div
            className="
              relative overflow-hidden rounded-t-2xl flex items-center justify-center
              h-52 sm:h-72
            "
            style={{
              background: `radial-gradient(ellipse at 50% 30%, ${accent}18 0%, transparent 70%)`,
            }}
          >
            <img
              src={getEventImage(event.name)}
              alt={`${event.name} event`}
              className="absolute inset-0 h-full w-full object-cover opacity-75"
            />
            <div className="absolute inset-0 bg-black/35" />

            <span
              className="
                absolute top-3 left-3
                px-2.5 py-1 rounded-md
                font-space-mono text-[8px] font-bold tracking-[0.18em] uppercase
                bg-black/40 border border-white/10
              "
            >
              {event.category}
            </span>

          </div>

          <div className="px-4 pb-5 pt-3 space-y-2.5">
            <h3 className="font-squid text-xl sm:text-2xl text-white leading-tight tracking-wide">
              {event.name}
            </h3>

            {isCenter && (
              <p className="font-space-mono text-[10px] text-white/35 leading-relaxed line-clamp-2 uppercase tracking-wider">
                {event.short_description}
              </p>
            )}

            {isCenter && (
              <div className="grid grid-cols-2 gap-1.5 pt-1">
                <div className="flex items-center gap-1.5 text-white/35 text-[9px] font-space-mono uppercase tracking-[0.12em]">
                  <Trophy size={10} style={{ color: accent }} />
                  <span>{event.venue}</span>
                </div>
                <div className="flex items-center gap-1.5 text-white/35 text-[9px] font-space-mono uppercase tracking-[0.12em]">
                  <Users size={10} style={{ color: accent }} />
                  <span>{event.event_type === "team" ? `${event.min_team_size}-${event.max_team_size} MEMBERS` : "INDIVIDUAL"}</span>
                </div>
              </div>
            )}
          </div>
        </div>{/* /front face */}
      </div>{/* /3d scene */}
    </div>
  );
};


const SplashHeading = () => {
  const wrapRef = useRef<HTMLDivElement>(null);
  const overlayRef = useRef<HTMLHeadingElement>(null);
  const [isMobileInput, setIsMobileInput] = useState(() =>
    window.matchMedia("(hover: none), (pointer: coarse), (max-width: 768px)").matches,
  );

  const mouse = useRef({ x: 0, y: 0 });
  const pos = useRef({ x: 0, y: 0 });
  const hovering = useRef(false);
  const rafId = useRef(0);

  useEffect(() => {
    const mediaQuery = window.matchMedia("(hover: none), (pointer: coarse), (max-width: 768px)");
    const updateMobileInput = () => setIsMobileInput(mediaQuery.matches);
    updateMobileInput();
    mediaQuery.addEventListener("change", updateMobileInput);
    return () => mediaQuery.removeEventListener("change", updateMobileInput);
  }, []);

  useEffect(() => {
    if (isMobileInput) return;

    const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

    const tick = () => {
      pos.current.x = lerp(pos.current.x, mouse.current.x, 0.08);
      pos.current.y = lerp(pos.current.y, mouse.current.y, 0.08);

      if (overlayRef.current) {
        overlayRef.current.style.setProperty("--splash-x", `${pos.current.x}px`);
        overlayRef.current.style.setProperty("--splash-y", `${pos.current.y}px`);
      }

      rafId.current = requestAnimationFrame(tick);
    };

    rafId.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId.current);
  }, [isMobileInput]);

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!wrapRef.current) return;
    const rect = wrapRef.current.getBoundingClientRect();
    mouse.current.x = e.clientX - rect.left;
    mouse.current.y = e.clientY - rect.top;
  };

  const handleEnter = () => {
    hovering.current = true;
    overlayRef.current?.classList.add("is-visible");
  };

  const handleLeave = () => {
    hovering.current = false;
    overlayRef.current?.classList.remove("is-visible");
  };

  return (
    <div
      ref={wrapRef}
      className="events-splash-wrap relative inline-block"
      onMouseMove={handleMouseMove}
      onMouseEnter={handleEnter}
      onMouseLeave={handleLeave}
    >
      <h1 className="font-squid text-5xl sm:text-6xl md:text-7xl lg:text-8xl text-white/90 leading-none tracking-wider select-none py-4">
        events
      </h1>
      {!isMobileInput && (
        <h1
          ref={overlayRef}
          aria-hidden="true"
          className="events-splash-overlay font-squid text-5xl sm:text-6xl md:text-7xl lg:text-8xl leading-none tracking-wider select-none pointer-events-none"
        >
          events
        </h1>
      )}
    </div>
  );
};


const CATEGORY_OPTIONS = [
  { label: "All categories", value: "ALL" },
  { label: "Civilized", value: "Civilized" },
  { label: "Gaming", value: "Gaming" },
  { label: "Management", value: "Management" },
  { label: "Aeronautical", value: "Aeronautical" },
  { label: "Robotics", value: "Robotics" },
  { label: "Technical", value: "Technical" },
  { label: "Miscellaneous", value: "Miscellaneous" },
];

const PARTICIPATION_OPTIONS = [
  { label: "Solo & team", value: "ALL" },
  { label: "Solo", value: "SOLO" },
  { label: "Team", value: "TEAM" },
];

const LAST_OPENED_EVENT_KEY = "sristi:last-opened-event";

const Events = () => {
  const navigate = useNavigate();
  const [verifiedPlayerId, setVerifiedPlayerId] = useState<string | null>(null);
  const [events, setEvents] = useState<EventRecord[]>(readCachedEvents);
  const [isLoading, setIsLoading] = useState(events.length === 0);
  const [loadError, setLoadError] = useState("");
  const [refreshAttempt, setRefreshAttempt] = useState(0);
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [participationFilter, setParticipationFilter] = useState("ALL");
  const [activeIndex, setActiveIndex] = useState(0);
  const [filterRevision, setFilterRevision] = useState(0);
  const [showIntro, setShowIntro] = useState(true);
  const lastWheelNavigationRef = useRef(0);
  const swipeStartRef = useRef<{ x: number; y: number } | null>(null);
  const swipeHandledRef = useRef(false);
  const pendingNavigationRef = useRef<ReturnType<typeof setTimeout> | null>(
    null,
  );

  useEffect(() => {
    if (!supabase) {
      setLoadError("Event service is not configured.");
      setIsLoading(false);
      return;
    }

    let mounted = true;
    void supabase
      .from("events")
      .select("id,name,slug,short_description,description,event_type,category,venue,min_team_size,max_team_size,created_at,updated_at")
      .order("name", { ascending: true })
      .then(({ data, error }) => {
        if (!mounted) return;
        setIsLoading(false);
        if (error) {
          setLoadError(error.message);
          return;
        }
        const loadedEvents = (data ?? []) as EventRecord[];
        setEvents(loadedEvents);
        cacheEvents(loadedEvents);
        void prefetchEventBrochureUrls(loadedEvents.map((event) => event.id)).catch(() => {});
        setLoadError("");
        const lastOpenedSlug = sessionStorage.getItem(LAST_OPENED_EVENT_KEY);
        const lastOpenedIndex = loadedEvents.findIndex(
          (event) => event.slug === lastOpenedSlug,
        );
        setActiveIndex(lastOpenedIndex >= 0 ? lastOpenedIndex : 0);
      }, (error: unknown) => {
        if (!mounted) return;
        setIsLoading(false);
        setLoadError(
          error instanceof Error ? error.message : "Unable to refresh events.",
        );
      });

    return () => {
      mounted = false;
    };
  }, [refreshAttempt]);

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      setShowIntro(false);
    });

    return () => cancelAnimationFrame(frame);
  }, []);

  const searchTerm = searchQuery.trim().toLowerCase();
  const filteredEvents = events.filter((e) => {
    const catOk =
      categoryFilter === "ALL" || e.category === categoryFilter;
    const partOk =
      participationFilter === "ALL" || e.event_type.toUpperCase() === participationFilter;
    return catOk && partOk && e.name.toLowerCase().includes(searchTerm);
  });

  const cancelPendingNavigation = useCallback(() => {
    if (pendingNavigationRef.current !== null) {
      clearTimeout(pendingNavigationRef.current);
      pendingNavigationRef.current = null;
    }
  }, []);

  const handleSearchChange = (value: string) => {
    cancelPendingNavigation();
    setSearchQuery(value);
    setActiveIndex(0);
  };

  const handleCategoryChange = (val: string) => {
    cancelPendingNavigation();
    setCategoryFilter(val as EventCategory | "ALL");
    setActiveIndex(0);
    setFilterRevision((revision) => revision + 1);
  };
  const handleParticipationChange = (val: string) => {
    cancelPendingNavigation();
    setParticipationFilter(val as ParticipationType | "ALL");
    setActiveIndex(0);
    setFilterRevision((revision) => revision + 1);
  };

  const goLeft = useCallback(() => {
    if (filteredEvents.length <= 1) return;
    cancelPendingNavigation();
    setActiveIndex((prev) =>
      (prev - 1 + filteredEvents.length) % filteredEvents.length
    );
  }, [cancelPendingNavigation, filteredEvents.length]);

  const goRight = useCallback(() => {
    if (filteredEvents.length <= 1) return;
    cancelPendingNavigation();
    setActiveIndex((prev) => (prev + 1) % filteredEvents.length);
  }, [cancelPendingNavigation, filteredEvents.length]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (
        target?.closest("button, input, select, textarea, [contenteditable='true']")
      ) {
        return;
      }

      if (event.key === "ArrowLeft") {
        event.preventDefault();
        goLeft();
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        goRight();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [goLeft, goRight]);

  const handleStageWheel = (event: React.WheelEvent<HTMLDivElement>) => {
    if (filteredEvents.length <= 1 || Math.abs(event.deltaY) < Math.abs(event.deltaX)) {
      return;
    }

    event.preventDefault();

    const now = Date.now();
    if (now - lastWheelNavigationRef.current < 350) return;
    lastWheelNavigationRef.current = now;

    if (event.deltaY > 0) {
      goRight();
    } else {
      goLeft();
    }
  };

  const handleStagePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!event.isPrimary || filteredEvents.length <= 1) return;
    if (event.pointerType === "mouse") return;

    swipeHandledRef.current = false;
    swipeStartRef.current = { x: event.clientX, y: event.clientY };
  };

  const handleStagePointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
    const start = swipeStartRef.current;
    swipeStartRef.current = null;
    if (!start) return;

    const differenceX = event.clientX - start.x;
    const differenceY = event.clientY - start.y;

    if (
      Math.abs(differenceX) >= 55
      && Math.abs(differenceX) > Math.abs(differenceY) * 1.25
    ) {
      swipeHandledRef.current = true;
      if (differenceX < 0) {
        goRight();
      } else {
        goLeft();
      }

      window.setTimeout(() => {
        swipeHandledRef.current = false;
      }, 300);
    }
  };

  const handleStagePointerCancel = () => {
    swipeStartRef.current = null;
  };

  const handleStageClickCapture = (event: React.MouseEvent<HTMLDivElement>) => {
    if (!swipeHandledRef.current) return;
    event.preventDefault();
    event.stopPropagation();
  };

  const getVisibleCards = (): { event: EventRecord; position: number }[] => {
    if (filteredEvents.length === 0) return [];
    const offsets =
      filteredEvents.length === 1
        ? [0]
        : filteredEvents.length === 2
          ? [-1, 0]
          : filteredEvents.length === 3
            ? [-1, 0, 1]
            : filteredEvents.length === 4
              ? [-1, 0, 1]
              : [-2, -1, 0, 1, 2];
    const visible: { event: EventRecord; position: number }[] = [];
    for (const offset of offsets) {
      const idx =
        (activeIndex + offset + filteredEvents.length) % filteredEvents.length;
      visible.push({ event: filteredEvents[idx], position: offset });
    }
    return visible;
  };

  const handleCardClick = (event: EventRecord, position: number) => {
    const targetIndex = filteredEvents.findIndex((item) => item.id === event.id);

    if (position === 0 || targetIndex === activeIndex) {
      sessionStorage.setItem(LAST_OPENED_EVENT_KEY, event.slug);
      navigate(`/events/${event.slug}`);
      return;
    }

    cancelPendingNavigation();
    setActiveIndex(targetIndex);
    pendingNavigationRef.current = setTimeout(() => {
      pendingNavigationRef.current = null;
      sessionStorage.setItem(LAST_OPENED_EVENT_KEY, event.slug);
      navigate(`/events/${event.slug}`);
    }, 150);
  };

  useEffect(() => {
    return cancelPendingNavigation;
  }, [cancelPendingNavigation]);

  const visibleCards = getVisibleCards();

  return (
    <main className="events-page h-screen w-screen overflow-hidden text-white flex flex-col">

      <LiquidGradientBackground />

      <Navbar onVerifiedPlayerChange={setVerifiedPlayerId} />

      <div className="relative z-10 flex-1 flex flex-col pt-18 pb-4 px-4 sm:px-8">

        <div className="events-header mb-2 sm:mb-4">

          <div className="events-heading text-center">
            <SplashHeading />
            <p className="whitespace-nowrap font-space-mono text-[10px] sm:text-[11px] tracking-[0.35em] uppercase text-white/80 mt-2">
              SRISTI 2K26 — CHOOSE YOUR ARENA
            </p>
            <label className="mx-auto mt-3 flex w-full max-w-72 items-center gap-2 rounded-lg border border-white/20 bg-black/30 px-3 text-white/65 transition focus-within:border-purple-300 focus-within:text-purple-200">
              <Search size={12} className="shrink-0" aria-hidden="true" />
              <input
                type="search"
                aria-label="Search events"
                placeholder="SEARCH BY EVENT NAME"
                value={searchQuery}
                onChange={(event) => handleSearchChange(event.target.value)}
                className="min-w-0 flex-1 py-2 text-[12px] font-space-mono text-white scheme-dark placeholder:text-white/55 focus:outline-none"
              />
            </label>
          </div>

          <div className="events-filters">
            <div className="events-filter events-filter-left">
              <Dropdown
                label="Solo/Team"
                value={participationFilter}
                options={PARTICIPATION_OPTIONS}
                onChange={handleParticipationChange}
              />
            </div>
            <div className="events-filter events-filter-right">
              <Dropdown
                label="Category"
                value={categoryFilter}
                options={CATEGORY_OPTIONS}
                onChange={handleCategoryChange}
              />
              {verifiedPlayerId && (
                <div className="events-filter-registrations">
                  <RegisteredEventsDropdown key={verifiedPlayerId} />
                </div>
              )}
            </div>
          </div>
        </div>

        <div
          className="events-card-stage relative flex-1 flex items-center justify-center min-h-0 touch-pan-y"
          onWheel={handleStageWheel}
          onPointerDown={handleStagePointerDown}
          onPointerUp={handleStagePointerUp}
          onPointerCancel={handleStagePointerCancel}
          onClickCapture={handleStageClickCapture}
        >

          <button
            type="button"
            onClick={goLeft}
            aria-label="Previous event"
            disabled={filteredEvents.length <= 1}
            className="
              events-carousel-arrow
              absolute left-0 sm:left-2 z-30
              w-10 h-10 sm:w-12 sm:h-12 rounded-full
              flex items-center justify-center
              border border-white/10 bg-black/30 backdrop-blur-md text-white/50
              hover:border-[#c084fc]/40 hover:text-[#c084fc] hover:bg-black/50
              transition-all duration-300
              disabled:opacity-20 disabled:cursor-not-allowed
            "
          >
            <ChevronLeft size={18} />
          </button>

          <button
            type="button"
            onClick={goRight}
            aria-label="Next event"
            disabled={filteredEvents.length <= 1}
            className="
              events-carousel-arrow
              absolute right-0 sm:right-2 z-30
              w-10 h-10 sm:w-12 sm:h-12 rounded-full
              flex items-center justify-center
              border border-white/10 bg-black/30 backdrop-blur-md text-white/50
              hover:border-[#c084fc]/40 hover:text-[#c084fc] hover:bg-black/50
              transition-all duration-300
              disabled:opacity-20 disabled:cursor-not-allowed
            "
          >
            <ChevronRight size={18} />
          </button>

          {isLoading && events.length === 0 ? (
            <div
              role="status"
              aria-label="Loading the event lineup"
              className="events-carousel flex items-center justify-center gap-3 sm:gap-5 lg:gap-6"
            >
              {[-1, 0, 1].map((position) => (
                <EventCardSkeleton key={position} position={position} />
              ))}
            </div>
          ) : filteredEvents.length > 0 ? (
            <>
              {loadError && events.length > 0 && (
                <p
                  role="status"
                  className="absolute bottom-3 left-1/2 z-30 -translate-x-1/2 rounded-full border border-white/10 bg-black/50 px-3 py-1.5 text-center font-space-mono text-[9px] uppercase tracking-wider text-white/55 backdrop-blur"
                >
                  Showing saved events · registrations temporarily paused
                </p>
              )}
            <div
              key={filterRevision}
              className="events-carousel event-card-filter-transition flex items-center justify-center gap-3 sm:gap-5 lg:gap-6"
            >
              {visibleCards.map(({ event, position }) => (
                <EventCard
                  key={event.id}
                  event={event}
                  position={position}
                  onClick={() => handleCardClick(event, position)}
                />
              ))}
            </div>
            </>
          ) : loadError ? (
            <section
              role="status"
              className="mx-5 w-full max-w-lg rounded-2xl border border-pink-300/20 bg-[#100b16]/75 px-6 py-8 text-center shadow-[0_20px_70px_rgba(0,0,0,0.35)] backdrop-blur-xl sm:px-9"
            >
              <div className="mx-auto mb-5 flex h-12 w-12 items-center justify-center rounded-full border border-pink-300/25 bg-pink-400/10 text-pink-300">
                <CircleAlert size={23} aria-hidden="true" />
              </div>
              <p className="font-space-mono text-[9px] uppercase tracking-[0.25em] text-pink-300">
                Temporary service pause
              </p>
              <h2 className="mt-3 font-squid text-xl text-white sm:text-2xl">
                The games will be back soon.
              </h2>
              <p className="mx-auto mt-3 max-w-sm text-sm leading-6 text-white/60">
                {REGISTRATION_PAUSED
                  ? "Our event service is temporarily unavailable while access is restored. Registration is paused too. Please check back soon."
                  : "We couldn’t refresh the games right now. Please try again in a moment."}
              </p>
              <p className="mx-auto mt-4 max-w-sm border-t border-white/10 pt-4 text-xs leading-5 text-white/50">
                For team registration or event details, please contact the lead for that event.
              </p>
              <div className="mt-6 flex w-full flex-wrap items-center justify-center gap-3">
                <Link
                  to="/contact_us"
                  className="inline-flex min-h-11 cursor-pointer items-center justify-center rounded-lg border border-pink-300/55 bg-gradient-to-r from-pink-500/25 to-fuchsia-500/20 px-5 font-a24 text-[10px] font-semibold uppercase tracking-[0.16em] text-pink-100 shadow-[0_5px_22px_rgba(236,72,153,0.14)] transition-all duration-200 hover:-translate-y-0.5 hover:border-pink-200 hover:from-pink-500/40 hover:to-fuchsia-500/35 hover:text-white hover:shadow-[0_8px_30px_rgba(236,72,153,0.28)] active:translate-y-0 active:scale-[0.98] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-pink-300"
                >
                  Contact us
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    setIsLoading(true);
                    setRefreshAttempt((attempt) => attempt + 1);
                  }}
                  disabled={isLoading}
                  className="inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-lg border border-[#026d63]/65 bg-[#026d63]/15 px-5 font-a24 text-[10px] font-semibold uppercase tracking-[0.15em] text-[#b8eee2] shadow-[0_4px_18px_rgba(2,109,99,0.16)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#42bca9] hover:bg-[#026d63]/30 hover:text-white hover:shadow-[0_8px_26px_rgba(2,109,99,0.25)] active:translate-y-0 active:scale-[0.98] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-[#42bca9] disabled:cursor-wait disabled:opacity-60"
                >
                  <RefreshCw size={14} className={isLoading ? "animate-spin" : ""} aria-hidden="true" />
                  {isLoading ? "Checking…" : "Try again"}
                </button>
              </div>
            </section>
          ) : (
            <p role="status" className="mx-12 text-center font-space-mono text-sm text-white/60">
              {searchTerm
                ? "No events found. Try a different search or change your filters."
                : "No events match your filters."}
            </p>
          )}
        </div>
      </div>

      <div
        aria-hidden="true"
        className={`pointer-events-none fixed inset-0 z-[100] bg-black transition-opacity duration-700 ease-out ${
          showIntro ? "opacity-100" : "opacity-0"
        }`}
      />
    </main>
  );
};

export default Events;
