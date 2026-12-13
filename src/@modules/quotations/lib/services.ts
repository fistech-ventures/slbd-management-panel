import { IBaseResponse, TId } from "@base/interfaces";
import { AxiosSecureInstance } from "@lib/config";
import { responseHandlerFn, Toolbox } from "@lib/utils";
import {
  IQuotation,
  IQuotationCreate,
  IQuotationFilter,
  IQuotationResponse,
} from "./interfaces";

const END_POINT = "/quotations";

export const QuotationsServices = {
  NAME: END_POINT,

  find: async (options: IQuotationFilter): Promise<IQuotationResponse> => {
    try {
      const res = await AxiosSecureInstance.get(
        `${END_POINT}?${Toolbox.queryNormalizer(options)}`,
      );
      return res?.data;
    } catch (error) {
      throw responseHandlerFn(error);
    }
  },

  findById: async (id: TId): Promise<IBaseResponse<IQuotation>> => {
    try {
      const res = await AxiosSecureInstance.get(`${END_POINT}/${id}`);
      return res?.data;
    } catch (error) {
      throw responseHandlerFn(error);
    }
  },

  create: async (
    payload: IQuotationCreate,
  ): Promise<IBaseResponse<IQuotation>> => {
    try {
      const res = await AxiosSecureInstance.post(
        END_POINT,
        Toolbox.toNullifyTraverse(payload),
      );
      return res?.data;
    } catch (error) {
      throw responseHandlerFn(error);
    }
  },

  update: async ({
    id,
    data,
  }: {
    id: TId;
    data: Partial<IQuotationCreate>;
  }): Promise<IBaseResponse<IQuotation>> => {
    try {
      const res = await AxiosSecureInstance.patch(
        `${END_POINT}/${id}`,
        Toolbox.toNullifyTraverse(data),
      );
      return res?.data;
    } catch (error) {
      throw responseHandlerFn(error);
    }
  },

  delete: async (id: TId): Promise<IBaseResponse<null>> => {
    try {
      const res = await AxiosSecureInstance.delete(`${END_POINT}/${id}`);
      return res?.data;
    } catch (error) {
      throw responseHandlerFn(error);
    }
  },
};
