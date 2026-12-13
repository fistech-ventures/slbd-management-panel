"use client";

import BaseFilter from "@base/components/BaseFilter";
import InfiniteScrollSelect from "@base/components/InfiniteScrollSelect";
import BaseSearch from "@base/components/BaseSearch";
import PageHeader from "@base/components/PageHeader";
import TablePrintButton from "@base/components/TablePrintButton";
import { Paths, Permissions } from "@lib/constant";
import { Toolbox } from "@lib/utils";
import WithAuthorization from "@modules/auth/components/WithAuthorization";
import { IProduct } from "@modules/products/lib/interfaces";
import { ProductsHooks } from "@modules/products/lib/hooks";
import { IRawMaterial } from "@modules/raw-materials/lib/interfaces";
import { RawMaterialsHooks } from "@modules/raw-materials/lib/hooks";
import StockLogList from "@modules/stock-log/components/StockLogList";
import {
  IStockLogFilter,
  StockLogItemType,
  StockLogSourceType,
} from "@modules/stock-log/lib/interfaces";
import { StockLogHooks } from "@modules/stock-log/lib/hooks";
import { Form, Select, Tag } from "antd";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";

const itemTypeOptions: { label: string; value: StockLogItemType }[] = [
  { label: "Products", value: "product" },
  { label: "Raw materials", value: "rawMaterial" },
];

const sourceTypeOptions: { label: string; value: StockLogSourceType }[] = [
  { label: "Purchases", value: "purchase" },
  { label: "Sales", value: "sale" },
  { label: "Production", value: "production" },
  { label: "Adjustments", value: "adjustment" },
];

const StockLogItemTypeSelect: React.FC = () => {
  const form = Form.useFormInstance();

  return (
    <Form.Item name="itemType" className="!mb-0">
      <Select
        allowClear
        placeholder="Item type"
        className="w-full"
        options={itemTypeOptions}
        onChange={() => form.setFieldValue("itemId", undefined)}
      />
    </Form.Item>
  );
};

const StockLogItemSelect: React.FC = () => {
  const itemType = Form.useWatch("itemType") as StockLogItemType | undefined;
  const itemId = Form.useWatch("itemId") as string | undefined;
  const [productSearchTerm, setProductSearchTerm] = useState<string | null>(
    null,
  );
  const [rawMaterialSearchTerm, setRawMaterialSearchTerm] = useState<
    string | null
  >(null);

  const productsQuery = ProductsHooks.useFindInfinite({
    options: { limit: 20, searchTerm: productSearchTerm },
    config: { queryKey: [], enabled: itemType === "product" },
  });
  const rawMaterialsQuery = RawMaterialsHooks.useFindInfinite({
    options: { limit: 20, searchTerm: rawMaterialSearchTerm },
    config: { queryKey: [], enabled: itemType === "rawMaterial" },
  });
  const productQuery = ProductsHooks.useFindById({
    id: itemType === "product" ? itemId || "" : "",
    config: {
      queryKey: [],
      enabled: itemType === "product" && !!itemId,
    },
  });
  const rawMaterialQuery = RawMaterialsHooks.useFindById({
    id: itemType === "rawMaterial" ? itemId || "" : "",
    config: {
      queryKey: [],
      enabled: itemType === "rawMaterial" && !!itemId,
    },
  });

  if (itemType === "product") {
    return (
      <Form.Item name="itemId" className="!mb-0">
        <InfiniteScrollSelect<IProduct>
          allowClear
          showSearch
          virtual={false}
          placeholder="Product"
          initialOptions={
            productQuery.data?.data ? [productQuery.data.data] : []
          }
          option={({ item }) => ({
            key: item.id,
            label: `${item.title} (${item.productCode})`,
            value: item.id,
          })}
          onChangeSearchTerm={setProductSearchTerm}
          query={productsQuery}
        />
      </Form.Item>
    );
  }

  if (itemType === "rawMaterial") {
    return (
      <Form.Item name="itemId" className="!mb-0">
        <InfiniteScrollSelect<IRawMaterial>
          allowClear
          showSearch
          virtual={false}
          placeholder="Raw material"
          initialOptions={
            rawMaterialQuery.data?.data ? [rawMaterialQuery.data.data] : []
          }
          option={({ item }) => ({
            key: item.id,
            label: item.title,
            value: item.id,
          })}
          onChangeSearchTerm={setRawMaterialSearchTerm}
          query={rawMaterialsQuery}
        />
      </Form.Item>
    );
  }

  return null;
};

const StockLogPage = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const {
    page = 1,
    limit = 20,
    ...filters
  } = Toolbox.parseQueryParams<IStockLogFilter>(`?${searchParams.toString()}`);
  const stockLogQuery = StockLogHooks.useGetStockLogs({
    options: { ...filters, page, limit },
  });
  const selectedProductQuery = ProductsHooks.useFindById({
    id: filters.itemType === "product" ? filters.itemId || "" : "",
    config: {
      queryKey: [],
      enabled: filters.itemType === "product" && !!filters.itemId,
    },
  });
  const selectedRawMaterialQuery = RawMaterialsHooks.useFindById({
    id: filters.itemType === "rawMaterial" ? filters.itemId || "" : "",
    config: {
      queryKey: [],
      enabled: filters.itemType === "rawMaterial" && !!filters.itemId,
    },
  });

  const updateQuery = (values: Record<string, string | number | undefined>) => {
    const params = Toolbox.toCleanObject({
      ...Object.fromEntries(searchParams.entries()),
      ...values,
    });
    router.push(
      `${Paths.admin.inventory.stockLog}?${new URLSearchParams(params).toString()}`,
    );
  };

  return (
    <>
      <PageHeader
        title="Stock Log"
        subTitle={<BaseSearch />}
        tags={[
          <Tag key="total">Total: {stockLogQuery.data?.meta?.total || 0}</Tag>,
        ]}
        extra={
          <>
            <BaseFilter
              inline
              showIsActive={false}
              initialValues={Toolbox.toCleanObject(
                Object.fromEntries(searchParams.entries()),
              )}
              filterNames={{
                itemId:
                  filters.itemType === "rawMaterial"
                    ? "Raw Material"
                    : "Product",
              }}
              filterLabels={{
                itemType:
                  filters.itemType === "product"
                    ? "Products"
                    : filters.itemType === "rawMaterial"
                      ? "Raw materials"
                      : "",
                itemId:
                  selectedProductQuery.data?.data?.title ||
                  selectedRawMaterialQuery.data?.data?.title ||
                  "",
              }}
              extra={
                <>
                  <StockLogItemTypeSelect />
                  <StockLogItemSelect />
                  <Form.Item name="sourceType" className="!mb-0">
                    <Select
                      allowClear
                      placeholder="Source"
                      className="w-full"
                      options={sourceTypeOptions}
                    />
                  </Form.Item>
                </>
              }
              onChange={(values) => updateQuery({ ...values, page: 1 })}
            />
            <TablePrintButton title="Stock Log" />
          </>
        }
      />
      <StockLogList
        isLoading={stockLogQuery.isLoading}
        data={stockLogQuery.data?.data ?? []}
        pagination={{
          current: Number(page),
          pageSize: Number(limit),
          total: stockLogQuery.data?.meta?.total,
          showSizeChanger: true,
          pageSizeOptions: ["10", "20", "50", "100"],
          onChange: (nextPage: number, nextLimit: number) =>
            updateQuery({ page: nextPage, limit: nextLimit }),
        }}
      />
    </>
  );
};

export default WithAuthorization(StockLogPage, {
  allowedAccess: [
    Permissions.PRODUCTS_READ,
    Permissions.RAW_MATERIALS_READ,
    Permissions.PRODUCTION_READ,
  ],
});
