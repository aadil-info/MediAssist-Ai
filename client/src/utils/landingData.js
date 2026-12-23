import { ROUTES } from '@/utils/constants'

export const NAV_LINKS = [
  { label: 'Assistant', to: ROUTES.HOME, hash: '#assistant' },
  { label: 'Features', to: ROUTES.HOME, hash: '#features' },
  { label: 'How It Works', to: ROUTES.HOME, hash: '#how-it-works' },
  { label: 'Why Us', to: ROUTES.HOME, hash: '#why-us' },
]

export const HERO_METRICS = [
  { label: 'Pre-Visit Notes', value: '18 ready', tone: 'teal' },
  { label: 'Care Tasks', value: '5 pending', tone: 'blue' },
]

export const HERO_PREVIEW_ITEMS = [
  {
    id: 'intake',
    label: 'Patient Intake Brief',
    detail: 'Symptoms, history, and visit goals organized before consultation',
    status: 'Ready',
    tone: 'teal',
  },
  {
    id: 'triage',
    label: 'Smart Priority Queue',
    detail: 'Appointments grouped clearly by urgency and follow-up window',
    status: 'Updated',
    tone: 'blue',
  },
  {
    id: 'handoff',
    label: 'Care Team Summary',
    detail: 'Concise shift handoffs prepared for nurses and physicians',
    status: 'Synced',
    tone: 'neutral',
  },
]

export const ASSISTANT_CAPABILITIES = [
  {
    id: 'prep',
    title: 'Pre-Visit Context Preparation',
    description:
      'Turns raw intake notes into structured, scannable clinician summaries before the patient enters the room.',
  },
  {
    id: 'clarity',
    title: 'Plain-Language Care Summaries',
    description:
      'Designed to present follow-up instructions, medication checklists, and next steps clearly for care teams and patients.',
  },
  {
    id: 'human',
    title: 'Human-in-the-Loop Safeguards',
    description:
      'Built strictly as an assistive workspace—clinical judgment and final review always remain with licensed professionals.',
  },
]

export const KEY_FEATURES = [
  {
    id: 'ai-notes',
    iconName: 'Sparkles',
    accent: 'blue',
    title: 'AI-Assisted Documentation',
    description:
      'Clean, structured note workspaces crafted to cut repetitive charting time once intelligent services are connected.',
  },
  {
    id: 'scheduling',
    iconName: 'CalendarCheck2',
    accent: 'teal',
    title: 'Unified Appointment Flow',
    description:
      'Track daily visits, check-in progress, and post-visit follow-ups from one calm, responsive schedule view.',
  },
  {
    id: 'intake',
    iconName: 'ClipboardList',
    accent: 'blue',
    title: 'Guided Patient Intake',
    description:
      'Standardize how symptoms, allergies, and visit reasons are gathered so every consultation starts informed.',
  },
  {
    id: 'team',
    iconName: 'Users',
    accent: 'teal',
    title: 'Care Team Collaboration',
    description:
      'Coordinate seamlessly across doctors, nurses, and front-desk staff with clear ownership and shift handoffs.',
  },
  {
    id: 'analytics',
    iconName: 'Activity',
    accent: 'blue',
    title: 'Operational Clarity',
    description:
      'Spot bottlenecks, pending reviews, and daily clinic throughput through crisp, low-clutter visual summaries.',
  },
  {
    id: 'privacy',
    iconName: 'ShieldCheck',
    accent: 'teal',
    title: 'Security-First Foundation',
    description:
      'Architected from day one for role-based boundaries, clean audit trails, and healthcare data governance.',
  },
]

export const HOW_IT_WORKS_STEPS = [
  {
    step: '01',
    iconName: 'FileInput',
    title: 'Capture Patient Context',
    description:
      'Gather structured intake details, appointment reasons, and relevant updates through intuitive digital forms.',
  },
  {
    step: '02',
    iconName: 'BrainCircuit',
    title: 'Organize with MediAssist AI',
    description:
      'Highlight key details, prepare concise visit briefs, and route follow-up items cleanly to the right care role.',
  },
  {
    step: '03',
    iconName: 'HeartPulse',
    title: 'Review & Deliver Care',
    description:
      'Clinicians validate recommendations, complete consultations faster, and coordinate next steps with total clarity.',
  },
]

export const WHY_CHOOSE_POINTS = [
  {
    id: 'speed',
    iconName: 'Zap',
    title: 'Built for Clinical Speed',
    description:
      'Fast, distraction-free layouts designed to keep clicks minimal during high-volume clinic shifts.',
  },
  {
    id: 'trust',
    iconName: 'Lock',
    title: 'Privacy by Architecture',
    description:
      'Clear separation of routes, state, and future API services keeps security boundaries straightforward.',
  },
  {
    id: 'clarity',
    iconName: 'Stethoscope',
    title: 'Healthcare-Native UX',
    description:
      'Calm white surfaces with purposeful blue and teal cues reduce cognitive fatigue for busy care teams.',
  },
  {
    id: 'scalable',
    iconName: 'Layers',
    title: 'Modular & Scalable',
    description:
      'Reusable React UI primitives and structured architecture ready for authentication, dashboards, and MERN APIs.',
  },
]

export const FOOTER_COLUMNS = [
  {
    heading: 'Platform',
    links: [
      { label: 'AI Assistant', to: ROUTES.HOME, hash: '#assistant' },
      { label: 'Key Features', to: ROUTES.HOME, hash: '#features' },
      { label: 'How It Works', to: ROUTES.HOME, hash: '#how-it-works' },
      { label: 'Why MediAssist', to: ROUTES.HOME, hash: '#why-us' },
    ],
  },
  {
    heading: 'Account',
    links: [
      { label: 'Sign In', to: ROUTES.LOGIN },
      { label: 'Create Account', to: ROUTES.REGISTER },
    ],
  },
]
