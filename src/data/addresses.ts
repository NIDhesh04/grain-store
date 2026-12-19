import type { Address } from '../types/store';

export const DEFAULT_ADDRESSES: Address[] = [
  {
    id: 'addr-home-blr',
    fullName: 'Aarav Mehta',
    phone: '9845012345',
    line1: '402, Courtyard Terraces, 12th Main Road',
    line2: 'HAL 2nd Stage, Indiranagar',
    city: 'Bengaluru',
    state: 'Karnataka',
    pincode: '560038',
    label: 'Home',
  },
  {
    id: 'addr-studio-bom',
    fullName: 'Aarav Mehta',
    phone: '9820167890',
    line1: 'Unit 14, Silver Halide Loft, Pali Mala Road',
    line2: 'Bandra West',
    city: 'Mumbai',
    state: 'Maharashtra',
    pincode: '400050',
    label: 'Studio',
  },
];
