# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

React 19 + TypeScript + Vite + Tailwind CSS v4 + shadcn/ui + Motion + Recharts + Lucide icons

## Users

HR operations managers, workplace facility leads, and shift supervisors monitoring daily workforce attendance, RFID access events, hours worked, and punctuality risk across office and operational zones.

## Product Purpose

HireSense RFID is a UI-only web application for tracking, inspecting, and simulating RFID badge-based employee attendance. Success means an operator can immediately read daily check-in/out averages, on-time rate trends, and AI attendance risk, inspect individual badge histories, manage employee RFID credentials, monitor hardware readers, verify RFID-derived payroll hours, and simulate live RFID badge taps in real time without backend dependencies.

## Positioning

Combines calm, editorial-grade SaaS clarity (inspired by the HireSense reference interface) with hardware-aware RFID attendance operations—connecting physical card UIDs, reader zones, live tap simulation, payroll timesheets, and predictive insights in one cohesive workspace.

## Operating Context

Desktop and tablet administrative dashboards (primarily 1024px–1440px+ viewports in bright office ambient light) paired with an interactive wall-kiosk RFID tap simulator modal/view. All state is simulated client-side with persistent local storage and seeded realistic data.

## Capabilities and Constraints

- UI-only frontend application with stateful in-memory + `localStorage` persistence (no live backend server or physical serial driver required).
- Six primary top-level pages sharing one consistent design system: `Dashboard`, `Employee`, `RFID Readers`, `Attendance` (default landing view), `Payroll`, and `AI Insights`.
- Built-in interactive RFID Tap Simulator & Kiosk screen allowing users to tap existing employee badges, scan unknown hex UIDs, switch readers/zones, and enroll new badges during employee onboarding.
- Exportable client-side CSV timesheets and resettable demo state.

## Brand Commitments

- Brand name: `HIRESENSE` with geometric dark starburst emblem inside a white rounded pill badge.
- Visual aesthetic strictly anchored to the user-provided HireSense reference screenshot: cool light alabaster-slate app canvas (`#F4F5F7`), pure white `20px`-rounded bento cards, pill navigation header with white active pill, crisp tabular numerals, cobalt-sky hero gradient AI Insight card, yellow/emerald/sky semantic pill chips, and airy hairline data tables.

## Evidence on Hand

- Visual reference screenshot provided by user (`Attendance` screen showing `Average Check-In/Out Time`, `On-Time Rate`, `Attendance Insight` gradient card, and `Check-in/out History` table).
- Synthetic sample employee roster, RFID badge UIDs, reader inventory, and 7-month historical series clearly labeled as simulated demo data inside simulator controls.

## Product Principles

- Operate-first clarity: metrics, time averages, and badge status must be scannable within two seconds.
- Consistent visual grammar across all six pages driven directly by `DESIGN.md` tokens.
- Hardware realism without clutter: RFID UIDs, reader names, and tap simulation enhance workflows without overwhelming the clean SaaS layout.
- Immediate feedback: every simulated RFID tap updates live KPIs, attendance rows, reader logs, and payroll hours simultaneously.
