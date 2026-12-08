import type { IAddress } from '@/types';
import type { IAddressValues } from './checkout.schemas';

// The countries the store delivers to (GET /config → countries) and their states and provinces.

export const COUNTRIES = [
  { code: 'US', name: 'United States', regionLabel: 'State', postalLabel: 'ZIP code' },
  { code: 'CA', name: 'Canada', regionLabel: 'Province', postalLabel: 'Postal code' },
] as const;

export type ICountryCode = (typeof COUNTRIES)[number]['code'];

export const REGIONS: Record<ICountryCode, { code: string; name: string }[]> = {
  US: [
    ['AL', 'Alabama'], ['AK', 'Alaska'], ['AZ', 'Arizona'], ['AR', 'Arkansas'], ['CA', 'California'],
    ['CO', 'Colorado'], ['CT', 'Connecticut'], ['DE', 'Delaware'], ['DC', 'District of Columbia'],
    ['FL', 'Florida'], ['GA', 'Georgia'], ['HI', 'Hawaii'], ['ID', 'Idaho'], ['IL', 'Illinois'],
    ['IN', 'Indiana'], ['IA', 'Iowa'], ['KS', 'Kansas'], ['KY', 'Kentucky'], ['LA', 'Louisiana'],
    ['ME', 'Maine'], ['MD', 'Maryland'], ['MA', 'Massachusetts'], ['MI', 'Michigan'], ['MN', 'Minnesota'],
    ['MS', 'Mississippi'], ['MO', 'Missouri'], ['MT', 'Montana'], ['NE', 'Nebraska'], ['NV', 'Nevada'],
    ['NH', 'New Hampshire'], ['NJ', 'New Jersey'], ['NM', 'New Mexico'], ['NY', 'New York'],
    ['NC', 'North Carolina'], ['ND', 'North Dakota'], ['OH', 'Ohio'], ['OK', 'Oklahoma'], ['OR', 'Oregon'],
    ['PA', 'Pennsylvania'], ['RI', 'Rhode Island'], ['SC', 'South Carolina'], ['SD', 'South Dakota'],
    ['TN', 'Tennessee'], ['TX', 'Texas'], ['UT', 'Utah'], ['VT', 'Vermont'], ['VA', 'Virginia'],
    ['WA', 'Washington'], ['WV', 'West Virginia'], ['WI', 'Wisconsin'], ['WY', 'Wyoming'],
  ].map(([code, name]) => ({ code, name })),
  CA: [
    ['AB', 'Alberta'], ['BC', 'British Columbia'], ['MB', 'Manitoba'], ['NB', 'New Brunswick'],
    ['NL', 'Newfoundland and Labrador'], ['NS', 'Nova Scotia'], ['NT', 'Northwest Territories'], ['NU', 'Nunavut'],
    ['ON', 'Ontario'], ['PE', 'Prince Edward Island'], ['QC', 'Quebec'], ['SK', 'Saskatchewan'], ['YT', 'Yukon'],
  ].map(([code, name]) => ({ code, name })),
};

/** "Oregon" for ("US", "OR"); the code itself when it isn't in the list. */
export const regionName = (country: string, region: string) =>
  REGIONS[country as ICountryCode]?.find((r) => r.code === region)?.name ?? region;

export const countryName = (country: string) => COUNTRIES.find((c) => c.code === country)?.name ?? country;

/** A saved or cart address as form values. */
export const toAddressValues = (a: IAddress): IAddressValues => ({
  firstName: a.firstName,
  lastName: a.lastName,
  line1: a.line1,
  line2: a.line2 ?? '',
  city: a.city,
  region: a.region,
  postalCode: a.postalCode,
  country: a.country === 'CA' ? 'CA' : 'US',
  phone: a.phone ?? '',
});

/** "2218 NW Kearney Street, Apt 4B, Portland, Oregon 97209" */
export const addressLine = (a: IAddress) =>
  [a.line1, a.line2, a.city, `${regionName(a.country, a.region)} ${a.postalCode}`].filter(Boolean).join(', ');
