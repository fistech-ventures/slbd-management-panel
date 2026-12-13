import DetailsBody from "@base/components/DetailsBody";
import AuditDetails from "@base/components/AuditDetails";
import { TId } from "@base/interfaces";
import { Descriptions, Divider, Table, TableColumnsType } from "antd";
import dayjs from "dayjs";
import React from "react";
import { SalesHooks } from "../lib/hooks";
import { ISaleItem } from "../lib/interfaces";

interface IProps {
  id: TId;
}

const itemColumns: TableColumnsType<ISaleItem> = [
  {
    key: "product",
    title: "Product",
    render: (_, item) =>
      item?.product?.title ||
      item?.rawMaterial?.title ||
      item?.description ||
      "N/A",
  },
  {
    key: "productCode",
    title: "Code",
    render: (_, item) =>
      item?.sku?.productCode ||
      item?.rawMaterialCombination?.code ||
      item?.variant?.sku ||
      item?.productCode ||
      item?.product?.productCode ||
      item?.rawMaterialId ||
      "N/A",
  },
  {
    key: "variant",
    title: "Combination",
    render: (_, item) => {
      if (item?.rawMaterialCombination) {
        return (
          item.rawMaterialCombination.title ||
          item.rawMaterialCombination.code ||
          "N/A"
        );
      }

      if (item?.sku?.values?.length) {
        const values = item.sku.values
          .map((value) =>
            [value.variant?.title, value.variantOption?.title]
              .filter(Boolean)
              .join(": "),
          )
          .filter(Boolean);
        if (values.length) return values.join(" / ");
      }

      if (item?.variant) {
        const variantName = [
          item.variant.variant?.title,
          item.variant.variantOption?.title,
        ]
          .filter(Boolean)
          .join(" / ");
        if (variantName) return variantName;
        if (item.variant.sku) return item.variant.sku;
      }

      return item?.sku?.name || item?.sku?.productCode || "N/A";
    },
  },
  {
    key: "quantity",
    dataIndex: "quantity",
    title: "Quantity",
    render: (quantity) => quantity ?? 0,
  },
  {
    key: "sellingPrice",
    dataIndex: "sellingPrice",
    title: "Selling Price",
    render: (sellingPrice) =>
      sellingPrice != null ? Number(sellingPrice).toFixed(2) : "N/A",
  },
  {
    key: "totalPrice",
    title: "Total Price",
    render: (_, item) =>
      (item?.totalPrice != null
        ? Number(item.totalPrice)
        : Number(item?.quantity || 0) * Number(item?.sellingPrice || 0)
      ).toFixed(2),
  },
];

const SalesDetails: React.FC<IProps> = ({ id }) => {
  const query = SalesHooks.useFindById({
    id,
    config: { queryKey: [], enabled: !!id },
  });
  const sale = query.data?.data;

  return (
    <DetailsBody isLoading={query.isLoading} error={query.error}>
      <Descriptions
        bordered
        size="small"
        column={{ xs: 1, sm: 2 }}
        items={[
          {
            key: "date",
            label: "Date",
            children: sale?.date
              ? dayjs(sale.date).format("DD/MM/YYYY HH:mm")
              : "N/A",
          },
          {
            key: "invoiceNo",
            label: "Invoice No",
            children: sale?.invoiceNo || "N/A",
          },
          {
            key: "poNumber",
            label: "PO Number",
            children: sale?.poNumber || "N/A",
          },
          {
            key: "note",
            label: "Note",
            span: 2,
            children: sale?.note || "N/A",
          },
          {
            key: "customer",
            label: "Party",
            children:
              sale?.customer?.companyName || sale?.customer?.name || "N/A",
          },
          {
            key: "customerContact",
            label: "Customer Contact",
            children: sale?.customer?.contactNumber || "N/A",
          },
          {
            key: "customerType",
            label: "Product Pricing",
            children: sale?.customer?.customerType || "N/A",
          },
          {
            key: "totalAmount",
            label: "Total Amount",
            children: Number(sale?.totalAmount || 0).toFixed(2),
          },
          {
            key: "discount",
            label: "Discount",
            children: Number(sale?.discount || 0).toFixed(2),
          },
          {
            key: "vatAmount",
            label: "VAT (10%)",
            children: sale?.vatEnabled
              ? Number(sale.vatAmount || 0).toFixed(2)
              : "Not applied",
          },
          {
            key: "aitAmount",
            label: "AIT (5%, company deduction)",
            children: sale?.aitEnabled
              ? Number(sale.aitAmount || 0).toFixed(2)
              : "Not applied",
          },
          {
            key: "grandTotal",
            label: "Grand Total",
            children: Number(sale?.grandTotal || 0).toFixed(2),
          },
          {
            key: "paidAmount",
            label: "Paid Amount",
            children: Number(sale?.paidAmount || 0).toFixed(2),
          },
          {
            key: "dueAmount",
            label: "Due Amount",
            children: Number(sale?.dueAmount || 0).toFixed(2),
          },
          {
            key: "paymentMethod",
            label: "Payment Method",
            children: sale?.paymentMethod || "N/A",
          },
          {
            key: "soldBy",
            label: "Sold By",
            children: sale?.soldBy?.name || "N/A",
          },
        ]}
      />
      <AuditDetails record={sale} />
      <Divider orientation="left" plain>
        Items ({sale?.items?.length ?? 0})
      </Divider>
      <Table<ISaleItem>
        size="small"
        rowKey={(item) => String(item?.id ?? item?.productId)}
        dataSource={sale?.items ?? []}
        columns={itemColumns}
        pagination={false}
        scroll={{ x: true }}
      />
    </DetailsBody>
  );
};

export default SalesDetails;
