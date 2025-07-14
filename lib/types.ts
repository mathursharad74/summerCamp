export interface CampData {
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