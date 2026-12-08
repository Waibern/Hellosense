import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  AlertCircle,
  CheckCircle2,
  CreditCard,
  Eye,
  EyeOff,
  Mail,
} from 'lucide-react';
import dashboardPreview from '@/assets/dashboard-ipad-preview.png';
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
import { PortraitAvatar } from '@/components/ui/PortraitAvatar';
import { Separator } from '@/components/ui/separator';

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
  const { loginStaff, staff } = useAttendance();
  const reducedMotion = Boolean(useReducedMotion());

  const [email, setEmail] = useState(staff[0]?.email ?? 'admin@school.edu');
  const [password, setPassword] = useState('hellosense123');
  const [remember, setRemember] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');

  const [forgotOpen, setForgotOpen] = useState(false);
  const [resetEmail, setResetEmail] = useState(staff[0]?.email ?? 'admin@school.edu');
  const [resetSent, setResetSent] = useState(false);

  const [schoolIdOpen, setSchoolIdOpen] = useState(false);
  const [termsOpen, setTermsOpen] = useState(false);
  const [headlineIndex, setHeadlineIndex] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setHeadlineIndex((prev) => (prev + 1) % HERO_HEADLINES.length);
    }, 4200);
    return () => window.clearInterval(timer);
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const res = loginStaff(email, password);
    if (!res.ok) {
      setError(res.error ?? 'Unable to sign in.');
    }
  };

  const handleSchoolIdLogin = (memberEmail: string) => {
    setSchoolIdOpen(false);
    setEmail(memberEmail);
    setPassword('hellosense123');
    setError('');
    loginStaff(memberEmail, 'hellosense123');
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
                className="mt-1.5 h-[42px] w-full rounded-[8px] text-[13.5px] font-medium"
              >
                Log in
              </Button>

              {/* OR Divider (shadcn Separator) */}
              <div className="my-0.5 flex items-center gap-3">
                <Separator className="flex-1 bg-[#E5E7EB]" />
                <span className="text-[11px] font-medium tracking-[0.06em] text-[#9CA3AF] uppercase">
                  OR
                </span>
                <Separator className="flex-1 bg-[#E5E7EB]" />
              </div>

              {/* Secondary SmartCard / School ID Button (shadcn Button outline) */}
              <Button
                type="button"
                variant="outline"
                onClick={() => setSchoolIdOpen(true)}
                className="h-[42px] w-full gap-2 rounded-[8px] border-[#D1D5DB] bg-white text-[13.5px] font-medium text-[#111827] shadow-2xs hover:border-[#9CA3AF] hover:bg-[#F9FAFB] hover:text-[#111827]"
              >
                <CreditCard data-icon="inline-start" className="text-[#4B5563]" />
                <span>Log in with School ID</span>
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

      {/* RIGHT HALF: Full-Height Inset Royal-Blue Showcase Panel + Angled Obsidian iPad */}
      <section className="hidden p-4 lg:col-span-6 lg:flex lg:h-full lg:p-5">
        <div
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

          {/* Angled Obsidian iPad Pro Displaying Actual HelloSense Dashboard Screenshot */}
          <motion.div
            initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 14, rotate: 35 }}
            animate={reducedMotion ? { opacity: 1 } : { opacity: 1, y: 0, rotate: 35 }}
            whileHover={reducedMotion ? undefined : { y: -4 }}
            transition={springTransition}
            className="pointer-events-auto absolute top-[11%] left-[76%] z-10 w-[max(134%,84vh)] origin-top-left"
          >
            {/* Metallic Outer Frame Rim + Deep Realistic Ambient Shadow */}
            <div className="rounded-[32px] bg-gradient-to-br from-[#4B5563] via-[#111827] to-[#070A12] p-[2px] shadow-[0_36px_76px_-10px_rgba(3,20,58,0.62),0_12px_28px_-6px_rgba(3,20,58,0.4)]">
              {/* Glossy Obsidian iPad Bezel */}
              <div className="relative rounded-[30px] bg-[#0B0E14] p-[13px]">
                {/* Subtle iPad Camera Dot on Left Bezel */}
                <span
                  aria-hidden="true"
                  className="absolute top-1/2 left-[5px] size-[4px] -translate-y-1/2 rounded-full bg-[#1F2937] ring-1 ring-white/10"
                />
                {/* Crisp Screen Surface with Real HelloSense Dashboard Photo */}
                <div className="relative aspect-[16/10] w-full overflow-hidden rounded-[18px] bg-[#F3F5F8] ring-1 ring-white/12">
                  <img
                    src={dashboardPreview}
                    alt="HelloSense live attendance dashboard preview"
                    draggable={false}
                    className="block size-full object-cover object-left-top select-none"
                  />
                  {/* Ultra-subtle glass sheen over screen */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-transparent via-white/[0.03] to-white/[0.09]"
                  />
                </div>
              </div>
            </div>
          </motion.div>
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
              onClick={() => {
                if (!resetSent) setResetSent(true);
                else setForgotOpen(false);
              }}
            >
              {resetSent ? 'Done' : 'Send Link'}
            </Button>
          </div>
        </FieldGroup>
      </DialogShell>

      {/* School ID Quick Sign-In Dialog */}
      <DialogShell
        open={schoolIdOpen}
        onOpenChange={setSchoolIdOpen}
        title="Log in with School ID"
        description="Select a verified staff pass to sign in immediately."
        maxWidthClass="max-w-sm"
      >
        <div className="flex flex-col gap-2.5">
          {staff.map((member) => (
            <Button
              key={member.id}
              type="button"
              variant="outline"
              onClick={() => handleSchoolIdLogin(member.email)}
              className="h-auto w-full justify-between gap-3 rounded-[12px] border-border bg-secondary/45 px-3.5 py-2.5 text-left hover:border-[#166BA8]/40 hover:bg-[#EFF6FF]/60 hover:text-foreground"
            >
              <div className="flex min-w-0 items-center gap-3">
                <PortraitAvatar
                  seed={member.portraitSeed}
                  name={member.name}
                  size="sm"
                  verified
                />
                <div className="min-w-0">
                  <p className="truncate text-[13px] font-semibold text-foreground">
                    {member.name}
                  </p>
                  <p className="truncate text-[11.5px] font-normal text-muted-foreground">
                    {member.role} · {member.email}
                  </p>
                </div>
              </div>
              <span className="shrink-0 text-[11.5px] font-semibold text-[#166BA8]">
                Use ID
              </span>
            </Button>
          ))}
        </div>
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
