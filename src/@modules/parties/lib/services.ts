import { AxiosSecureInstance } from "@lib/config";
import { responseHandlerFn, Toolbox } from "@lib/utils";
import { IBaseResponse } from "@base/interfaces";
import {
  IPartiesFilter,
  IPartiesResponse,
  IParty,
  IPartyCreate,
  IPartyGroup,
  IPartyGroupInput,
  IPartyGroupsResponse,
} from "./interfaces";

const END_POINT = "/party";

export const PartiesServices = {
  NAME: END_POINT,

  find: async (options: IPartiesFilter): Promise<IPartiesResponse> => {
    try {
      const response = await AxiosSecureInstance.get(
        `${END_POINT}?${Toolbox.queryNormalizer(options)}`,
      );
      return response.data;
    } catch (error) {
      throw responseHandlerFn(error);
    }
  },

  findGroups: async (): Promise<IPartyGroupsResponse> => {
    try {
      const response = await AxiosSecureInstance.get(`${END_POINT}/groups`);
      return response.data;
    } catch (error) {
      throw responseHandlerFn(error);
    }
  },

  findGroupSummaries: async (): Promise<IPartyGroupsResponse> => {
    try {
      const response = await AxiosSecureInstance.get(
        `${END_POINT}/groups/summary`,
      );
      return response.data;
    } catch (error) {
      throw responseHandlerFn(error);
    }
  },

  createGroup: async (
    payload: IPartyGroupInput,
  ): Promise<IBaseResponse<IPartyGroup>> => {
    try {
      const response = await AxiosSecureInstance.post(
        `${END_POINT}/groups`,
        Toolbox.toNullifyTraverse(payload),
      );
      return response.data;
    } catch (error) {
      throw responseHandlerFn(error);
    }
  },

  updateGroup: async (payload: {
    id: string;
    data: Partial<IPartyGroupInput>;
  }): Promise<IBaseResponse<IPartyGroup>> => {
    try {
      const response = await AxiosSecureInstance.patch(
        `${END_POINT}/groups/${payload.id}`,
        Toolbox.toNullifyTraverse(payload.data),
      );
      return response.data;
    } catch (error) {
      throw responseHandlerFn(error);
    }
  },

  deleteGroup: async (id: string): Promise<IBaseResponse<null>> => {
    try {
      const response = await AxiosSecureInstance.delete(
        `${END_POINT}/groups/${id}`,
      );
      return response.data;
    } catch (error) {
      throw responseHandlerFn(error);
    }
  },

  create: async (payload: IPartyCreate): Promise<IBaseResponse<IParty>> => {
    try {
      const response = await AxiosSecureInstance.post(
        END_POINT,
        Toolbox.toNullifyTraverse(payload),
      );
      return response.data;
    } catch (error) {
      throw responseHandlerFn(error);
    }
  },

  update: async (payload: {
    id: string;
    data: Partial<IPartyCreate>;
  }): Promise<IBaseResponse<IParty>> => {
    try {
      const response = await AxiosSecureInstance.patch(
        `${END_POINT}/${payload.id}`,
        Toolbox.toNullifyTraverse(payload.data),
      );
      return response.data;
    } catch (error) {
      throw responseHandlerFn(error);
    }
  },

  delete: async (id: string): Promise<IBaseResponse<null>> => {
    try {
      const response = await AxiosSecureInstance.delete(`${END_POINT}/${id}`);
      return response.data;
    } catch (error) {
      throw responseHandlerFn(error);
    }
  },
};
