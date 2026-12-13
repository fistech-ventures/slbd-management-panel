import { IBaseResponse, IMetaResponse } from "@base/interfaces";
import { ENUM_PAYMENT_METHODS, ENUM_TRANSACTION_TYPES } from "@lib/constant";

export interface IAccountBalance {
  paymentMethod: ENUM_PAYMENT_METHODS;
  balance: number;
}

export interface IAccountBalancesResponse extends IBaseResponse {
  totalBalance: number;
  accounts: IAccountBalance[];
}

export interface IAccountTransaction {
  id: string;
  transactionDate: Date;
  transactionType: ENUM_TRANSACTION_TYPES;
  paymentMethod: ENUM_PAYMENT_METHODS;
  amount: number;
  balance: number;
  referenceType:
    "sale" | "purchase" | "expense" | "payment" | "transfer" | "openingBalance";
  referenceId: string;
  description: string;
  entityType?: string;
  partyName?: string | null;
  referenceTitle?: string | null;
  transfer?: IAccountTransfer | null;
  total: number;
}

export interface IAccountTransferCreate {
  transactionDate: string;
  fromPaymentMethod: ENUM_PAYMENT_METHODS;
  toPaymentMethod: ENUM_PAYMENT_METHODS;
  amount: number;
  description?: string;
}

export interface IAccountTransfer extends IAccountTransferCreate {
  id: string;
}

export interface IAccountTransactionsFilter {
  accountType?: ENUM_PAYMENT_METHODS | string;
  transactionType?: ENUM_TRANSACTION_TYPES | string;
  startDate?: string;
  endDate?: string;
  page?: number;
  limit?: number;
}

export interface IAccountTransactionsData {
  data: IAccountTransaction[];
  total: number;
  totalCashIn: number;
  totalCashOut: number;
}

export interface IAccountTransactionsResponse extends IBaseResponse<IAccountTransactionsData> {
  meta: IMetaResponse;
}
