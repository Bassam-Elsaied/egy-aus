import type { ApplicationStatus, EmploymentType, SiteCopy } from './types';

export const employmentLabels: Record<EmploymentType, string> = {
  FULL_TIME: 'دوام كامل',
  PART_TIME: 'دوام جزئي',
  CONTRACT: 'عقد',
  INTERNSHIP: 'تدريب',
};

export const applicationLabels: Record<ApplicationStatus, string> = {
  NEW: 'جديد',
  REVIEWED: 'تم الاطلاع',
  SHORTLISTED: 'مقابلة',
  REJECTED: 'مرفوض',
  HIRED: 'تم التعيين',
};

export const suggestedDepartments = [
  'الإنتاج النباتي',
  'وقاية النبات',
  'الأراضي والري',
  'الإنتاج الحيواني',
  'الدواجن',
  'الطب البيطري',
  'التصنيع والجودة',
  'المبيعات والتسويق',
  'الإدارة',
  'العمالة الزراعية',
];

export function employmentLabel(type: EmploymentType, copy?: SiteCopy) {
  const fromCopy = {
    FULL_TIME: copy?.careersTypeFullTime,
    PART_TIME: copy?.careersTypePartTime,
    CONTRACT: copy?.careersTypeContract,
    INTERNSHIP: copy?.careersTypeInternship,
  }[type];
  return fromCopy || employmentLabels[type];
}
