import { AxiosSecureInstance } from "@lib/config";
import { responseHandlerFn, Toolbox } from "@lib/utils";
import {
  IAccountBalancesResponse,
  IAccountTransactionsFilter,
  IAccountTransactionsResponse,
  IAccountTransferCreate,
} from "./interfaces";

const END_POINT: string = "/accounts";

export const AccountsServices = {
  NAME: END_POINT,

  getBalances: async (): Promise<IAccountBalancesResponse> => {
    try {
      const res = await AxiosSecureInstance.get(`${END_POINT}/balances`);
      return Promise.resolve(res?.data);
    } catch (error) {
      throw responseHandlerFn(error);
    }
  },

  getTransactions: async (
    options: IAccountTransactionsFilter,
  ): Promise<IAccountTransactionsResponse> => {
    try {
      const res = await AxiosSecureInstance.get(
        `${END_POINT}/transactions?${Toolbox.queryNormalizer(options)}`,
      );
      return Promise.resolve(res?.data);
    } catch (error) {
      throw responseHandlerFn(error);
    }
  },

  createTransfer: async (payload: IAccountTransferCreate) => {
    try {
      const res = await AxiosSecureInstance.post(
        `${END_POINT}/transfers`,
        Toolbox.toNullifyTraverse(payload),
      );
      return Promise.resolve(res?.data);
    } catch (error) {
      throw responseHandlerFn(error);
    }
  },

  updateTransfer: async (payload: {
    id: string;
    data: IAccountTransferCreate;
  }) => {
    try {
      const res = await AxiosSecureInstance.patch(
        `${END_POINT}/transfers/${payload.id}`,
        Toolbox.toNullifyTraverse(payload.data),
      );
      return Promise.resolve(res?.data);
    } catch (error) {
      throw responseHandlerFn(error);
    }
  },

  deleteTransfer: async (id: string) => {
    try {
      const res = await AxiosSecureInstance.delete(
        `${END_POINT}/transfers/${id}`,
      );
      return Promise.resolve(res?.data);
    } catch (error) {
      throw responseHandlerFn(error);
    }
  },
};
