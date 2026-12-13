import { AxiosSecureInstance } from "@lib/config";
import { responseHandlerFn, Toolbox } from "@lib/utils";
import { IStockLogFilter, IStockLogListResponse } from "./interfaces";

const END_POINT = "/stock-log";

export const StockLogServices = {
  NAME: END_POINT,

  getStockLogs: async (
    options: IStockLogFilter,
  ): Promise<IStockLogListResponse> => {
    try {
      const response = await AxiosSecureInstance.get(
        `${END_POINT}?${Toolbox.queryNormalizer(options)}`,
      );
      return response.data;
    } catch (error) {
      throw responseHandlerFn(error);
    }
  },
};
