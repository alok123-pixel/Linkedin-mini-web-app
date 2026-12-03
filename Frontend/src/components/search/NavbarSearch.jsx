import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowRight,
  BriefcaseBusiness,
  Building2,
  FileText,
  Loader2,
  Search,
  UserRound,
  X,
} from "lucide-react";

import api from "../../services/api";
import { useTypingPlaceholder } from "./useTypingPlaceholder";

const SEARCH_PROMPTS = [
  "Search professionals...",
  "Search React or Node jobs...",
  "Search tech companies...",
  "Search posts & skills...",
];

function NavbarSearch({ variant = "desktop", onNavigate }) {
  const [query, setQuery] = useState("");
  const [focused, setFocused] = useState(false);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState({
    people: [],
    companies: [],
    jobs: [],
    posts: [],
  });

  const containerRef = useRef(null);
  const inputRef = useRef(null);
  const navigate = useNavigate();

  const animatedText = useTypingPlaceholder(
    SEARCH_PROMPTS,
    focused || query.length > 0
  );

  // Close dropdown on outside click or Escape
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target)
      ) {
        setOpen(false);
      }
    };

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setOpen(false);
        inputRef.current?.blur();
      } else if (
        variant === "desktop" &&
        (event.ctrlKey || event.metaKey) &&
        event.key.toLowerCase() === "k"
      ) {
        event.preventDefault();
        inputRef.current?.focus();
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [variant]);

  // Debounced live search
  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      return undefined;
    }

    let ignore = false;
    const timer = window.setTimeout(async () => {
      setLoading(true);
      try {
        const response = await api.get("/search", {
          params: { q: trimmed, limit: 4 },
        });
        if (!ignore) {
          setResults({
            people: response.data?.people || [],
            companies: response.data?.companies || [],
            jobs: response.data?.jobs || [],
            posts: response.data?.posts || [],
          });
          setOpen(true);
        }
      } catch {
        if (!ignore) {
          setResults({ people: [], companies: [], jobs: [], posts: [] });
        }
      } finally {
        if (!ignore) setLoading(false);
      }
    }, 280);

    return () => {
      ignore = true;
      window.clearTimeout(timer);
    };
  }, [query]);

  const navigateTo = (path) => {
    setOpen(false);
    onNavigate?.();
    navigate(path);
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) return;
    navigateTo(`/search?q=${encodeURIComponent(trimmed)}`);
  };

  const handleClear = () => {
    setQuery("");
    setResults({ people: [], companies: [], jobs: [], posts: [] });
    setOpen(false);
    inputRef.current?.focus();
  };

  const hasQuery = query.trim().length > 0;
  const totalMatches =
    results.people.length +
    results.companies.length +
    results.jobs.length +
    results.posts.length;

  const wrapperClass =
    variant === "desktop"
      ? "relative hidden w-60 lg:block xl:w-72"
      : "relative mb-4 w-full";

  return (
    <div className={wrapperClass} ref={containerRef}>
      <form
        onSubmit={handleSubmit}
        className={`flex items-center gap-2 rounded-xl border px-3.5 py-2 transition-all ${
          focused
            ? "border-blue-400 bg-white ring-2 ring-blue-100"
            : "border-transparent bg-gray-100 hover:bg-gray-200/70"
        }`}
      >
        <Search
          size={16}
          className={`shrink-0 transition-colors ${
            focused ? "text-blue-600" : "text-gray-500"
          }`}
        />

        <div className="relative flex-1">
          {!query && (
            <div className="pointer-events-none absolute inset-0 flex items-center overflow-hidden whitespace-nowrap text-sm text-gray-500">
              <span className="truncate">
                {focused ? "Type to search..." : animatedText}
              </span>
              {!focused && (
                <span
                  aria-hidden="true"
                  className="ml-0.5 inline-block h-4 w-[1.5px] animate-pulse bg-blue-500"
                />
              )}
            </div>
          )}

          <input
            ref={inputRef}
            type="text"
            value={query}
            onFocus={() => {
              setFocused(true);
              if (hasQuery) setOpen(true);
            }}
            onBlur={() => setFocused(false)}
            onChange={(event) => {
              const nextValue = event.target.value;
              setQuery(nextValue);
              if (!nextValue.trim()) {
                setOpen(false);
              }
            }}
            aria-label="Search professionals, companies, jobs, and posts"
            className="w-full bg-transparent text-sm text-gray-800 outline-none"
          />
        </div>

        {loading ? (
          <Loader2 size={15} className="shrink-0 animate-spin text-blue-600" />
        ) : query ? (
          <button
            type="button"
            onClick={handleClear}
            aria-label="Clear search"
            className="shrink-0 rounded-full p-0.5 text-gray-400 hover:bg-gray-200 hover:text-gray-600"
          >
            <X size={14} />
          </button>
        ) : (
          variant === "desktop" && (
            <kbd className="hidden shrink-0 rounded border border-gray-300 bg-white px-1.5 py-0.5 text-[10px] font-semibold text-gray-400 xl:inline-block">
              Ctrl K
            </kbd>
          )
        )}
      </form>

      {/* Live Search Dropdown */}
      {open && hasQuery && (
        <div className="absolute left-0 right-0 z-50 mt-2 max-h-[75vh] min-w-[300px] overflow-y-auto rounded-2xl border border-gray-200 bg-white shadow-xl sm:w-96">
          {loading && totalMatches === 0 ? (
            <div className="flex items-center justify-center gap-2 py-8 text-xs text-gray-500">
              <Loader2 size={16} className="animate-spin text-blue-600" />
              Searching Brighter...
            </div>
          ) : totalMatches === 0 ? (
            <div className="px-4 py-8 text-center">
              <p className="text-sm font-semibold text-gray-700">
                No quick matches for &ldquo;{query.trim()}&rdquo;
              </p>
              <p className="mt-1 text-xs text-gray-500">
                Try another keyword or press Enter to view full search.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-gray-100">
              {/* People */}
              {results.people.length > 0 && (
                <div className="p-2">
                  <p className="px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-gray-400">
                    People
                  </p>
                  {results.people.map((person) => (
                    <button
                      key={person._id}
                      type="button"
                      onClick={() =>
                        navigateTo(
                          `/network?search=${encodeURIComponent(person.name)}`
                        )
                      }
                      className="flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left transition hover:bg-gray-50"
                    >
                      {person.profile?.profileImage ? (
                        <img
                          src={person.profile.profileImage}
                          alt={person.name}
                          className="h-9 w-9 shrink-0 rounded-full object-cover"
                        />
                      ) : (
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-100 text-xs font-bold text-blue-700">
                          {person.name?.charAt(0)?.toUpperCase() || (
                            <UserRound size={15} />
                          )}
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-gray-800">
                          {person.name}
                        </p>
                        <p className="truncate text-xs text-gray-500">
                          {person.profile?.headline || "Candidate"}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              )}

              {/* Companies */}
              {results.companies.length > 0 && (
                <div className="p-2">
                  <p className="px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-gray-400">
                    Companies
                  </p>
                  {results.companies.map((company) => {
                    const companyName =
                      company.profile?.companyName || company.name;
                    return (
                      <button
                        key={company._id}
                        type="button"
                        onClick={() =>
                          navigateTo(
                            `/network?search=${encodeURIComponent(companyName)}`
                          )
                        }
                        className="flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left transition hover:bg-gray-50"
                      >
                        {company.profile?.logo ? (
                          <img
                            src={company.profile.logo}
                            alt={companyName}
                            className="h-9 w-9 shrink-0 rounded-xl object-cover"
                          />
                        ) : (
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                            <Building2 size={16} />
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-gray-800">
                            {companyName}
                          </p>
                          <p className="truncate text-xs text-gray-500">
                            {company.profile?.industry || "Company"}
                            {company.profile?.location
                              ? ` · ${company.profile.location}`
                              : ""}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Jobs */}
              {results.jobs.length > 0 && (
                <div className="p-2">
                  <p className="px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-gray-400">
                    Jobs
                  </p>
                  {results.jobs.map((job) => (
                    <button
                      key={job._id}
                      type="button"
                      onClick={() =>
                        navigateTo(
                          `/jobs?search=${encodeURIComponent(job.title)}`
                        )
                      }
                      className="flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left transition hover:bg-gray-50"
                    >
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
                        <BriefcaseBusiness size={16} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-gray-800">
                          {job.title}
                        </p>
                        <p className="truncate text-xs text-gray-500">
                          {job.companyProfile?.companyName ||
                            job.company?.name ||
                            "Company"}{" "}
                          · {job.location}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              )}

              {/* Posts */}
              {results.posts.length > 0 && (
                <div className="p-2">
                  <p className="px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-gray-400">
                    Posts
                  </p>
                  {results.posts.map((post) => (
                    <button
                      key={post._id}
                      type="button"
                      onClick={() =>
                        navigateTo(
                          `/search?q=${encodeURIComponent(query.trim())}&tab=posts`
                        )
                      }
                      className="flex w-full items-start gap-3 rounded-xl px-2.5 py-2 text-left transition hover:bg-gray-50"
                    >
                      <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                        <FileText size={15} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-semibold text-gray-700">
                          {post.authorProfile?.companyName ||
                            post.author?.name ||
                            "Member"}
                        </p>
                        <p className="line-clamp-1 text-xs text-gray-500">
                          {post.content}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Footer CTA */}
          <button
            type="button"
            onClick={() =>
              navigateTo(`/search?q=${encodeURIComponent(query.trim())}`)
            }
            className="flex w-full items-center justify-between border-t border-gray-100 bg-gray-50/80 px-4 py-2.5 text-xs font-semibold text-blue-600 transition hover:bg-blue-50"
          >
            <span>See all results for &ldquo;{query.trim()}&rdquo;</span>
            <ArrowRight size={14} />
          </button>
        </div>
      )}
    </div>
  );
}

export default NavbarSearch;
