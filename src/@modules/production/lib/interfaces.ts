import {
  IBaseEntity,
  IBaseFilter,
  IBaseResponse,
  IMetaResponse,
  TId,
} from "@base/interfaces";

export interface IProductionRawMaterial {
  rawMaterialId: TId;
  rawMaterialCombinationId?: TId;
  title: string;
  combinationTitle?: string;
  unit?: string;
  quantity: number;
  sourcingPrice: number;
  totalCost: number;
}

export interface IProductionProduct {
  productId: TId;
  skuId?: TId;
  productVariantOptionId?: TId;
  title: string;
  productCode?: string;
  combinationTitle?: string;
  unit?: string;
  quantity: number;
  allocatedCost: number;
  isNewProduct?: boolean;
  usedRawMaterials?: IProductionRawMaterial[];
}

export interface INewProductionProduct {
  title: string;
  productCode: string;
  description?: string;
  warranty?: string;
  unit?: string;
  thumbnail?: string;
  sellingPrice?: number;
}

export interface IProductionCreate {
  producedProducts?: Array<{
    productId?: TId;
    skuId?: TId;
    productVariantOptionId?: TId;
    newProduct?: INewProductionProduct;
    quantity: number;
    usedRawMaterials: Array<{
      rawMaterialId: TId;
      rawMaterialCombinationId?: TId;
      quantity: number;
    }>;
  }>;
  productId?: TId;
  newProduct?: INewProductionProduct;
  quantity?: number;
  otherCost?: number;
  status?: "pending" | "approved";
  usedRawMaterials?: Array<{
    rawMaterialId: TId;
    rawMaterialCombinationId?: TId;
    quantity: number;
  }>;
}

export interface IProduction extends IBaseEntity {
  productId: TId;
  product?: {
    id: TId;
    title: string;
    productCode: string;
    unit?: string;
  };
  quantity: number;
  status?: "pending" | "approved";
  otherCost: number;
  totalProductionCost: number;
  productionCostPerUnit: number;
  usedRawMaterials: IProductionRawMaterial[];
  producedProducts?: IProductionProduct[];
  isNewProduct: boolean;
}

export interface IProductionUpdate {
  otherCost?: number;
  quantity?: number;
  status?: "pending" | "approved";
  producedProducts?: IProductionCreate["producedProducts"];
  usedRawMaterials?: IProductionCreate["usedRawMaterials"];
}

export interface IProductionFilter extends IBaseFilter {
  status?: "pending" | "approved" | "all";
}

export interface IProductionResponse extends IBaseResponse {
  data: IProduction[];
  meta: IMetaResponse;
}
