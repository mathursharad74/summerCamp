import { Camp } from "@/types/camp";

export interface RawCampData {
  campid: number;
  camp_name: string;
  program_name: string | null;
  website: string | null;
  minage: number | null;
  maxage: number | null;
  agegroup: string | null;
  camptype: string | null;
  duration: string | null;
  minprice: number | null;
  food_provided: string | null;
  address: string | null;
  town: string | null;
  state: string | null;
  phonenumber: string | null;
  email_address: string | null;
  activitiesoffered: string | string[] | null;
  description: string | null;
}

export function transformCampData(rawData: RawCampData): Camp {
  return {
    id: rawData.campid,
    name: rawData.camp_name || 'Unnamed Camp',
    program_name: rawData.program_name || '',
    website: rawData.website || '',
    min_age: rawData.minage || 0,
    max_age: rawData.maxage || 0,
    age_group: rawData.agegroup || '',
    camp_type: rawData.camptype || '',
    duration: rawData.duration || '',
    min_price: rawData.minprice || 0,
    food_provided: rawData.food_provided || '',
    address: rawData.address || '',
    town: rawData.town || '',
    state: rawData.state || '',
    phone_number: rawData.phonenumber || '',
    email_address: rawData.email_address || '',
    activities_offered: rawData.activitiesoffered || '',
    description: rawData.description || 'No description available'
  };
} 