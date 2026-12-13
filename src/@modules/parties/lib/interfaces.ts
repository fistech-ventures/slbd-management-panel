import { IBaseEntity, IBaseResponse, IMetaResponse } from "@base/interfaces";

export interface IParty extends IBaseEntity {
  name?: string;
  companyName?: string;
  contactPerson?: string;
  customerType: "B2B" | "B2C";
  contactNumber?: string;
  email?: string;
  address?: string;
  poNo?: string;
  groupId?: string | null;
  group?: IPartyGroup | null;
  customer?: {
    id: string;
    name?: string;
    companyName?: string;
    customerType?: "B2B" | "B2C";
    contactNumber?: string;
    email?: string;
    address?: string;
    poNo?: string;
  } | null;
  supplier?: {
    id: string;
    companyName?: string;
    contactPerson?: string;
    contactNumber?: string;
    email?: string;
    address?: string;
  } | null;
}

export interface IPartyCreate {
  name?: string;
  companyName?: string;
  contactPerson?: string;
  customerType?: "B2B" | "B2C";
  contactNumber?: string;
  email?: string;
  address?: string;
  groupId?: string | null;
}

export interface IPartyGroup extends IBaseEntity {
  id: string;
  name: string;
  description?: string | null;
  companyCount?: number;
  salesTotal?: number;
  salesPaid?: number;
  salesDue?: number;
  purchaseTotal?: number;
  purchasePaid?: number;
  purchaseDue?: number;
}

export interface IPartyGroupInput {
  name: string;
  description?: string;
}

export interface IPartyGroupsResponse extends IBaseResponse {
  data: IPartyGroup[];
  meta: IMetaResponse;
}

export interface IPartiesResponse extends IBaseResponse {
  data: IParty[];
  meta: IMetaResponse;
}

export interface IPartiesFilter {
  page?: number;
  limit?: number;
  searchTerm?: string;
}
