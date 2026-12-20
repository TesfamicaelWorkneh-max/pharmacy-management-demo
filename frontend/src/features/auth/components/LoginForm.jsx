
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";

import {
  Eye,
  EyeOff,
  LockKeyhole,
  UserRound,
  ArrowRight,
  HeartPulse,
  LoaderCircle,
} from "lucide-react";

import { useAuth } from "@/features/auth/hooks/useAuth";
import { usePublicWebsiteAssets } from "@/features/website-assets/hooks/useWebsiteAssets";

// --------------------------------------------------
// LOGO WITH SKELETON
// --------------------------------------------------

function LogoWithSkeleton({ src, alt, width, height, className }) {
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setLoaded(false);
  }, [src]);

  return (
    <div className="relative shrink-0">
      {!loaded && (
        <div className="absolute inset-0 animate-pulse rounded-xl bg-slate-200 dark:bg-slate-700" />
      )}

      <Image
        src={src}
        alt={alt}
        width={width}
        height={height}
        priority
        unoptimized
        onLoad={() => setLoaded(true)}
        onError={() => setLoaded(true)}
        className={`${className} transition-opacity duration-500 ${
          loaded ? "opacity-100" : "opacity-0"
        }`}
      />
    </div>
  );
}

export default function LoginForm() {
  const router = useRouter();

  const { login, user, loading } = useAuth();

  const { data: websiteAssetsResponse } = usePublicWebsiteAssets();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [heroLoaded, setHeroLoaded] = useState(false);

  // --------------------------------------------------
  // CLIENT MOUNT
  // --------------------------------------------------

  useEffect(() => {
    setMounted(true);
  }, []);

  // --------------------------------------------------
  // WEBSITE IMAGES
  // --------------------------------------------------

  const websiteAssets = websiteAssetsResponse?.data?.assets || [];

  const uploadedLogoUrl =
    websiteAssets.find((asset) => asset.key === "LOGO")?.url || null;

  const uploadedHeroUrl =
    websiteAssets.find((asset) => asset.key === "SIGN_IN_HERO")?.url || null;

  const logoUrl = mounted
    ? uploadedLogoUrl || "/images/logo.jpg"
    : "/images/logo.jpg";

  const heroUrl = mounted ? uploadedHeroUrl : null;

  // --------------------------------------------------
  // HERO IMAGE LOADING
  // --------------------------------------------------

  useEffect(() => {
    setHeroLoaded(false);
  }, [heroUrl]);

  // --------------------------------------------------
  // REDIRECT AUTHENTICATED USERS
  // --------------------------------------------------

  useEffect(() => {
    if (!loading && user) {
      router.replace("/dashboard");
    }
  }, [loading, user, router]);

  // --------------------------------------------------
  // LOGIN
  // --------------------------------------------------

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (submitting) return;

    setError("");
    setSubmitting(true);

    try {
      await login(username.trim().toLowerCase(), password);

      router.replace("/dashboard");
    } catch (err) {
      setError(
        err.message || "Unable to sign in. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  // --------------------------------------------------
  // LOADING SCREEN
  // --------------------------------------------------

  if (loading || user) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 dark:bg-slate-950">
        <div className="flex flex-col items-center gap-4">
          <LogoWithSkeleton
            src={logoUrl}
            alt="Woyinetibeb Pharmacy"
            width={160}
            height={160}
            className="h-28 w-28 object-contain"
          />

          <LoaderCircle
            size={22}
            className="animate-spin text-emerald-600"
          />

          <p className="text-sm text-slate-500 dark:text-slate-400">
            {loading
              ? "Restoring your session..."
              : "Opening your workspace..."}
          </p>
        </div>
      </main>
    );
  }

  // --------------------------------------------------
  // LOGIN PAGE
  // --------------------------------------------------

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-slate-50 px-4 py-8 dark:bg-slate-950 sm:px-6">
      <div className="pointer-events-none absolute -left-32 -top-32 h-96 w-96 rounded-full bg-emerald-200/40 blur-3xl dark:bg-emerald-900/20" />

      <div className="pointer-events-none absolute -bottom-32 -right-32 h-96 w-96 rounded-full bg-teal-200/40 blur-3xl dark:bg-teal-900/20" />

      <div className="relative grid w-full max-w-6xl overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xl shadow-slate-200/50 dark:border-slate-800 dark:bg-slate-900 dark:shadow-black/20 lg:min-h-[650px] lg:grid-cols-2">

        {/* ==========================================
            BRANDING SECTION
        ========================================== */}

        <section className="relative hidden flex-col justify-between overflow-hidden bg-gradient-to-br from-emerald-800 via-emerald-900 to-slate-950 p-12 text-white lg:flex xl:p-16">

          {/* HERO IMAGE PLACEHOLDER AND IMAGE */}

          {heroUrl && (
            <div className="absolute inset-0">
              {!heroLoaded && (
                <div className="absolute inset-0 animate-pulse bg-emerald-900/70" />
              )}

              <img
                src={heroUrl}
                alt=""
                aria-hidden="true"
                onLoad={() => setHeroLoaded(true)}
                onError={() => setHeroLoaded(true)}
                className={`h-full w-full object-cover transition-opacity duration-700 ${
                  heroLoaded ? "opacity-100" : "opacity-0"
                }`}
              />

              <div className="absolute inset-0 bg-gradient-to-br from-emerald-950/40 to-slate-950/50" />
            </div>
          )}

          {/* DECORATIVE CIRCLES */}

          <div className="pointer-events-none absolute -right-36 -top-36 h-[450px] w-[450px] rounded-full border border-white/10" />

          <div className="pointer-events-none absolute -right-20 -top-20 h-[320px] w-[320px] rounded-full border border-white/10" />

          <div className="pointer-events-none absolute -bottom-40 -left-32 h-[450px] w-[450px] rounded-full bg-emerald-400/10 blur-3xl" />

          {/* BRAND LOGO */}

          <div className="relative z-10 flex items-center gap-5">
            <LogoWithSkeleton
              src={logoUrl}
              alt="Woyinetibeb Pharmacy"
              width={180}
              height={180}
              className="h-24 w-24 object-contain"
            />

            <div>
              <h2 className="text-xl font-bold tracking-tight">
                Woyinetibeb
              </h2>

              <p className="text-sm text-emerald-200">
                Pharmacy & Healthcare
              </p>
            </div>
          </div>

          {/* BRAND MESSAGE */}

          <div className="relative z-10 max-w-lg">
            <h1 className="text-4xl font-bold leading-tight tracking-tight xl:text-5xl">
              Wellness.
              <br />
              Care.
              <br />
              <span className="text-emerald-300">
                Knowledge.
              </span>
            </h1>

            <div className="mt-7 h-1 w-16 rounded-full bg-emerald-400" />

            <p className="mt-7 max-w-md text-base leading-8 text-emerald-100/80">
              Your trusted partner in better health and a healthier tomorrow.
              Providing quality care through knowledge, dedication, and service.
            </p>

            <div className="mt-10 flex items-center gap-3 text-emerald-200/80">
              <HeartPulse size={22} />

              <span className="text-sm">
                Healthcare with care.
              </span>
            </div>
          </div>

          {/* FOOTER */}

          <p className="relative z-10 text-xs text-emerald-100/50">
            © {new Date().getFullYear()} Woyinetibeb Pharmacy
          </p>
        </section>

        {/* ==========================================
            LOGIN SECTION
        ========================================== */}

        <section className="flex flex-col justify-center px-6 py-10 sm:px-12 lg:px-12 xl:px-16">

          {/* MOBILE BRAND */}

          <div className="mb-10 flex items-center gap-4 lg:hidden">
            <LogoWithSkeleton
              src={logoUrl}
              alt="Woyinetibeb Pharmacy logo"
              width={120}
              height={120}
              className="h-20 w-20 object-contain"
            />

            <div>
              <h2 className="font-bold text-slate-900 dark:text-white">
                Woyinetibeb Pharmacy
              </h2>

              <p className="text-xs text-slate-500 dark:text-slate-400">
                Pharmacy & Healthcare
              </p>
            </div>
          </div>

          {/* HEADING */}

          <div className="mb-9">
            <h2 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-4xl">
              Welcome back
            </h2>

            <p className="mt-3 text-sm leading-6 text-slate-500 dark:text-slate-400">
              Sign in to access your pharmacy workspace.
            </p>
          </div>

          {/* LOGIN FORM */}

          <form onSubmit={handleSubmit} className="space-y-5">

            {/* USERNAME */}

            <div>
              <label
                htmlFor="username"
                className="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-300"
              >
                Username
              </label>

              <div className="group flex h-14 items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 transition-all focus-within:border-emerald-500 focus-within:bg-white focus-within:ring-4 focus-within:ring-emerald-500/10 dark:border-slate-700 dark:bg-slate-800/60 dark:focus-within:bg-slate-800">
                <UserRound
                  size={19}
                  className="shrink-0 text-slate-400 transition-colors group-focus-within:text-emerald-600"
                />

                <input
                  id="username"
                  type="text"
                  value={username}
                  onChange={(event) => setUsername(event.target.value)}
                  placeholder="Enter your username"
                  autoComplete="username"
                  required
                  disabled={submitting}
                  className="h-full w-full bg-transparent text-sm text-slate-900 outline-none placeholder:text-slate-400 autofill:shadow-[inset_0_0_0_1000px_#f8fafc] autofill:[-webkit-text-fill-color:#0f172a] dark:text-white dark:autofill:shadow-[inset_0_0_0_1000px_#1e293b] dark:autofill:[-webkit-text-fill-color:#fff]"
                />
              </div>
            </div>

            {/* PASSWORD */}

            <div>
              <label
                htmlFor="password"
                className="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-300"
              >
                Password
              </label>

              <div className="group flex h-14 items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 transition-all focus-within:border-emerald-500 focus-within:bg-white focus-within:ring-4 focus-within:ring-emerald-500/10 dark:border-slate-700 dark:bg-slate-800/60 dark:focus-within:bg-slate-800">
                <LockKeyhole
                  size={19}
                  className="shrink-0 text-slate-400 transition-colors group-focus-within:text-emerald-600"
                />

                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  required
                  disabled={submitting}
                  className="h-full w-full bg-transparent text-sm text-slate-900 outline-none placeholder:text-slate-400 autofill:shadow-[inset_0_0_0_1000px_#f8fafc] autofill:[-webkit-text-fill-color:#0f172a] dark:text-white dark:autofill:shadow-[inset_0_0_0_1000px_#1e293b] dark:autofill:[-webkit-text-fill-color:#fff]"
                />

                <button
                  type="button"
                  onClick={() => setShowPassword((current) => !current)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-200 hover:text-slate-700 dark:hover:bg-slate-700 dark:hover:text-white"
                >
                  {showPassword ? (
                    <EyeOff size={19} />
                  ) : (
                    <Eye size={19} />
                  )}
                </button>
              </div>
            </div>

            {/* ERROR */}

            {error && (
              <div
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm leading-5 text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-400"
              >
                {error}
              </div>
            )}

            {/* SUBMIT */}

            <button
              type="submit"
              disabled={submitting}
              className="group flex h-14 w-full items-center justify-center gap-3 rounded-xl bg-emerald-700 px-5 text-sm font-semibold text-white shadow-lg shadow-emerald-700/20 transition-all hover:bg-emerald-800 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-70 dark:bg-emerald-600 dark:hover:bg-emerald-500"
            >
              {submitting ? (
                <>
                  <LoaderCircle
                    size={19}
                    className="animate-spin"
                  />

                  Signing in...
                </>
              ) : (
                <>
                  Sign in

                  <ArrowRight
                    size={19}
                    className="transition-transform group-hover:translate-x-1"
                  />
                </>
              )}
            </button>
          </form>
        </section>
      </div>
    </main>
  );
}
