/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { ReportReason, ReportSource, UserReport } from '../types/game';

export const REPORTS_STORAGE_KEY = 'novablox_user_reports';
export const REPORTS_UPDATED_EVENT = 'novablox-reports-updated';

export const REPORT_REASONS: ReportReason[] = [
  'Inappropriate Language',
  'Harassment / Bullying',
  'Cheating / Exploiting',
  'Spam / Scam',
  'Inappropriate Username / Avatar',
  'Other',
];

export interface CreateReportInput {
  reportedUser: string;
  reporter: string;
  reason: ReportReason;
  details?: string;
  source: ReportSource;
  messageId?: string;
  messageSnippet?: string;
}

export function loadUserReports(): UserReport[] {
  if (typeof window === 'undefined' || !window.localStorage) {
    return [];
  }
  try {
    const raw = window.localStorage.getItem(REPORTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is UserReport =>
        Boolean(
          item &&
            typeof item.id === 'string' &&
            typeof item.reportedUser === 'string' &&
            typeof item.reason === 'string' &&
            typeof item.createdAt === 'string'
        )
    );
  } catch {
    return [];
  }
}

export function saveUserReport(input: CreateReportInput): UserReport {
  const existing = loadUserReports();
  const report: UserReport = {
    id: `rep_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    reportedUser: input.reportedUser.trim(),
    reporter: input.reporter.trim() || 'Player',
    reason: input.reason,
    details: (input.details || '').trim(),
    source: input.source,
    messageId: input.messageId,
    messageSnippet: input.messageSnippet,
    createdAt: new Date().toISOString(),
    status: 'pending',
  };

  const next = [report, ...existing];
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.setItem(REPORTS_STORAGE_KEY, JSON.stringify(next));
      window.dispatchEvent(new CustomEvent(REPORTS_UPDATED_EVENT));
    } catch {
      // Ignore storage quota errors gracefully
    }
  }
  return report;
}

export function clearUserReports(): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.removeItem(REPORTS_STORAGE_KEY);
    window.dispatchEvent(new CustomEvent(REPORTS_UPDATED_EVENT));
  } catch {
    // Ignore storage errors
  }
}
