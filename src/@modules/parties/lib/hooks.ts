import {
  InfiniteQueryConfig,
  MutationConfig,
  queryClient,
  QueryConfig,
} from "@lib/config";
import { useInfiniteQuery, useMutation, useQuery } from "@tanstack/react-query";
import { IPartiesFilter } from "./interfaces";
import { PartiesServices } from "./services";
import { SalesServices } from "@modules/sales/lib/services";
import { PurchasesServices } from "@modules/purchases/lib/services";

export const PartiesHooks = {
  useFindGroups: ({
    config,
  }: {
    config?: QueryConfig<typeof PartiesServices.findGroups>;
  } = {}) => {
    const { queryKey, ...rest } = config ?? {};
    return useQuery({
      queryKey: [...(queryKey || []), PartiesServices.NAME, "groups"],
      queryFn: PartiesServices.findGroups,
      ...rest,
    });
  },

  useFindGroupSummaries: ({
    config,
  }: {
    config?: QueryConfig<typeof PartiesServices.findGroupSummaries>;
  } = {}) => {
    const { queryKey, ...rest } = config ?? {};
    return useQuery({
      queryKey: [...(queryKey || []), PartiesServices.NAME, "group-summaries"],
      queryFn: PartiesServices.findGroupSummaries,
      ...rest,
    });
  },

  useFind: ({
    options,
    config,
  }: {
    options: IPartiesFilter;
    config?: QueryConfig<typeof PartiesServices.find>;
  }) => {
    const { queryKey, ...rest } = config ?? {};

    return useQuery({
      queryKey: [...(queryKey || []), PartiesServices.NAME, options],
      queryFn: () => PartiesServices.find(options),
      ...rest,
    });
  },

  useFindInfinite: ({
    options,
    config,
  }: {
    options: IPartiesFilter;
    config?: InfiniteQueryConfig<typeof PartiesServices.find>;
  }) => {
    const { queryKey, ...rest } = config ?? {};

    return useInfiniteQuery({
      queryKey: [...(queryKey || []), PartiesServices.NAME, options],
      queryFn: ({ pageParam }) =>
        PartiesServices.find({ ...options, page: pageParam as number }),
      initialPageParam: 1,
      getNextPageParam: (lastPage, allPages) => {
        if (!lastPage?.meta) return null;
        const totalFetched = allPages.reduce(
          (count, page) => count + page.data.length,
          0,
        );
        return totalFetched < lastPage.meta.total
          ? lastPage.meta.page + 1
          : null;
      },
      ...rest,
    });
  },

  useCreate: ({
    config,
  }: { config?: MutationConfig<typeof PartiesServices.create> } = {}) =>
    useMutation({
      mutationFn: PartiesServices.create,
      onSettled: (data) => {
        if (data?.success) {
          queryClient.invalidateQueries({ queryKey: [PartiesServices.NAME] });
          queryClient.invalidateQueries({ queryKey: [SalesServices.NAME] });
          queryClient.invalidateQueries({ queryKey: [PurchasesServices.NAME] });
        }
      },
      ...config,
    }),

  useUpdate: ({
    config,
  }: { config?: MutationConfig<typeof PartiesServices.update> } = {}) =>
    useMutation({
      mutationFn: PartiesServices.update,
      onSettled: (data) => {
        if (data?.success) {
          queryClient.invalidateQueries({ queryKey: [PartiesServices.NAME] });
          queryClient.invalidateQueries({ queryKey: [SalesServices.NAME] });
          queryClient.invalidateQueries({ queryKey: [PurchasesServices.NAME] });
        }
      },
      ...config,
    }),

  useDelete: ({
    config,
  }: { config?: MutationConfig<typeof PartiesServices.delete> } = {}) =>
    useMutation({
      mutationFn: PartiesServices.delete,
      onSettled: (data) => {
        if (data?.success) {
          queryClient.invalidateQueries({ queryKey: [PartiesServices.NAME] });
          queryClient.invalidateQueries({ queryKey: [SalesServices.NAME] });
          queryClient.invalidateQueries({ queryKey: [PurchasesServices.NAME] });
        }
      },
      ...config,
    }),

  useCreateGroup: ({
    config,
  }: {
    config?: MutationConfig<typeof PartiesServices.createGroup>;
  } = {}) =>
    useMutation({
      mutationFn: PartiesServices.createGroup,
      onSettled: (data) => {
        if (data?.success)
          queryClient.invalidateQueries({ queryKey: [PartiesServices.NAME] });
      },
      ...config,
    }),

  useUpdateGroup: ({
    config,
  }: {
    config?: MutationConfig<typeof PartiesServices.updateGroup>;
  } = {}) =>
    useMutation({
      mutationFn: PartiesServices.updateGroup,
      onSettled: (data) => {
        if (data?.success)
          queryClient.invalidateQueries({ queryKey: [PartiesServices.NAME] });
      },
      ...config,
    }),

  useDeleteGroup: ({
    config,
  }: {
    config?: MutationConfig<typeof PartiesServices.deleteGroup>;
  } = {}) =>
    useMutation({
      mutationFn: PartiesServices.deleteGroup,
      onSettled: (data) => {
        if (data?.success)
          queryClient.invalidateQueries({ queryKey: [PartiesServices.NAME] });
      },
      ...config,
    }),
};
