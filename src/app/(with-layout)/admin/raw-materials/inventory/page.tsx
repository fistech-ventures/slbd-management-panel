"use client";

import BaseSearch from "@base/components/BaseSearch";
import BaseFilter from "@base/components/BaseFilter";
import PageHeader from "@base/components/PageHeader";
import TablePrintButton from "@base/components/TablePrintButton";
import { Paths, Permissions } from "@lib/constant";
import { Toolbox } from "@lib/utils";
import WithAuthorization from "@modules/auth/components/WithAuthorization";
import RawMaterialsInventoryList from "@modules/raw-materials/components/RawMaterialsInventoryList";
import { RawMaterialsHooks } from "@modules/raw-materials/lib/hooks";
import { IRawMaterialsFilter } from "@modules/raw-materials/lib/interfaces";
import { Card, Col, Row, Statistic, Tag } from "antd";
import { useRouter, useSearchParams } from "next/navigation";
import React from "react";

const RawMaterialsInventoryPage = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const {
    page = 1,
    limit = 20,
    ...filters
  } = Toolbox.parseQueryParams<IRawMaterialsFilter>(
    `?${searchParams.toString()}`,
  );
  const inventoryQuery = RawMaterialsHooks.useInventory({
    options: { ...filters, page, limit },
  });

  return (
    <>
      <PageHeader
        title="Raw Material Inventory"
        subTitle={<BaseSearch />}
        tags={[
          <Tag key="total">
            Raw materials in stock: {inventoryQuery.data?.meta?.total ?? 0}
          </Tag>,
        ]}
        extra={
          <>
            <BaseFilter
              inline
              initialValues={Toolbox.toCleanObject(
                Object.fromEntries(searchParams.entries()),
              )}
              onChange={(values) => {
                const params = Toolbox.toCleanObject({
                  ...Object.fromEntries(searchParams.entries()),
                  ...values,
                  page: 1,
                });
                router.push(
                  `${Paths.admin.rawMaterials.inventory}?${new URLSearchParams(params).toString()}`,
                );
              }}
            />
            <TablePrintButton title="Raw Material Inventory" />
          </>
        }
      />
      <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
        <Col xs={24} sm={12} lg={8}>
          <Card loading={inventoryQuery.isLoading}>
            <Statistic
              title="Raw material inventory value (at sourcing price)"
              value={inventoryQuery.data?.meta?.summary?.inventoryValue ?? 0}
              precision={2}
            />
          </Card>
        </Col>
      </Row>
      <RawMaterialsInventoryList
        isLoading={inventoryQuery.isLoading}
        data={inventoryQuery.data?.data}
        pagination={{
          current: page,
          pageSize: limit,
          total: inventoryQuery.data?.meta?.total,
          showSizeChanger: true,
          pageSizeOptions: ["10", "20", "50", "100"],
          onChange: (nextPage: number, nextLimit: number) => {
            const params = Toolbox.toCleanObject({
              ...Object.fromEntries(searchParams.entries()),
              page: nextPage,
              limit: nextLimit,
            });
            router.push(
              `${Paths.admin.rawMaterials.inventory}?${new URLSearchParams(params).toString()}`,
            );
          },
        }}
      />
    </>
  );
};

export default WithAuthorization(RawMaterialsInventoryPage, {
  allowedAccess: [Permissions.RAW_MATERIALS_READ],
});
