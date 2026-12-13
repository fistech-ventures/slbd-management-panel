import { MutationConfig, QueryConfig, queryClient } from "@lib/config";
import { useMutation, useQuery } from "@tanstack/react-query";
import { IAccountTransactionsFilter } from "./interfaces";
import { AccountsServices } from "./services";

export const AccountsHooks = {
  useGetBalances: ({
    config,
  }: { config?: QueryConfig<typeof AccountsServices.getBalances> } = {}) => {
    const { queryKey, ...rest } = config ?? {};

    return useQuery({
      queryKey: [...(queryKey || []), AccountsServices.NAME, "balances"],
      queryFn: () => AccountsServices.getBalances(),
      ...rest,
    });
  },

  useGetTransactions: ({
    options,
    config,
  }: {
    options: IAccountTransactionsFilter;
    config?: QueryConfig<typeof AccountsServices.getTransactions>;
  }) => {
    const { queryKey, ...rest } = config ?? {};

    return useQuery({
      queryKey: [
        ...(queryKey || []),
        AccountsServices.NAME,
        "transactions",
        options,
      ],
      queryFn: () => AccountsServices.getTransactions(options),
      ...rest,
    });
  },

  useCreateTransfer: ({
    config,
  }: {
    config?: MutationConfig<typeof AccountsServices.createTransfer>;
  } = {}) => {
    return useMutation({
      mutationFn: AccountsServices.createTransfer,
      onSettled: () => {
        queryClient.invalidateQueries({ queryKey: [AccountsServices.NAME] });
      },
      ...config,
    });
  },

  useUpdateTransfer: ({
    config,
  }: {
    config?: MutationConfig<typeof AccountsServices.updateTransfer>;
  } = {}) => {
    return useMutation({
      mutationFn: AccountsServices.updateTransfer,
      onSettled: () => {
        queryClient.invalidateQueries({ queryKey: [AccountsServices.NAME] });
      },
      ...config,
    });
  },

  useDeleteTransfer: ({
    config,
  }: {
    config?: MutationConfig<typeof AccountsServices.deleteTransfer>;
  } = {}) => {
    return useMutation({
      mutationFn: AccountsServices.deleteTransfer,
      onSettled: () => {
        queryClient.invalidateQueries({ queryKey: [AccountsServices.NAME] });
      },
      ...config,
    });
  },
};
