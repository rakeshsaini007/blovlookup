export interface SheetRow {
  id: string;
  vidhanSabha: string;
  booth: string;
  karmikKramSankhya: string;
  ehrmsCode: string;
  mobileNumber: string;
  employeeName: string;
  designation: string;
  workplaceName: string;
}

export interface SheetDataset {
  dataRows: SheetRow[];
  listRows: SheetRow[];
  fetchedAt: string;
}

export type SortField =
  | 'vidhanSabha'
  | 'booth'
  | 'karmikKramSankhya'
  | 'ehrmsCode'
  | 'mobileNumber'
  | 'employeeName'
  | 'designation'
  | 'workplaceName';

export type SortDirection = 'asc' | 'desc';

export type ViewMode = 'both' | 'data' | 'list';
