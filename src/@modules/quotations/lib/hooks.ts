import { TId } from "@base/interfaces";
import { MutationConfig, queryClient, QueryConfig } from "@lib/config";
import { useMutation, useQuery } from "@tanstack/react-query";
import { IQuotationFilter } from "./interfaces";
import { QuotationsServices } from "./services";

export const QuotationsHooks = {
  useFind: ({
    options,
    config,
  }: {
    options: IQuotationFilter;
    config?: QueryConfig<typeof QuotationsServices.find>;
  }) => {
    const { queryKey, ...rest } = config ?? {};
    return useQuery({
      queryKey: [...(queryKey || []), QuotationsServices.NAME, options],
      queryFn: () => QuotationsServices.find(options),
      ...rest,
    });
  },

  useFindById: ({
    id,
    config,
  }: {
    id: TId;
    config?: QueryConfig<typeof QuotationsServices.findById>;
  }) => {
    const { queryKey, ...rest } = config ?? {};
    return useQuery({
      queryKey: [...(queryKey || []), QuotationsServices.NAME, id],
      queryFn: () => QuotationsServices.findById(id),
      ...rest,
    });
  },

  useCreate: ({
    config,
  }: {
    config?: MutationConfig<typeof QuotationsServices.create>;
  } = {}) => {
    const configOnSuccess = config?.onSuccess;

    return useMutation({
      ...config,
      mutationFn: QuotationsServices.create,
      onSuccess: async (response, variables, onMutateResult, context) => {
        if (response?.success) {
          await queryClient.invalidateQueries({ queryKey: [QuotationsServices.NAME] });
        }
        await configOnSuccess?.(response, variables, onMutateResult, context);
      },
    });
  },

  useUpdate: ({
    config,
  }: {
    config?: MutationConfig<typeof QuotationsServices.update>;
  } = {}) => {
    const configOnSuccess = config?.onSuccess;

    return useMutation({
      ...config,
      mutationFn: QuotationsServices.update,
      onSuccess: async (response, variables, onMutateResult, context) => {
        if (response?.success) {
          await queryClient.invalidateQueries({ queryKey: [QuotationsServices.NAME] });
        }
        await configOnSuccess?.(response, variables, onMutateResult, context);
      },
    });
  },

  useDelete: ({
    config,
  }: {
    config?: MutationConfig<typeof QuotationsServices.delete>;
  } = {}) => {
    const configOnSuccess = config?.onSuccess;

    return useMutation({
      ...config,
      mutationFn: QuotationsServices.delete,
      onSuccess: async (response, variables, onMutateResult, context) => {
        if (response?.success) {
          await queryClient.invalidateQueries({ queryKey: [QuotationsServices.NAME] });
        }
        await configOnSuccess?.(response, variables, onMutateResult, context);
      },
    });
  },
};
