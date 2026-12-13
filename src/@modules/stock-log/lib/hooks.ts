import { QueryConfig } from "@lib/config";
import { useQuery } from "@tanstack/react-query";
import { IStockLogFilter } from "./interfaces";
import { StockLogServices } from "./services";

export const StockLogHooks = {
  useGetStockLogs: ({
    options,
    config,
  }: {
    options: IStockLogFilter;
    config?: QueryConfig<typeof StockLogServices.getStockLogs>;
  }) => {
    const { queryKey, ...rest } = config ?? {};

    return useQuery({
      queryKey: [...(queryKey || []), StockLogServices.NAME, options],
      queryFn: () => StockLogServices.getStockLogs(options),
      ...rest,
    });
  },
};
