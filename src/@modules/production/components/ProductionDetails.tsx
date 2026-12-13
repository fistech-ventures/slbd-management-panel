import DetailsBody from "@base/components/DetailsBody";
import AuditDetails from "@base/components/AuditDetails";
import { TId } from "@base/interfaces";
import { Card, Descriptions, Table, Tag } from "antd";
import React from "react";
import { ProductionHooks } from "../lib/hooks";
import { IProductionProduct, IProductionRawMaterial } from "../lib/interfaces";

interface IProps {
  id: TId;
}

const ProductionDetails: React.FC<IProps> = ({ id }) => {
  const query = ProductionHooks.useFindById({
    id,
    config: { queryKey: [], enabled: !!id },
  });
  const production = query.data?.data;
  const producedItems = production?.producedProducts?.length
    ? production.producedProducts.map((item) => ({
        ...item,
        usedRawMaterials:
          item.usedRawMaterials ??
          (production.producedProducts?.length === 1
            ? production.usedRawMaterials
            : []),
      }))
    : production?.product
      ? [
          {
            productId: production.productId,
            title: production.product.title,
            productCode: production.product.productCode,
            quantity: production.quantity,
            allocatedCost: production.totalProductionCost,
            usedRawMaterials: production.usedRawMaterials,
          },
        ]
      : [];

  return (
    <DetailsBody isLoading={query.isLoading} error={query.error}>
      <Descriptions
        bordered
        size="small"
        column={{ xs: 1, sm: 2 }}
        items={[
          {
            key: "product",
            label: "Finished Product",
            children: production?.product?.title || "N/A",
          },
          {
            key: "productCode",
            label: "Product Code",
            children: production?.product?.productCode || "N/A",
          },
          {
            key: "status",
            label: "Status",
            children: (
              <Tag color={production?.status === "pending" ? "gold" : "green"}>
                {production?.status === "pending" ? "Pending" : "Approved"}
              </Tag>
            ),
          },
          {
            key: "type",
            label: "Type",
            children: production?.isNewProduct
              ? "New product"
              : "Existing product",
          },
          {
            key: "quantity",
            label: "Quantity Produced",
            children: production?.quantity ?? 0,
          },
          {
            key: "otherCost",
            label: "Other Cost",
            children: Number(production?.otherCost ?? 0).toFixed(2),
          },
          {
            key: "totalProductionCost",
            label: "Production Cost",
            children: Number(production?.totalProductionCost ?? 0).toFixed(2),
          },
          {
            key: "productionCostPerUnit",
            label: "Cost per Unit",
            children: Number(production?.productionCostPerUnit ?? 0).toFixed(2),
          },
        ]}
      />
      <AuditDetails record={production} />
      <h3 className="mt-6 mb-2 font-semibold">Products produced</h3>
      <Table<IProductionProduct>
        size="small"
        rowKey={(item) =>
          `${item.productId}-${item.skuId ?? item.productVariantOptionId ?? "standard"}`
        }
        dataSource={producedItems}
        pagination={false}
        scroll={{ x: true }}
        columns={[
          { title: "Product", dataIndex: "title" },
          {
            title: "Combination",
            dataIndex: "combinationTitle",
            render: (value) => value || "Standard",
          },
          {
            title: "Code",
            dataIndex: "productCode",
            render: (value) => value || "N/A",
          },
          {
            title: "Quantity",
            dataIndex: "quantity",
            render: (value, item) => `${value} ${item.unit ?? ""}`.trim(),
          },
          {
            title: "Allocated Cost",
            dataIndex: "allocatedCost",
            render: (value) => Number(value ?? 0).toFixed(2),
          },
        ]}
      />
      <h3 className="mt-6 mb-2 font-semibold">
        Material recipes by produced item
      </h3>
      <div className="flex flex-col gap-3">
        {producedItems.map((item) => (
          <Card
            key={`${item.productId}-${item.skuId ?? item.productVariantOptionId ?? "standard"}`}
            size="small"
            title={`${item.title}${item.combinationTitle ? ` / ${item.combinationTitle}` : ""}`}
            extra={`${item.quantity} ${item.unit ?? ""}`.trim()}
          >
            <Table<IProductionRawMaterial>
              size="small"
              rowKey={(material) =>
                `${material.rawMaterialId}-${material.rawMaterialCombinationId ?? "standard"}`
              }
              dataSource={item.usedRawMaterials ?? []}
              pagination={false}
              scroll={{ x: true }}
              locale={{
                emptyText: "No material recipe recorded for this item",
              }}
              columns={[
                { title: "Material", dataIndex: "title" },
                {
                  title: "Combination",
                  dataIndex: "combinationTitle",
                  render: (value) => value || "Standard",
                },
                { title: "Quantity", dataIndex: "quantity" },
                {
                  title: "Unit",
                  dataIndex: "unit",
                  render: (value) => value || "N/A",
                },
                {
                  title: "Sourcing Price",
                  dataIndex: "sourcingPrice",
                  render: (value) => Number(value ?? 0).toFixed(2),
                },
                {
                  title: "Total Cost",
                  dataIndex: "totalCost",
                  render: (value) => Number(value ?? 0).toFixed(2),
                },
              ]}
            />
          </Card>
        ))}
      </div>
    </DetailsBody>
  );
};

export default ProductionDetails;
