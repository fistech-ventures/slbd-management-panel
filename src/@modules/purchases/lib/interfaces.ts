import {
  IBaseEntity,
  IBaseFilter,
  IBaseResponse,
  IMetaResponse,
  TId,
} from "@base/interfaces";
import { ENUM_PAYMENT_METHODS } from "@lib/constant";
import {
  IProductVariantLink,
  IProductVariantSku,
} from "@modules/products/lib/interfaces";

export interface IPurchasesFilter extends IBaseFilter {
  partyId?: TId;
  supplierId?: TId;
  groupId?: TId;
  paymentMethod?: ENUM_PAYMENT_METHODS;
}

export interface IPurchaseItem {
  id?: TId;
  itemType?: "product" | "rawMaterial";
  productId?: TId;
  rawMaterialId?: TId;
  rawMaterialCombinationId?: TId;
  rawMaterialName?: string;
  variantId?: TId;
  skuId?: TId;
  productName?: string;
  productCode?: string;
  unit?: string;
  variants?: IProductVariantLink[];
  skus?: IProductVariantSku[];
  combinations?: IPurchaseCombination[];
  quantity: number;
  totalProductCost: number;
  otherCost: number;
  totalCost?: number;
  product?: {
    id: TId;
    title: string;
    productCode: string;
    unit?: string;
  };
  rawMaterial?: {
    id: TId;
    title: string;
    unit?: string;
    combinations?: Array<{
      id: TId;
      title: string;
      code?: string;
      unit?: string;
      stock: number;
      sourcingPrice: number;
      sellingPrice: number;
    }>;
  };
  rawMaterialCombination?: {
    id: TId;
    title: string;
    code?: string;
    unit?: string;
  };
  sku?: {
    id: TId;
    name?: string;
    productCode: string;
    values?: Array<{
      variant?: { title: string };
      variantOption?: { title: string };
    }>;
  };
  variant?: {
    id: TId;
    sku?: string;
    variant?: { title: string };
    variantOption?: { title: string };
  };
}

export interface IPurchase extends IBaseEntity {
  purchaseDate: string;
  purchaseType: string;
  note?: string;
  supplierId: TId;
  partyId?: TId;
  party?: {
    id: TId;
    name?: string;
    companyName?: string;
    contactPerson?: string;
    contactNumber?: string;
    email?: string;
    address?: string;
  };
  supplier?: {
    id: TId;
    partyId?: TId;
    companyName: string;
    contactPerson?: string;
    contactNumber: string;
    email?: string;
    address?: string;
  };
  items: IPurchaseItem[];
  totalQuantity: number;
  totalPurchaseAmount: number;
  paidAmount: number;
  paymentMethod: ENUM_PAYMENT_METHODS;
  dueAmount: number;
  purchasedById: TId;
  purchasedBy?: {
    id: TId;
    name?: string;
    employeeId?: string;
    phoneNumber?: string;
  };
}

export interface IPurchasesResponse extends IBaseResponse {
  data: IPurchase[];
  meta: IMetaResponse;
}

export interface IPurchaseCreate {
  isActive?: boolean;
  purchaseDate: string;
  purchaseType: string;
  note?: string;
  partyId: TId;
  items: IPurchaseItem[];
  paidAmount: number;
  paymentMethod: ENUM_PAYMENT_METHODS;
  purchasedById: TId;
  createdBy?: TId;
}

export interface IPurchaseCombination {
  id?: TId;
  skuId?: TId;
  variantId?: TId;
  rawMaterialCombinationId?: TId;
  selectionKey?: string;
  name: string;
  productCode: string;
  quantity: number;
  unit: string;
  totalProductCost: number;
  otherCost: number;
  sourcingPrice?: number;
  values: IProductVariantSku["values"];
}
