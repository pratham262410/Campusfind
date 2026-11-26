export type ReportType = 'lost' | 'found';

export type ItemCategory =
  | 'Electronics'
  | 'Bags'
  | 'Clothing'
  | 'Keys'
  | 'ID/Cards'
  | 'Books'
  | 'Bottles'
  | 'Accessories'
  | 'Other';

export const ITEM_CATEGORIES: ItemCategory[] = [
  'Electronics',
  'Bags',
  'Clothing',
  'Keys',
  'ID/Cards',
  'Books',
  'Bottles',
  'Accessories',
  'Other',
];

export type ReportStatus =
  | 'Pending Review'
  | 'Active'
  | 'Matched'
  | 'Claimed'
  | 'Returned'
  | 'Rejected';

export const REPORT_STATUSES: ReportStatus[] = [
  'Pending Review',
  'Active',
  'Matched',
  'Claimed',
  'Returned',
  'Rejected',
];

export type UserRole = 'student' | 'admin';

export type MatchStatus = 'pending' | 'confirmed' | 'claimed' | 'dismissed';

export interface ItemReport {
  id: string;
  type: ReportType;
  title: string;
  category: ItemCategory;
  colors: string[];
  brand: string;
  material: string;
  size: string;
  distinguishingFeatures: string[];
  description: string;
  location: string;
  dateTime: string; // ISO date-time string YYYY-MM-DDTHH:mm
  contactInfo: string;
  reporterName: string;
  notes: string;
  keptAt?: string; // Found items only: where item is currently stored
  imageUrl: string;
  status: ReportStatus;
  flagged?: boolean;
  flagReason?: string;
  createdAt: string;
}

export interface ItemMatch {
  id: string;
  lostReportId: string;
  foundReportId: string;
  score: number; // 0-100
  reasoning: string;
  matchingAttributes: string[];
  status: MatchStatus;
  createdAt: string;
}

export interface AppNotification {
  id: string;
  reportId: string;
  matchId?: string;
  recipientRole: 'student' | 'admin' | 'all';
  title: string;
  message: string;
  read: boolean;
  createdAt: string;
  kind: 'match' | 'status' | 'claim' | 'flag';
}

export interface ToastItem {
  id: string;
  title: string;
  description: string;
  variant: 'email' | 'success' | 'info' | 'error';
}

export type ActivePage = 'home' | 'report' | 'search' | 'detail' | 'admin';

export interface AnalyzedImageAttributes {
  suggestedTitle: string;
  category: ItemCategory;
  colors: string[];
  brand: string;
  material: string;
  size: string;
  distinguishingFeatures: string[];
  description: string;
}

export interface ParsedSearchFilters {
  keywords: string;
  type: '' | ReportType;
  category: '' | ItemCategory;
  color: string;
  location: string;
  dateFrom: string;
  dateTo: string;
  status: '' | ReportStatus;
  interpretationSummary: string;
}

export const CAMPUS_LOCATIONS = [
  'Main Library',
  'Science Library',
  'Student Union',
  'Engineering Hall',
  'Hall 204 Lecture Auditorium',
  'North Quad Bench',
  'Campus Commons Cafe',
  'Dormitory 3B',
  'Athletics & Recreation Center',
  'Campus Security Office',
];

export const STUDENT_PROFILE = {
  name: 'Aarav Sharma',
  email: 'aarav.sharma@university.edu',
  label: 'Student: Aarav Sharma',
};

export const ADMIN_PROFILE = {
  name: 'Lost & Found Office',
  email: 'lostandfound@university.edu',
  label: 'Admin: Lost & Found Office',
};
