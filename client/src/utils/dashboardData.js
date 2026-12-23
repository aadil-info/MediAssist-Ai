export const DASHBOARD_SECTIONS = {
  OVERVIEW: 'overview',
  ASSISTANT: 'assistant',
  DOCTORS: 'doctors',
  APPOINTMENTS: 'appointments',
  RECORDS: 'records',
  PROFILE: 'profile',
}

export const SIDEBAR_NAV_ITEMS = [
  {
    id: DASHBOARD_SECTIONS.OVERVIEW,
    label: 'Overview',
    subtitle: 'Your health workspace at a glance',
    iconName: 'LayoutDashboard',
  },
  {
    id: DASHBOARD_SECTIONS.ASSISTANT,
    label: 'AI Health Assistant',
    subtitle: 'Guided pre-visit preparation and health Q&A',
    iconName: 'Bot',
  },
  {
    id: DASHBOARD_SECTIONS.DOCTORS,
    label: 'Find Doctors',
    subtitle: 'Browse clinicians and specialties',
    iconName: 'Stethoscope',
  },
  {
    id: DASHBOARD_SECTIONS.APPOINTMENTS,
    label: 'Appointments',
    subtitle: 'Manage scheduled consultations and follow-ups',
    iconName: 'CalendarCheck2',
  },
  {
    id: DASHBOARD_SECTIONS.RECORDS,
    label: 'Medical Records',
    subtitle: 'Review visit summaries and uploaded reports',
    iconName: 'FileText',
  },
  {
    id: DASHBOARD_SECTIONS.PROFILE,
    label: 'My Profile',
    subtitle: 'Account details loaded from your session',
    iconName: 'UserRound',
  },
]

export function getInitials(name = '') {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return 'P'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
}
