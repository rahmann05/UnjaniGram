export interface CampusLocationPreset {
  id: string;
  placeName: string;
  campusArea: "Cimahi" | "Bandung";
  /** Urutan standar MongoDB GeoJSON: [longitude, latitude] */
  coordinates: [number, number];
}

export const CAMPUS_LOCATIONS: readonly CampusLocationPreset[] = [
  {
    id: "gedung-hindarto-fsi",
    placeName: "Gedung Hindarto FSI, Unjani Cimahi",
    campusArea: "Cimahi",
    coordinates: [107.5296, -6.8879],
  },
  {
    id: "rektorat-unjani",
    placeName: "Rektorat Unjani Cimahi",
    campusArea: "Cimahi",
    coordinates: [107.5289, -6.8868],
  },
  {
    id: "gsg-unjani",
    placeName: "Gedung Sasana Krida (GSG) Unjani",
    campusArea: "Cimahi",
    coordinates: [107.5311, -6.8884],
  },
  {
    id: "perpustakaan-unjani",
    placeName: "Perpustakaan Pusat Unjani Cimahi",
    campusArea: "Cimahi",
    coordinates: [107.5292, -6.8874],
  },
  {
    id: "fakultas-teknik-unjani",
    placeName: "Gedung Fakultas Teknik Unjani Cimahi",
    campusArea: "Cimahi",
    coordinates: [107.5304, -6.8872],
  },
  {
    id: "fakultas-kedokteran-unjani",
    placeName: "Gedung Fakultas Kedokteran Unjani",
    campusArea: "Cimahi",
    coordinates: [107.5283, -6.8881],
  },
  {
    id: "student-center-unjani",
    placeName: "Student Center & Kantin Unjani Cimahi",
    campusArea: "Cimahi",
    coordinates: [107.5301, -6.8886],
  },
  {
    id: "kampus-unjani-bandung",
    placeName: "Kampus Unjani Gatot Subroto, Bandung",
    campusArea: "Bandung",
    coordinates: [107.5774, -6.9147],
  },
] as const;

export function findCampusLocationById(
  id: string
): CampusLocationPreset | undefined {
  return CAMPUS_LOCATIONS.find((location) => location.id === id);
}
