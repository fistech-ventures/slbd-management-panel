import { IBaseResponse, IMetaResponse } from "@base/interfaces";

export type StockLogItemType = "product" | "rawMaterial";
export type StockLogSourceType =
  "purchase" | "sale" | "production" | "adjustment";

export interface IStockLog {
  id: string;
  itemType: StockLogItemType;
  itemId: string;
  itemName: string;
  itemCode?: string | null;
  combinationId?: string | null;
  combinationName?: string | null;
  sourceType: StockLogSourceType;
  sourceId?: string | null;
  referenceNumber?: string | null;
  partyName?: string | null;
  reason: string;
  quantityChange: number;
  stockBefore: number;
  stockAfter: number;
  createdAt: Date;
}

export interface IStockLogFilter {
  page?: string | number;
  limit?: string | number;
  searchTerm?: string;
  startDate?: string;
  endDate?: string;
  itemType?: StockLogItemType;
  itemId?: string;
  sourceType?: StockLogSourceType;
}

export interface IStockLogListResponse extends IBaseResponse<IStockLog[]> {
  meta: IMetaResponse;
}
