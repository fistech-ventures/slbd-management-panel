import {
  IBaseEntity,
  IBaseFilter,
  IBaseResponse,
  IMetaResponse,
  TId,
} from "@base/interfaces";
import { ENUM_PAYMENT_METHODS } from "@lib/constant";

export interface ISalesFilter extends IBaseFilter {
  partyId?: TId;
  customerId?: TId;
  groupId?: TId;
  soldById?: TId;
  paymentMethod?: ENUM_PAYMENT_METHODS;
}

export interface ISaleItem {
  id?: TId;
  itemType?: "product" | "rawMaterial" | "service";
  description?: string;
  amount?: number;
  productId?: TId;
  rawMaterialId?: TId;
  rawMaterialCombinationId?: TId;
  variantId?: TId;
  skuId?: TId;
  productCode?: string;
  productName?: string;
  quantity: number;
  sellingPrice: number;
  sourcingPrice?: number;
  totalAmount?: number;
  totalPrice?: number;
  product?: {
    id: TId;
    title: string;
    productCode: string;
    sellingPrice: number;
    combinations?: Array<{
      id: TId;
      title: string;
      code?: string;
      unit?: string;
      stock: number;
      sourcingPrice: number;
      sellingPrice: number;
    }>;
    stock: number;
    unit?: string;
    brand?: string;
    warranty?: string;
  };
  rawMaterial?: {
    id: TId;
    title: string;
    unit?: string;
    stock: number;
    sellingPrice: number;
    warranty?: string;
  };
  variant?: {
    id: TId;
    title?: string;
    sku?: string;
    variant?: { title: string };
    variantOption?: { title: string };
  };
  sku?: {
    id: TId;
    name?: string;
    productCode: string;
    unit?: string;
    values?: Array<{
      variant?: { title: string };
      variantOption?: { title: string };
    }>;
  };
  rawMaterialCombination?: {
    id: TId;
    title: string;
    code?: string;
    unit?: string;
    stock: number;
    sourcingPrice: number;
    sellingPrice: number;
  };
}

export interface ISale extends IBaseEntity {
  date: string;
  invoiceNo?: string;
  poNumber?: string;
  invoiceUrl?: string;
  note?: string;
  customerId: TId;
  partyId?: TId;
  party?: {
    id: TId;
    name?: string;
    companyName?: string;
    contactPerson?: string;
    customerType?: string;
    contactNumber?: string;
    email?: string;
    address?: string;
  };
  customer?: {
    id: TId;
    partyId?: TId;
    name: string;
    customerType?: string;
    contactNumber?: string;
    email?: string;
    address?: string;
    companyName?: string;
  };
  shippingTo?: string;
  shippingAddress?: string;
  shippingContact?: string;
  showCustomerPhone?: boolean;
  showShippingPhone?: boolean;
  items: ISaleItem[];
  totalAmount: number;
  discount: number;
  vatEnabled?: boolean;
  vatAmount?: number;
  aitEnabled?: boolean;
  aitAmount?: number;
  grandTotal: number;
  paidAmount: number;
  paymentMethod: ENUM_PAYMENT_METHODS;
  dueAmount: number;
  soldById: TId;
  soldBy?: {
    id: TId;
    phoneNumber?: string;
    name?: string;
  };
}

export interface ISalesResponse extends IBaseResponse {
  data: ISale[];
  meta: IMetaResponse;
}

export interface ISaleCreate {
  date: string;
  poNumber?: string;
  note?: string;
  partyId: TId;
  items: ISaleItem[];
  discount: number;
  vatEnabled?: boolean;
  aitEnabled?: boolean;
  showCustomerPhone?: boolean;
  showShippingPhone?: boolean;
  paidAmount: number;
  paymentMethod: ENUM_PAYMENT_METHODS;
  soldById: TId;
  createdBy?: TId;
}
