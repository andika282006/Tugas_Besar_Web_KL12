"use client";

import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  BookOpen,
  Eye,
  EyeOff,
  LogIn,
} from "lucide-react";
import { loginSchema, formatZodErrors } from "@/lib/validators";
import styles from "./login.module.css";

type Point = { x: number; y: number };

const idleLooks = [
  { x: 0.2, y: 0.3 },
  { x: 0.8, y: 0.3 },
  { x: 0.8, y: 0.75 },
  { x: 0.2, y: 0.75 },
];

export default function LoginPage() {
  const router = useRouter();
  const illustrationRef = useRef<SVGSVGElement>(null);
  const emailInputRef = useRef<HTMLInputElement>(null);
  const passwordInputRef = useRef<HTMLInputElement>(null);
  const moveEyesRef = useRef<(point: Point) => void>(() => {});
  const lastPointerMoveAtRef = useRef(0);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [passwordActive, setPasswordActive] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(false);
  const [introComplete, setIntroComplete] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updateMotionPreference = () => setReduceMotion(mediaQuery.matches);
    updateMotionPreference();
    mediaQuery.addEventListener("change", updateMotionPreference);
    return () => mediaQuery.removeEventListener("change", updateMotionPreference);
  }, []);

  useEffect(() => {
    const timeout = window.setTimeout(
      () => setIntroComplete(true),
      reduceMotion ? 0 : 1550,
    );
    return () => window.clearTimeout(timeout);
  }, [reduceMotion]);

  useEffect(() => {
    const illustration = illustrationRef.current;
    if (!illustration) return;

    const pupils = Array.from(
      illustration.querySelectorAll<SVGElement>(`.${styles.pupil}`),
    );
    const doodles = Array.from(
      illustration.querySelectorAll<SVGGElement>(`.${styles.doodle}`),
    );
    let lookIndex = 0;
    let idleTimer = 0;
    let blinkTimer = 0;
    const blinkResetTimers = new Set<number>();

    const moveEyes = (point: Point) => {
      const bounds = illustration.getBoundingClientRect();
      if (!bounds.width || !bounds.height) return;

      const target = {
        x: ((point.x - bounds.left) / bounds.width) * 520,
        y: ((point.y - bounds.top) / bounds.height) * 410,
      };

      pupils.forEach((pupil) => {
        const [eyeX, eyeY] = pupil.dataset.eye!.split(",").map(Number);
        const dx = target.x - eyeX;
        const dy = target.y - eyeY;
        const distanceToTarget = Math.hypot(dx, dy) || 1;
        const distance = Math.min(3.2, distanceToTarget / 42);
        pupil.style.transform = `translate(${(dx / distanceToTarget) * distance}px, ${(dy / distanceToTarget) * distance}px)`;
      });
    };

    moveEyesRef.current = moveEyes;

    const lookAround = () => {
      const bounds = illustration.getBoundingClientRect();
      if (!bounds.width || !bounds.height) return;
      const look = idleLooks[lookIndex % idleLooks.length];
      lookIndex += 1;
      moveEyes({
        x: bounds.left + bounds.width * look.x,
        y: bounds.top + bounds.height * look.y,
      });
    };

    const handlePointerMove = (event: PointerEvent) => {
      lastPointerMoveAtRef.current = Date.now();
      if (!passwordActive) moveEyes({ x: event.clientX, y: event.clientY });
    };

    document.addEventListener("pointermove", handlePointerMove);
    idleTimer = window.setInterval(() => {
      if (document.hidden || reduceMotion || passwordActive) return;
      if (Date.now() - lastPointerMoveAtRef.current >= 1800) lookAround();
    }, 2600);

    const scheduleBlink = () => {
      blinkTimer = window.setTimeout(() => {
        if (!document.hidden && !reduceMotion && !passwordActive) {
          const candidates = doodles.filter((doodle) => (
            !doodle.classList.contains(styles.isEntering)
          ));
          const doodle = candidates[Math.floor(Math.random() * candidates.length)];
          if (doodle) {
            doodle.classList.add(styles.isBlinking);
            let resetTimer = 0;
            resetTimer = window.setTimeout(() => {
              doodle.classList.remove(styles.isBlinking);
              blinkResetTimers.delete(resetTimer);
            }, 150);
            blinkResetTimers.add(resetTimer);
          }
        }
        scheduleBlink();
      }, 2400 + Math.random() * 2800);
    };

    if (!reduceMotion) scheduleBlink();

    return () => {
      document.removeEventListener("pointermove", handlePointerMove);
      window.clearInterval(idleTimer);
      window.clearTimeout(blinkTimer);
      blinkResetTimers.forEach((timer) => window.clearTimeout(timer));
      doodles.forEach((doodle) => doodle.classList.remove(styles.isBlinking));
      moveEyesRef.current = () => {};
    };
  }, [passwordActive, reduceMotion]);

  useEffect(() => {
    const illustration = illustrationRef.current;
    if (!illustration || !introComplete || reduceMotion) return;

    const doodles = Array.from(
      illustration.querySelectorAll<SVGGElement>(`.${styles.doodle}`),
    );
    const motions = [styles.moveSquash, styles.moveStretch, styles.moveWiggle];
    const fallbackTimers = new Set<number>();
    let motionTimer = 0;

    const scheduleMotion = () => {
      motionTimer = window.setTimeout(() => {
        if (!document.hidden) {
          const available = doodles.filter((doodle) => (
            !doodle.classList.contains(styles.isMoving) &&
            !doodle.classList.contains(styles.isEntering)
          ));
          if (available.length) {
            const doodle = available[Math.floor(Math.random() * available.length)];
            const motion = motions[Math.floor(Math.random() * motions.length)];
            const duration = 580 + Math.random() * 620;
            let fallbackTimer = 0;
            const clearMotion = () => {
              doodle.classList.remove(styles.isMoving, motion);
              doodle.style.removeProperty("--motion-duration");
            };
            const handleAnimationEnd = (event: AnimationEvent) => {
              if (event.target !== doodle) return;
              window.clearTimeout(fallbackTimer);
              fallbackTimers.delete(fallbackTimer);
              doodle.removeEventListener("animationend", handleAnimationEnd);
              clearMotion();
            };

            doodle.style.setProperty("--motion-duration", `${duration}ms`);
            doodle.classList.add(styles.isMoving, motion);
            doodle.addEventListener("animationend", handleAnimationEnd);
            fallbackTimer = window.setTimeout(() => {
              doodle.removeEventListener("animationend", handleAnimationEnd);
              fallbackTimers.delete(fallbackTimer);
              clearMotion();
            }, duration + 100);
            fallbackTimers.add(fallbackTimer);
          }
        }
        scheduleMotion();
      }, 350 + Math.random() * 950);
    };

    scheduleMotion();

    return () => {
      window.clearTimeout(motionTimer);
      fallbackTimers.forEach((timer) => window.clearTimeout(timer));
      doodles.forEach((doodle) => {
        doodle.classList.remove(
          styles.isMoving,
          styles.moveSquash,
          styles.moveStretch,
          styles.moveWiggle,
        );
        doodle.style.removeProperty("--motion-duration");
      });
    };
  }, [introComplete, reduceMotion]);

  function lookAtInput(input: HTMLInputElement | null) {
    if (!input) return;
    const bounds = input.getBoundingClientRect();
    moveEyesRef.current({
      x: bounds.left + bounds.width * 0.72,
      y: bounds.top + bounds.height / 2,
    });
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFieldErrors({});
    setServerError("");
    setNotice("");

    const parsed = loginSchema.safeParse({ email, password });
    if (!parsed.success) {
      setFieldErrors(formatZodErrors(parsed.error));
      return;
    }

    setLoading(true);
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const data = await response.json();

      if (!response.ok) {
        if (data.errors) setFieldErrors(data.errors);
        setServerError(data.message || "Login gagal");
        return;
      }

      router.push(data.user?.role === "admin" ? "/admin" : "/katalog");
      router.refresh();
    } catch {
      setServerError("Tidak dapat terhubung ke server");
    } finally {
      setLoading(false);
    }
  }

  function fillDemo(demoEmail: string) {
    setEmail(demoEmail);
    setPassword("kampus123");
    setFieldErrors({});
    setServerError("");
    setNotice("");
  }

  const entryClass = (direction: string) => (
    introComplete ? "" : `${styles.isEntering} ${direction}`
  );
  const emailComplete = loginSchema.shape.email.safeParse(email).success;

  return (
    <div className={styles.page}>
      <div className={styles.shell}>
        <section
          className={`${styles.artPanel} ${emailComplete && !passwordActive ? styles.isEmailReady : ""} ${passwordActive ? styles.isPassword : ""}`}
          aria-label="Ilustrasi doodle animasi"
        >
          <div className={styles.brand}>
            <span className={styles.brandMark} aria-hidden="true">
              <BookOpen size={19} strokeWidth={1.8} />
            </span>
            Perpustakaan Kampus
          </div>

          <svg
            ref={illustrationRef}
            className={styles.illustration}
            viewBox="0 0 520 410"
            role="img"
            aria-label="Empat karakter doodle yang melihat ke arah kursor"
          >
            <defs>
              <filter id="login-shadow" x="-30%" y="-30%" width="160%" height="180%">
                <feDropShadow dx="0" dy="10" stdDeviation="9" floodColor="#514461" floodOpacity=".12" />
              </filter>
              <linearGradient id="login-purple" x1="0" y1="0" x2="1" y2="1">
                <stop stopColor="#8056f2" />
                <stop offset="1" stopColor="#5125d6" />
              </linearGradient>
              <linearGradient id="login-yellow" x1="0" y1="0" x2="1" y2="1">
                <stop stopColor="#ffd94f" />
                <stop offset="1" stopColor="#f2bc0d" />
              </linearGradient>
            </defs>
            <circle cx="266" cy="197" r="151" fill="#fff" opacity=".56" />
            <circle cx="83" cy="144" r="5" fill="#c5b7f5" />
            <circle cx="439" cy="241" r="4" fill="#f3c8a9" />
            <path d="M85 331h350" stroke="#d7d3dd" strokeWidth="3" strokeLinecap="round" />
            <ellipse cx="263" cy="333" rx="162" ry="15" fill="#d9d4df" opacity=".54" />

            <g
              className={`${styles.doodle} ${styles.doodlePurple} ${entryClass(styles.entryLeft)}`}
              filter="url(#login-shadow)"
            >
              <path d="M151 331 174 109q2-17 19-17h92q15 0 13 17l-26 222H151Z" fill="url(#login-purple)" />
              <path d="M176 111q1-12 15-12h87q9 0 9 10l-2 17H174l2-15Z" fill="#906cfa" opacity=".55" />
              <g>
                <ellipse className={styles.eyeWhite} cx="218" cy="142" rx="9" ry="12" fill="#fff" />
                <ellipse className={styles.pupil} data-eye="218,142" cx="218" cy="143" rx="4" ry="6" fill="#28232f" />
                <path className={styles.eyelid} d="M208 143q10-8 20 0" fill="none" stroke="#30273b" strokeWidth="3.5" strokeLinecap="round" />
              </g>
              <g>
                <ellipse className={styles.eyeWhite} cx="256" cy="142" rx="9" ry="12" fill="#fff" />
                <ellipse className={styles.pupil} data-eye="256,142" cx="256" cy="143" rx="4" ry="6" fill="#28232f" />
                <path className={styles.eyelid} d="M246 143q10-8 20 0" fill="none" stroke="#30273b" strokeWidth="3.5" strokeLinecap="round" />
              </g>
              <path className={styles.normalFace} d="M207 125q9-6 18-1m22 0q9-6 18-1" fill="none" stroke="#38256c" strokeWidth="3" strokeLinecap="round" />
              <path className={styles.normalFace} d="M226 165q12 11 25-1" fill="none" stroke="#38256c" strokeWidth="3.3" strokeLinecap="round" />
              <path className={styles.passwordFace} d="M207 127q9 2 18-3m22-1q9 2 18-3" fill="none" stroke="#38256c" strokeWidth="3" strokeLinecap="round" />
              <path className={styles.passwordFace} d="M227 169q11-8 22 1" fill="none" stroke="#38256c" strokeWidth="3.3" strokeLinecap="round" />
              <path className={styles.emailFace} d="M207 119q9-8 18-2m22-1q9-7 18 0" fill="none" stroke="#38256c" strokeWidth="3" strokeLinecap="round" />
              <ellipse className={styles.emailFace} cx="239" cy="166" rx="5" ry="7" fill="#38256c" />
              <circle cx="191" cy="176" r="3" fill="#ffb5a0" opacity=".8" />
              <circle cx="273" cy="176" r="3" fill="#ffb5a0" opacity=".8" />
            </g>

            <g
              className={`${styles.doodle} ${styles.doodleBlack} ${entryClass(styles.entryTop)}`}
              filter="url(#login-shadow)"
            >
              <path d="M246 331 265 197q2-15 17-15h67q15 0 13 15l-16 134h-100Z" fill="#302d37" />
              <g>
                <ellipse className={styles.eyeWhite} cx="294" cy="222" rx="8" ry="10" fill="#fff" />
                <ellipse className={styles.pupil} data-eye="294,222" cx="294" cy="223" rx="3.7" ry="5.4" fill="#28232f" />
                <path className={styles.eyelid} d="M285 222q9-7 18 0" fill="none" stroke="#211f26" strokeWidth="3.3" strokeLinecap="round" />
              </g>
              <g>
                <ellipse className={styles.eyeWhite} cx="328" cy="222" rx="8" ry="10" fill="#fff" />
                <ellipse className={styles.pupil} data-eye="328,222" cx="328" cy="223" rx="3.7" ry="5.4" fill="#28232f" />
                <path className={styles.eyelid} d="M319 222q9-7 18 0" fill="none" stroke="#211f26" strokeWidth="3.3" strokeLinecap="round" />
              </g>
              <path className={styles.normalFace} d="M285 207q8-5 16-1m20 1q8-4 16 1" fill="none" stroke="#18161d" strokeWidth="3" strokeLinecap="round" />
              <ellipse className={styles.normalFace} cx="311" cy="251" rx="5" ry="6" fill="#f3a18e" stroke="#1d1b22" strokeWidth="2.5" />
              <path className={styles.passwordFace} d="M285 208q8 5 16 1m20 1q8-5 16-1" fill="none" stroke="#18161d" strokeWidth="3" strokeLinecap="round" />
              <path className={styles.passwordFace} d="M302 252q9-4 18 0" fill="none" stroke="#f3a18e" strokeWidth="3" strokeLinecap="round" />
              <path className={styles.emailFace} d="M285 201q8-7 16-2m20-1q8-6 16 1" fill="none" stroke="#18161d" strokeWidth="3" strokeLinecap="round" />
              <ellipse className={styles.emailFace} cx="311" cy="251" rx="6" ry="8" fill="#f3a18e" stroke="#1d1b22" strokeWidth="2.5" />
            </g>

            <g
              className={`${styles.doodle} ${styles.doodleYellow} ${entryClass(styles.entryRight)}`}
              filter="url(#login-shadow)"
            >
              <path d="M316 331q4-72 24-133 13-38 38-47 21-7 34 12 16 24 10 60l-20 108h-86Z" fill="url(#login-yellow)" />
              <g>
                <ellipse className={styles.eyeWhite} cx="378" cy="196" rx="8" ry="11" fill="#fff" />
                <ellipse className={styles.pupil} data-eye="378,196" cx="378" cy="197" rx="3.6" ry="5.5" fill="#28232f" />
                <path className={styles.eyelid} d="M369 197q9-7 18 0" fill="none" stroke="#4a3b17" strokeWidth="3.3" strokeLinecap="round" />
              </g>
              <path className={styles.normalFace} d="M370 180q8-6 16-1" fill="none" stroke="#6b5014" strokeWidth="3" strokeLinecap="round" />
              <path className={styles.normalFace} d="M397 225q11 13 22 0" fill="none" stroke="#51411b" strokeWidth="3.3" strokeLinecap="round" />
              <path className={styles.passwordFace} d="M370 183q8 5 16 1" fill="none" stroke="#6b5014" strokeWidth="3" strokeLinecap="round" />
              <path className={styles.passwordFace} d="M399 229q9-4 18 0" fill="none" stroke="#51411b" strokeWidth="3.3" strokeLinecap="round" />
              <path className={styles.emailFace} d="M369 176q8-7 16-2" fill="none" stroke="#6b5014" strokeWidth="3" strokeLinecap="round" />
              <ellipse className={styles.emailFace} cx="408" cy="229" rx="5" ry="7" fill="#51411b" />
              <circle cx="364" cy="220" r="4" fill="#fa9a87" opacity=".7" />
            </g>

            <g
              className={`${styles.doodle} ${styles.doodleOrange} ${entryClass(styles.entryBottomLeft)}`}
              filter="url(#login-shadow)"
            >
              <path d="M76 331q3-52 37-82 29-25 71-23 42 2 65 29 22 26 18 76H76Z" fill="#ff762f" />
              <g>
                <ellipse className={styles.eyeWhite} cx="161" cy="278" rx="7" ry="9" fill="#fff" />
                <ellipse className={styles.pupil} data-eye="161,278" cx="161" cy="279" rx="3.4" ry="4.8" fill="#28232f" />
                <path className={styles.eyelid} d="M153 279q8-6 16 0" fill="none" stroke="#4a291f" strokeWidth="3" strokeLinecap="round" />
              </g>
              <g>
                <ellipse className={styles.eyeWhite} cx="193" cy="275" rx="7" ry="9" fill="#fff" />
                <ellipse className={styles.pupil} data-eye="193,275" cx="193" cy="276" rx="3.4" ry="4.8" fill="#28232f" />
                <path className={styles.eyelid} d="M185 276q8-6 16 0" fill="none" stroke="#4a291f" strokeWidth="3" strokeLinecap="round" />
              </g>
              <path className={styles.normalFace} d="M153 264q8-5 16-1m17-2q8-5 16-1" fill="none" stroke="#71351f" strokeWidth="2.8" strokeLinecap="round" />
              <path className={styles.normalFace} d="M167 298q12 12 26 0-2 13-13 13t-13-13Z" fill="#602d24" />
              <path className={styles.normalFace} d="M173 301q7 3 14 0" fill="none" stroke="#fff1df" strokeWidth="2.5" strokeLinecap="round" />
              <circle className={styles.normalFace} cx="145" cy="296" r="5" fill="#ffae9a" opacity=".7" />
              <circle className={styles.normalFace} cx="211" cy="294" r="5" fill="#ffae9a" opacity=".7" />
              <path className={styles.passwordFace} d="M153 267q8 4 16 0m17 0q8 4 16 0" fill="none" stroke="#71351f" strokeWidth="2.8" strokeLinecap="round" />
              <path className={styles.passwordFace} d="M172 304q8-8 16 0" fill="none" stroke="#602d24" strokeWidth="3" strokeLinecap="round" />
              <path className={styles.emailFace} d="M153 259q8-7 16-2m17-2q8-7 16-1" fill="none" stroke="#71351f" strokeWidth="2.8" strokeLinecap="round" />
              <ellipse className={styles.emailFace} cx="180" cy="304" rx="5" ry="7" fill="#602d24" />
            </g>

            <g transform="translate(417 98)">
              <path d="M0 9h12M6 3v12M20 0v7m-3-3.5h6" stroke="#9e8bcf" strokeWidth="2" strokeLinecap="round" />
            </g>
          </svg>

          <div className={styles.artCaption}>
            <h1>Tempat cerita<br />dimulai.</h1>
            <p>Masuk dan temukan bacaan yang bikin harimu lebih seru.</p>
          </div>
        </section>

        <section className={styles.formPanel} aria-labelledby="login-title">
          <div className={styles.formContent}>
            <Link className={styles.backLink} href="/">
              <ArrowLeft size={16} aria-hidden="true" />
              Kembali
            </Link>

            <div className={`${styles.brand} ${styles.mobileBrand}`}>
              <span className={styles.brandMark} aria-hidden="true">
                <BookOpen size={19} strokeWidth={1.8} />
              </span>
              Ruang Baca
            </div>

            <p className={styles.eyebrow}>Portal Perpustakaan</p>
            <h2 id="login-title">Selamat datang!</h2>
            <p className={styles.intro}>Masuk dengan akun kampusmu untuk melanjutkan.</p>

            {serverError && (
              <div className={styles.serverError} role="alert">
                <AlertCircle size={16} aria-hidden="true" />
                <span>{serverError}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate>
              <div className={styles.field}>
                <label htmlFor="email">Email kampus</label>
                <div className={styles.inputWrap}>
                  <svg className={styles.inputIcon} viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <circle cx="12" cy="8" r="3.5" stroke="currentColor" strokeWidth="1.7" />
                    <path d="M5 20c.5-3.6 2.8-5.5 7-5.5s6.5 1.9 7 5.5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
                  </svg>
                  <input
                    ref={emailInputRef}
                    id="email"
                    type="email"
                    autoComplete="username"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    onFocus={() => lookAtInput(emailInputRef.current)}
                    placeholder="nama@kampus.ac.id"
                    aria-invalid={Boolean(fieldErrors.email)}
                  />
                </div>
                {fieldErrors.email && <p className={styles.fieldError}>{fieldErrors.email}</p>}
              </div>

              <div className={`${styles.field} ${styles.passwordField}`}>
                <label htmlFor="password">Kata sandi</label>
                <div className={styles.inputWrap}>
                  <svg className={styles.inputIcon} viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <rect x="4.5" y="10" width="15" height="10" rx="2.5" stroke="currentColor" strokeWidth="1.7" />
                    <path d="M8 10V7.5a4 4 0 0 1 8 0V10m-4 4v2" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
                  </svg>
                  <input
                    ref={passwordInputRef}
                    id="password"
                    type={showPassword ? "text" : "password"}
                    className={showPassword ? styles.passwordInput : undefined}
                    autoComplete="current-password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    onFocus={() => setPasswordActive(true)}
                    onBlur={(event) => {
                      if (!event.currentTarget.parentElement?.contains(event.relatedTarget as Node | null)) {
                        setPasswordActive(false);
                      }
                    }}
                    onPointerEnter={() => setPasswordActive(true)}
                    onPointerLeave={() => {
                      if (document.activeElement !== passwordInputRef.current) {
                        setPasswordActive(false);
                      }
                    }}
                    placeholder="Masukkan kata sandi"
                    aria-invalid={Boolean(fieldErrors.password)}
                  />
                  <button
                    className={styles.passwordToggle}
                    type="button"
                    onClick={() => {
                      setShowPassword((value) => !value);
                      passwordInputRef.current?.focus();
                    }}
                    aria-label={showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
                    aria-pressed={showPassword}
                  >
                    {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                  </button>
                </div>
                {fieldErrors.password && <p className={styles.fieldError}>{fieldErrors.password}</p>}
              </div>

              <div className={styles.formOptions}>
                <label className={styles.remember}>
                  <input type="checkbox" name="remember" />
                  Ingat saya
                </label>
                <button
                  type="button"
                  className={styles.textLink}
                  onClick={() => setNotice("Fitur pemulihan kata sandi belum tersedia.")}
                >
                  Lupa kata sandi?
                </button>
              </div>

              <button className={styles.submitButton} type="submit" disabled={loading}>
                {loading ? "Memproses..." : "Masuk"}
                {!loading && <LogIn size={16} />}
              </button>
              {notice && <p className={styles.notice} role="status">{notice}</p>}
            </form>

            <details className={styles.demo}>
              <summary>Akun demo cepat (kata sandi: kampus123)</summary>
              <div className={styles.demoButtons}>
                <button type="button" onClick={() => fillDemo("admin@kampus.ac.id")}>Admin / Petugas</button>
                <button type="button" onClick={() => fillDemo("mahasiswa@kampus.ac.id")}>Mahasiswa</button>
                <button type="button" onClick={() => fillDemo("dosen@kampus.ac.id")}>Dosen</button>
              </div>
            </details>

            <p className={styles.signup}>
              Belum punya akun anggota?{" "}
              <Link className={styles.textLink} href="/register">Daftar sekarang</Link>
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
