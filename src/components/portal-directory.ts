import { GraduationCap, Users, BookOpen, Landmark, Compass, Layers, Library, CalendarDays, Wallet, Receipt, Settings, ClipboardList, BriefcaseBusiness } from 'lucide-react';

export const workspaces = [
  { path: 'student', name: 'Student', group: 'Academics', action: 'Attendance', link: 'attendance', icon: GraduationCap, tone: '#224f66' },
  { path: 'parent', name: 'Family', group: 'Academics', action: 'Notice board', link: 'notices', icon: Users, tone: '#654454' },
  { path: 'teacher', name: 'Faculty', group: 'Academics', action: 'My classes', link: 'classes', icon: BookOpen, tone: '#34574b' },
  { path: 'exam-dept', name: 'Examinations', group: 'Academics', action: 'Exam schedule', link: 'exams', icon: CalendarDays, tone: '#554876' },
  { path: 'librarian', name: 'Library', group: 'Academics', action: 'Book management', link: 'books', icon: Library, tone: '#704c39' },
  { path: 'principal', name: 'Principal', group: 'Leadership', action: 'Academic audit', link: 'academics', icon: Compass, tone: '#304d72' },
  { path: 'vp', name: 'Vice principal', group: 'Leadership', action: 'Attendance monitor', link: 'attendance', icon: Layers, tone: '#484575' },
  { path: 'chairperson', name: 'Chairperson', group: 'Leadership', action: 'Academic reports', link: 'academics', icon: Landmark, tone: '#574936' },
  { path: 'admin', name: 'Administration', group: 'Operations', action: 'User management', link: 'users', icon: Settings, tone: '#36485a' },
  { path: 'hr', name: 'Human resources', group: 'Operations', action: 'Employee records', link: 'users', icon: BriefcaseBusiness, tone: '#71464a' },
  { path: 'reception', name: 'Reception', group: 'Operations', action: 'Student directory', link: 'students', icon: ClipboardList, tone: '#355955' },
  { path: 'accounts-head', name: 'Accounts head', group: 'Operations', action: 'Fee structure', link: 'structures', icon: Wallet, tone: '#385743' },
  { path: 'accounts-officer', name: 'Accounts officer', group: 'Operations', action: 'Payment desk', link: 'payments', icon: Receipt, tone: '#685039' },
];

