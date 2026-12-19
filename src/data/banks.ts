export interface BankOption {
  id: string;
  name: string;
  shortName: string;
  popular: boolean;
}

export const POPULAR_BANKS: BankOption[] = [
  { id: 'hdfc', name: 'HDFC Bank', shortName: 'HDFC', popular: true },
  { id: 'icici', name: 'ICICI Bank', shortName: 'ICICI', popular: true },
  { id: 'sbi', name: 'State Bank of India', shortName: 'SBI', popular: true },
  { id: 'axis', name: 'Axis Bank', shortName: 'Axis', popular: true },
  { id: 'kotak', name: 'Kotak Mahindra Bank', shortName: 'Kotak', popular: true },
];

export const OTHER_BANKS: BankOption[] = [
  { id: 'pnb', name: 'Punjab National Bank', shortName: 'PNB', popular: false },
  { id: 'bob', name: 'Bank of Baroda', shortName: 'BOB', popular: false },
  { id: 'canara', name: 'Canara Bank', shortName: 'Canara', popular: false },
  { id: 'union', name: 'Union Bank of India', shortName: 'Union', popular: false },
  { id: 'indusind', name: 'IndusInd Bank', shortName: 'IndusInd', popular: false },
  { id: 'idfc', name: 'IDFC FIRST Bank', shortName: 'IDFC', popular: false },
  { id: 'yes', name: 'Yes Bank', shortName: 'Yes Bank', popular: false },
  { id: 'federal', name: 'Federal Bank', shortName: 'Federal', popular: false },
  { id: 'rbl', name: 'RBL Bank', shortName: 'RBL', popular: false },
  { id: 'sc', name: 'Standard Chartered Bank', shortName: 'StanChart', popular: false },
  { id: 'hsbc', name: 'HSBC India', shortName: 'HSBC', popular: false },
  { id: 'bandhan', name: 'Bandhan Bank', shortName: 'Bandhan', popular: false },
];

export const ALL_BANKS: BankOption[] = [...POPULAR_BANKS, ...OTHER_BANKS];
