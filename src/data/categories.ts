import { Ionicons } from '@expo/vector-icons';

export interface FacultyCategory {
  id: string;
  name: string;
  shortName: string;
  faculty: string;
  icon: keyof typeof Ionicons.glyphMap;
  keywords: string[];
}

export const FACULTY_CATEGORIES: FacultyCategory[] = [
  {
    id: 'fasilkom',
    name: 'Ilmu Komputer',
    shortName: 'FASILKOM',
    faculty: 'Ilmu Komputer',
    icon: 'laptop-outline',
    keywords: ['komputer', 'fasilkom'],
  },
  {
    id: 'ft',
    name: 'Teknik',
    shortName: 'FT',
    faculty: 'Teknik',
    icon: 'build-outline',
    keywords: ['teknik'],
  },
  {
    id: 'fk',
    name: 'Kedokteran',
    shortName: 'FK',
    faculty: 'Kedokteran',
    icon: 'medkit-outline',
    keywords: ['kedokteran'],
  },
  {
    id: 'feb',
    name: 'Ekonomi & Bisnis',
    shortName: 'FEB',
    faculty: 'FEB',
    icon: 'bar-chart-outline',
    keywords: ['feb', 'ekonomi', 'bisnis'],
  },
  {
    id: 'fmipa',
    name: 'MIPA & Sains',
    shortName: 'FMIPA',
    faculty: 'FMIPA',
    icon: 'flask-outline',
    keywords: ['mipa', 'sains'],
  },
  {
    id: 'fh',
    name: 'Hukum',
    shortName: 'FH',
    faculty: 'Hukum',
    icon: 'scale-outline',
    keywords: ['hukum'],
  },
  {
    id: 'fsrd',
    name: 'Seni & Desain',
    shortName: 'FSRD',
    faculty: 'Seni & Desain',
    icon: 'color-palette-outline',
    keywords: ['seni', 'desain'],
  },
  {
    id: 'fisip',
    name: 'Sosial & Politik',
    shortName: 'FISIP',
    faculty: 'FISIP',
    icon: 'people-outline',
    keywords: ['fisip', 'sosial', 'politik'],
  },
  {
    id: 'umum',
    name: 'Kebutuhan Umum',
    shortName: 'UMUM',
    faculty: 'Umum',
    icon: 'basket-outline',
    keywords: ['umum'],
  },
];

export function matchesFaculty(faculty: string, categoryId: string): boolean {
  const category = FACULTY_CATEGORIES.find((item) => item.id === categoryId);
  if (!category) return false;

  const normalizedFaculty = faculty.trim().toLowerCase();
  return category.keywords.some((keyword) =>
    normalizedFaculty.includes(keyword),
  );
}
