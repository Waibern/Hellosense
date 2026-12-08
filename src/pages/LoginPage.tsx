import React, { useEffect, useRef, useState } from 'react';
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from 'motion/react';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  Mail,
} from 'lucide-react';
import dashboardPreview from '@/assets/dashboard-ipad-preview.png';
import dashboardLoopVideo from '@/assets/dashboard-ipad-loop.mp4';
import { useAttendance } from '@/context/AttendanceContext';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { DialogShell } from '@/components/ui/DialogShell';
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from '@/components/ui/input-group';
import { Label } from '@/components/ui/label';

const SLIDE_DURATION_SEC = 4.2;
const SLIDE_TRANSITION_LEAD_SEC = 0.42;

const HERO_HEADLINES: string[][] = [
  ['Empowering', 'smarter', 'school', 'attendance'],
  ['Instant', 'QR', 'check-in', 'for', 'every', 'class'],
  ['Real-time', 'roll', 'call', 'across', 'your', 'school'],
];

const HelloSenseLogoMark: React.FC<{ className?: string }> = ({ className = 'size-7' }) => (
  <span
    className={`flex shrink-0 items-center justify-center rounded-full bg-foreground text-background ${className}`}
  >
    <svg
      viewBox="0 0 24 24"
      className="size-4"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d="M12 4v3.5M12 16.5V20M4 12h3.5M16.5 12H20M6.34 6.34l2.48 2.48M15.18 15.18l2.48 2.48M17.66 6.34l-2.48 2.48M8.82 15.18l-2.48 2.48" />
    </svg>
  </span>
);

export const LoginPage: React.FC = () => {
  const { loginStaff, sendPasswordReset } = useAttendance();
  const reducedMotion = Boolean(useReducedMotion());

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const [forgotOpen, setForgotOpen] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetSent, setResetSent] = useState(false);
  const [resetError, setResetError] = useState('');

  const [termsOpen, setTermsOpen] = useState(false);
  const [headlineIndex, setHeadlineIndex] = useState(0);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  // Subtle pointer-reactive 3D tilt for the floating iPad showcase
  const rawTiltX = useMotionValue(0);
  const rawTiltY = useMotionValue(0);
  const tiltX = useSpring(rawTiltX, { stiffness: 170, damping: 24, mass: 0.8 });
  const tiltY = useSpring(rawTiltY, { stiffness: 170, damping: 24, mass: 0.8 });

  const handleShowcasePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (reducedMotion) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    rawTiltX.set(-ny * 8);
    rawTiltY.set(nx * 10);
  };

  const handleShowcasePointerLeave = () => {
    rawTiltX.set(0);
    rawTiltY.set(0);
  };

  // Keep headline index frame-locked to the looping tablet video's page transitions
  useEffect(() => {
    if (reducedMotion) {
      const timer = window.setInterval(() => {
        setHeadlineIndex((prev) => (prev + 1) % HERO_HEADLINES.length);
      }, SLIDE_DURATION_SEC * 1000);
      return () => window.clearInterval(timer);
    }

    const totalCycleSec = SLIDE_DURATION_SEC * HERO_HEADLINES.length;
    let rafId = 0;

    const syncHeadlineToVideo = () => {
      const video = videoRef.current;
      if (video && !video.paused && Number.isFinite(video.currentTime)) {
        const shifted = (video.currentTime + SLIDE_TRANSITION_LEAD_SEC) % totalCycleSec;
        const nextIndex = Math.floor(shifted / SLIDE_DURATION_SEC) % HERO_HEADLINES.length;
        setHeadlineIndex((prev) => (prev === nextIndex ? prev : nextIndex));
      }
      rafId = window.requestAnimationFrame(syncHeadlineToVideo);
    };

    rafId = window.requestAnimationFrame(syncHeadlineToVideo);
    return () => window.cancelAnimationFrame(rafId);
  }, [reducedMotion]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await loginStaff(email, password);
      if (!res.ok) {
        setError(res.error ?? 'Unable to sign in.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const springTransition = reducedMotion
    ? { duration: 0.2 }
    : { type: 'spring' as const, bounce: 0, duration: 0.44 };

  return (
    <motion.div
      initial={reducedMotion ? { opacity: 0 } : { opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={springTransition}
      className="grid min-h-dvh w-full grid-cols-1 bg-white lg:h-dvh lg:grid-cols-12 lg:overflow-hidden"
    >
      {/* LEFT HALF: Pure White Full-Height Auth Column Built with shadcn/ui Primitives */}
      <section className="flex min-h-dvh flex-col justify-between px-7 py-10 sm:px-14 sm:py-12 lg:col-span-6 lg:h-full lg:min-h-0 lg:px-16 xl:px-20">
        {/* Top Brand Lockup — horizontally aligned with the form column */}
        <div className="mx-auto w-full max-w-[360px]">
          <div className="inline-flex items-center gap-2.5">
            <HelloSenseLogoMark className="size-7" />
            <span className="text-[19px] font-semibold tracking-[-0.025em] text-[#111827]">
              HelloSense
            </span>
          </div>
        </div>

        {/* Centered Auth Form Stack */}
        <div className="mx-auto my-10 w-full max-w-[360px]">
          <div className="mb-6">
            <h1 className="text-[24px] leading-[1.24] font-semibold tracking-[-0.022em] text-[#111827]">
              Log in to your account
            </h1>
            <p className="mt-1.5 text-[13.5px] leading-[1.45] text-[#6B7280]">
              Please enter your details
            </p>
          </div>

          <form onSubmit={handleSubmit} noValidate>
            <FieldGroup className="gap-4">
              {error && (
                <Alert variant="destructive" className="rounded-[8px] px-3.5 py-2.5">
                  <AlertCircle />
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}

              {/* Email Field (shadcn Field + FieldLabel + InputGroup) */}
              <Field data-invalid={Boolean(error) || undefined}>
                <FieldLabel
                  htmlFor="login-email"
                  className="text-[12.5px] font-medium text-[#374151]"
                >
                  Email
                </FieldLabel>
                <InputGroup className="h-[42px] rounded-[8px] border-[#D1D5DB] bg-white px-3 shadow-2xs focus-within:border-[#166BA8] focus-within:ring-[#166BA8]/15">
                  <InputGroupAddon className="text-[#9CA3AF]">
                    <Mail aria-hidden="true" />
                  </InputGroupAddon>
                  <InputGroupInput
                    id="login-email"
                    type="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (error) setError('');
                    }}
                    placeholder="Enter your email"
                    autoComplete="email"
                    aria-invalid={Boolean(error) || undefined}
                    className="text-[13.5px] text-[#111827] placeholder:text-[#9CA3AF]"
                  />
                </InputGroup>
              </Field>

              {/* Password Field (shadcn Field + FieldLabel + InputGroup + Button) */}
              <Field data-invalid={Boolean(error) || undefined}>
                <FieldLabel
                  htmlFor="login-password"
                  className="text-[12.5px] font-medium text-[#374151]"
                >
                  Password
                </FieldLabel>
                <InputGroup className="h-[42px] rounded-[8px] border-[#D1D5DB] bg-white pr-1.5 pl-3 shadow-2xs focus-within:border-[#166BA8] focus-within:ring-[#166BA8]/15">
                  <InputGroupInput
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (error) setError('');
                    }}
                    placeholder="••••••••"
                    autoComplete="current-password"
                    aria-invalid={Boolean(error) || undefined}
                    className="text-[13.5px] text-[#111827] placeholder:text-[#9CA3AF]"
                  />
                  <InputGroupAddon>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="size-7 rounded-[6px] text-[#9CA3AF] hover:bg-transparent hover:text-[#374151]"
                    >
                      {showPassword ? <EyeOff /> : <Eye />}
                    </Button>
                  </InputGroupAddon>
                </InputGroup>
              </Field>

              {/* Remember + Forgot Row (shadcn Checkbox + Label + Button link) */}
              <div className="flex items-center justify-between pt-0.5">
                <div
                  onClick={() => setRemember((v) => !v)}
                  className="inline-flex cursor-pointer items-center gap-2 select-none"
                >
                  <Checkbox
                    checked={remember}
                    onCheckedChange={(checked) => setRemember(Boolean(checked))}
                    aria-label="Remember for 30 days"
                    className="rounded-[4px] border-[#D1D5DB]"
                  />
                  <Label className="cursor-pointer text-[12.5px] font-normal text-[#374151]">
                    Remember for 30 days
                  </Label>
                </div>

                <Button
                  type="button"
                  variant="link"
                  onClick={() => {
                    setResetEmail(email);
                    setResetSent(false);
                    setForgotOpen(true);
                  }}
                  className="text-[12.5px] font-semibold text-[#166BA8] hover:text-[#115587]"
                >
                  Forgot password
                </Button>
              </div>

              {/* Primary Submit Button (shadcn Button) */}
              <Button
                type="submit"
                variant="solid"
                disabled={submitting}
                className="mt-1.5 h-[42px] w-full rounded-[8px] text-[13.5px] font-medium"
              >
                {submitting ? 'Signing in...' : 'Log in'}
              </Button>
            </FieldGroup>
          </form>
        </div>

        {/* Bottom Legal Notice */}
        <div className="mx-auto w-full max-w-[360px]">
          <p className="text-[12px] text-[#9CA3AF]">
            By signing in, you agree to our{' '}
            <Button
              type="button"
              variant="link"
              onClick={() => setTermsOpen(true)}
              className="text-[12px] font-normal text-[#9CA3AF] underline decoration-[#CBD5E1] underline-offset-2 hover:text-[#4B5563]"
            >
              Terms of Use
            </Button>
          </p>
        </div>
      </section>

      {/* RIGHT HALF: Full-Height Inset Royal-Blue Showcase Panel + 3D Tilted Obsidian iPad */}
      <section className="hidden p-4 lg:col-span-6 lg:flex lg:h-full lg:p-5">
        <div
          onPointerMove={handleShowcasePointerMove}
          onPointerLeave={handleShowcasePointerLeave}
          className="relative flex flex-1 flex-col overflow-hidden rounded-[16px] p-10 text-white select-none xl:p-12"
          style={{
            background:
              'linear-gradient(155deg, #0949B8 0%, #1562D8 48%, #2C7DF0 100%)',
          }}
        >
          {/* Subtle Organic Concentric Wave Arcs Matching Reference Backdrop */}
          <svg
            aria-hidden="true"
            viewBox="0 0 600 720"
            fill="none"
            className="pointer-events-none absolute inset-0 size-full"
            preserveAspectRatio="xMidYMid slice"
          >
            <circle
              cx="50"
              cy="240"
              r="310"
              fill="url(#hsWaveA)"
              fillOpacity="0.22"
            />
            <circle
              cx="510"
              cy="95"
              r="270"
              fill="url(#hsWaveB)"
              fillOpacity="0.2"
            />
            <path
              d="M-80 430 C 110 300, 270 305, 430 165 C 515 90, 565 20, 620 -30"
              stroke="#60A5FA"
              strokeOpacity="0.16"
              strokeWidth="92"
              strokeLinecap="round"
            />
            <path
              d="M-60 660 C 140 530, 320 550, 560 400"
              stroke="#073B9A"
              strokeOpacity="0.22"
              strokeWidth="84"
              strokeLinecap="round"
            />
            <defs>
              <radialGradient
                id="hsWaveA"
                cx="0"
                cy="0"
                r="1"
                gradientUnits="userSpaceOnUse"
                gradientTransform="translate(50 240) rotate(90) scale(310)"
              >
                <stop stopColor="#3B82F6" />
                <stop offset="1" stopColor="#3B82F6" stopOpacity="0" />
              </radialGradient>
              <radialGradient
                id="hsWaveB"
                cx="0"
                cy="0"
                r="1"
                gradientUnits="userSpaceOnUse"
                gradientTransform="translate(510 95) rotate(90) scale(270)"
              >
                <stop stopColor="#93C5FD" />
                <stop offset="1" stopColor="#93C5FD" stopOpacity="0" />
              </radialGradient>
            </defs>
          </svg>

          {/* Top-Left Title + Two-Line Headline */}
          <div className="relative z-10 max-w-[320px]">
            <p className="text-[16px] font-normal tracking-[-0.015em] text-white/95">
              HelloSense Dashboard
            </p>

            <h2 className="mt-5 min-h-[82px] text-[30px] leading-[1.18] font-medium tracking-[-0.025em] text-white xl:text-[34px]">
              <AnimatePresence mode="wait">
                <motion.span
                  key={headlineIndex}
                  className="flex flex-wrap gap-x-[0.28em]"
                >
                  {HERO_HEADLINES[headlineIndex].map((word, idx) => (
                    <motion.span
                      key={`${headlineIndex}-${word}-${idx}`}
                      className="inline-block will-change-transform"
                      initial={
                        reducedMotion
                          ? { opacity: 0 }
                          : { opacity: 0, y: 14, filter: 'blur(8px)' }
                      }
                      animate={
                        reducedMotion
                          ? { opacity: 1 }
                          : { opacity: 1, y: 0, filter: 'blur(0px)' }
                      }
                      exit={
                        reducedMotion
                          ? { opacity: 0 }
                          : { opacity: 0, y: -14, filter: 'blur(8px)' }
                      }
                      transition={{
                        duration: reducedMotion ? 0.18 : 0.42,
                        delay: reducedMotion ? 0 : idx * 0.1,
                        ease: [0.22, 1, 0.36, 1],
                      }}
                    >
                      {word}
                    </motion.span>
                  ))}
                </motion.span>
              </AnimatePresence>
            </h2>
          </div>

          {/* Real 3D Tilted Obsidian iPad Pro Displaying Actual HelloSense Dashboard Screenshot */}
          <div
            className="pointer-events-none absolute inset-0 z-10"
            style={{
              perspective: '1350px',
              perspectiveOrigin: '38% 44%',
            }}
          >
            <motion.div
              initial={
                reducedMotion
                  ? { opacity: 0 }
                  : {
                      opacity: 0,
                      y: 28,
                      rotateX: 26,
                      rotateY: -30,
                      rotateZ: 26,
                    }
              }
              animate={
                reducedMotion
                  ? { opacity: 1 }
                  : {
                      opacity: 1,
                      y: 0,
                      rotateX: 18,
                      rotateY: -22,
                      rotateZ: 21,
                    }
              }
              transition={springTransition}
              className="pointer-events-auto absolute top-[17%] left-[56%] w-[max(122%,76vh)] origin-top-left"
              style={{ transformStyle: 'preserve-3d' }}
            >
              {/* Interactive pointer tilt wrapper */}
              <motion.div
                style={{
                  rotateX: reducedMotion ? 0 : tiltX,
                  rotateY: reducedMotion ? 0 : tiltY,
                  transformStyle: 'preserve-3d',
                }}
                className="relative"
              >
                {/* Grounded 3D Cast Shadow floating behind the tablet */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 rounded-[34px] bg-[#02123A]/60 blur-[34px]"
                  style={{
                    transform: 'translate3d(-24px, 40px, -44px) scale(0.96)',
                  }}
                />

                {/* 3D Extruded Brushed Aluminum Chassis Thickness Layers */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 rounded-[32px] bg-gradient-to-br from-[#64748B] via-[#1E293B] to-[#090D16] ring-1 ring-white/15"
                  style={{ transform: 'translate3d(-7px, 7px, -11px)' }}
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 rounded-[32px] bg-gradient-to-br from-[#94A3B8] via-[#334155] to-[#0F172A] ring-1 ring-white/20"
                  style={{ transform: 'translate3d(-4px, 4px, -6px)' }}
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 rounded-[32px] bg-gradient-to-br from-[#CBD5E1]/70 via-[#475569] to-[#111827]"
                  style={{ transform: 'translate3d(-2px, 2px, -3px)' }}
                />

                {/* Metallic Outer Frame Rim + Chamfered Highlight */}
                <div
                  className="relative rounded-[32px] bg-gradient-to-br from-[#94A3B8] via-[#1E293B] to-[#070A12] p-[2px] shadow-[0_28px_64px_-12px_rgba(3,20,58,0.55)]"
                  style={{ transform: 'translateZ(0px)' }}
                >
                  {/* Glossy Obsidian iPad Bezel */}
                  <div className="relative rounded-[30px] bg-[#0B0E14] p-[13px] ring-1 ring-inset ring-white/12">
                    {/* Subtle iPad Camera Dot on Left Bezel */}
                    <span
                      aria-hidden="true"
                      className="absolute top-1/2 left-[5px] size-[4px] -translate-y-1/2 rounded-full bg-[#1F2937] ring-1 ring-white/15"
                    />
                    {/* Crisp Screen Surface with Looping HelloSense Multi-Page Dashboard Video */}
                    <div className="relative aspect-[16/10] w-full overflow-hidden rounded-[18px] bg-[#F3F5F8] ring-1 ring-white/14">
                      {reducedMotion ? (
                        <img
                          src={dashboardPreview}
                          alt="HelloSense live attendance dashboard preview"
                          draggable={false}
                          className="block size-full object-cover object-left-top select-none"
                        />
                      ) : (
                        <video
                          ref={videoRef}
                          src={dashboardLoopVideo}
                          poster={dashboardPreview}
                          autoPlay
                          loop
                          muted
                          playsInline
                          preload="auto"
                          aria-label="HelloSense dashboard switching between Dashboard, Students, and Attendance pages"
                          className="block size-full object-cover object-left-top select-none"
                        />
                      )}
                      {/* Realistic Diagonal Glass Reflection Sheen */}
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0"
                        style={{
                          background:
                            'linear-gradient(122deg, rgba(255,255,255,0.2) 0%, rgba(255,255,255,0.06) 28%, rgba(255,255,255,0) 54%, rgba(15,23,42,0.08) 100%)',
                        }}
                      />
                    </div>
                  </div>
                </div>
              </motion.div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Forgot Password Dialog (shadcn DialogShell + Field + Input + Alert + Button) */}
      <DialogShell
        open={forgotOpen}
        onOpenChange={setForgotOpen}
        title="Reset password"
        description="Enter your school staff email to receive a password recovery link."
        maxWidthClass="max-w-sm"
      >
        <FieldGroup className="gap-3.5">
          <Field>
            <FieldLabel htmlFor="reset-email">Staff email</FieldLabel>
            <Input
              id="reset-email"
              type="email"
              value={resetEmail}
              onChange={(e) => setResetEmail(e.target.value)}
              placeholder="admin@school.edu"
              className="h-10 rounded-[8px]"
            />
          </Field>
          {resetError && (
            <Alert variant="destructive" className="rounded-[8px] py-2.5">
              <AlertCircle />
              <AlertDescription>{resetError}</AlertDescription>
            </Alert>
          )}
          {resetSent && (
            <Alert variant="success" className="rounded-[8px] py-2.5">
              <CheckCircle2 />
              <AlertDescription>Reset link sent to {resetEmail}</AlertDescription>
            </Alert>
          )}
          <div className="flex justify-end gap-2 pt-1">
            <Button
              type="button"
              variant="outline"
              className="rounded-[8px]"
              onClick={() => setForgotOpen(false)}
            >
              Close
            </Button>
            <Button
              type="button"
              variant="solid"
              className="rounded-[8px]"
              onClick={async () => {
                if (resetSent) {
                  setForgotOpen(false);
                  return;
                }
                setResetError('');
                const res = await sendPasswordReset(resetEmail);
                if (res.ok) {
                  setResetSent(true);
                } else {
                  setResetError(res.error ?? 'Failed to send reset link.');
                }
              }}
            >
              {resetSent ? 'Done' : 'Send Link'}
            </Button>
          </div>
        </FieldGroup>
      </DialogShell>

      {/* Terms of Use Dialog */}
      <DialogShell
        open={termsOpen}
        onOpenChange={setTermsOpen}
        title="Terms of Use"
        description="HelloSense School Attendance Staff Portal"
        maxWidthClass="max-w-md"
      >
        <div className="flex flex-col gap-3 text-[13px] leading-relaxed text-muted-foreground">
          <p>
            Access to HelloSense Staff Portal is restricted to authorized school
            coordinators, homeroom teachers, and administrators.
          </p>
          <p>
            All student check-in logs, leave approvals, and guardian outreach notes
            are recorded for school attendance operations only.
          </p>
          <div className="flex justify-end pt-2">
            <Button
              type="button"
              variant="solid"
              className="rounded-[8px]"
              onClick={() => setTermsOpen(false)}
            >
              Understood
            </Button>
          </div>
        </div>
      </DialogShell>
    </motion.div>
  );
};
