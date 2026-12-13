import {
  IBaseEntity,
  IBaseFilter,
  IBaseResponse,
  IMetaResponse,
} from "@base/interfaces";

export interface IQuotationItem {
  id?: string;
  description: string;
  warranty?: string;
  quantity: number;
  unit?: string;
  unitPrice: number;
  totalAmount: number;
}

export interface IQuotation extends IBaseEntity {
  quotationNo: string;
  date: string;
  expiryDate?: string;
  customerName: string;
  companyName?: string;
  contactNumber?: string;
  email?: string;
  address?: string;
  subject?: string;
  salutation?: string;
  introduction?: string;
  preparedBy?: string;
  pageTwoDetails: string;
  subTotal: number;
  grandTotal: number;
  pdfUrl?: string;
  items?: IQuotationItem[];
}

export interface IQuotationFilter extends IBaseFilter {}

export interface IQuotationResponse extends IBaseResponse {
  data: IQuotation[];
  meta: IMetaResponse;
}

export type IQuotationCreate = Omit<
  IQuotation,
  | keyof IBaseEntity
  | "id"
  | "quotationNo"
  | "subTotal"
  | "grandTotal"
  | "pdfUrl"
  | "items"
> & {
  items: Omit<IQuotationItem, "id" | "totalAmount">[];
};
