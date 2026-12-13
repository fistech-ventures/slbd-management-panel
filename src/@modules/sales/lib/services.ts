import { IBaseResponse, TId } from "@base/interfaces";
import { AxiosSecureInstance } from "@lib/config";
import { responseHandlerFn, Toolbox } from "@lib/utils";
import { ISale, ISaleCreate, ISalesFilter, ISalesResponse } from "./interfaces";

const END_POINT: string = "/sales";

export const SalesServices = {
  NAME: END_POINT,

  findById: async (id: TId): Promise<IBaseResponse<ISale>> => {
    try {
      const res = await AxiosSecureInstance.get(`${END_POINT}/${id}`);
      return Promise.resolve(res?.data);
    } catch (error) {
      throw responseHandlerFn(error);
    }
  },

  find: async (options: ISalesFilter): Promise<ISalesResponse> => {
    try {
      const res = await AxiosSecureInstance.get(
        `${END_POINT}?${Toolbox.queryNormalizer(options)}`,
      );
      return Promise.resolve(res?.data);
    } catch (error) {
      throw responseHandlerFn(error);
    }
  },

  create: async (payload: ISaleCreate): Promise<IBaseResponse<ISale>> => {
    try {
      const res = await AxiosSecureInstance.post(
        END_POINT,
        Toolbox.toNullifyTraverse(payload),
      );
      return Promise.resolve(res?.data);
    } catch (error) {
      throw responseHandlerFn(error);
    }
  },

  update: async (payload: {
    id: TId;
    data: Partial<ISaleCreate>;
  }): Promise<IBaseResponse<ISale>> => {
    try {
      const res = await AxiosSecureInstance.patch(
        `${END_POINT}/${payload.id}`,
        Toolbox.toNullifyTraverse(payload.data),
      );
      return Promise.resolve(res?.data);
    } catch (error) {
      throw responseHandlerFn(error);
    }
  },

  delete: async (id: TId): Promise<IBaseResponse<null>> => {
    try {
      const res = await AxiosSecureInstance.delete(`${END_POINT}/${id}`);
      return Promise.resolve(res?.data);
    } catch (error) {
      throw responseHandlerFn(error);
    }
  },

  getInvoicePdf: async (
    id: TId,
    includeBranding = true,
    forPrint = false,
  ): Promise<Blob> => {
    try {
      const res = await AxiosSecureInstance.get(`${END_POINT}/${id}/invoice`, {
        params: { includeBranding, forPrint },
        responseType: "blob",
      });
      return Promise.resolve(res?.data);
    } catch (error) {
      throw responseHandlerFn(error);
    }
  },

  getChallanPdf: async (
    id: TId,
    includeBranding = true,
    forPrint = false,
  ): Promise<Blob> => {
    try {
      const res = await AxiosSecureInstance.get(`${END_POINT}/${id}/challan`, {
        params: { includeBranding, forPrint },
        responseType: "blob",
      });
      return Promise.resolve(res?.data);
    } catch (error) {
      throw responseHandlerFn(error);
    }
  },

  getInvoiceAndChallanPdf: async (
    id: TId,
    includeBranding = true,
    forPrint = false,
  ): Promise<Blob> => {
    try {
      const res = await AxiosSecureInstance.get(
        `${END_POINT}/${id}/invoice-challan`,
        {
          params: { includeBranding, forPrint },
          responseType: "blob",
        },
      );
      return Promise.resolve(res?.data);
    } catch (error) {
      throw responseHandlerFn(error);
    }
  },

  regenerateInvoice: async (
    id: TId,
  ): Promise<IBaseResponse<{ url: string }>> => {
    try {
      const res = await AxiosSecureInstance.post(
        `${END_POINT}/${id}/invoice/refresh`,
      );
      return Promise.resolve(res?.data);
    } catch (error) {
      throw responseHandlerFn(error);
    }
  },
};
