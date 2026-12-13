"use client";

import { IStockLog } from "@modules/stock-log/lib/interfaces";
import { Table, TableColumnsType } from "antd";
import dayjs from "dayjs";

interface IProps {
  isLoading?: boolean;
  data?: IStockLog[];
  pagination?: any;
}

const StockLogList: React.FC<IProps> = ({ isLoading, data, pagination }) => {
  const columns: TableColumnsType<IStockLog> = [
    {
      key: "createdAt",
      dataIndex: "createdAt",
      title: "Date",
      render: (value: Date) => dayjs(value).format("MM/DD/YYYY"),
    },
    {
      key: "itemName",
      title: "Product",
      render: (_, record) => (
        <>
          <div>{record.itemName}</div>
          {record.itemCode && (
            <div className="text-xs text-gray-500">{record.itemCode}</div>
          )}
        </>
      ),
    },
    {
      key: "combinationName",
      title: "Combination",
      render: (_, record) =>
        record.combinationName ||
        (record.itemType === "rawMaterial"
          ? "Raw material stock"
          : "Product stock"),
    },
    {
      key: "sourceType",
      dataIndex: "sourceType",
      title: "Type",
      render: (value: IStockLog["sourceType"]) => value.toUpperCase(),
    },
    {
      key: "referenceNumber",
      dataIndex: "referenceNumber",
      title: "Reference",
      render: (value?: string | null) => value || "—",
    },
    {
      key: "partyName",
      dataIndex: "partyName",
      title: "Party",
      render: (value?: string | null) => value || "—",
    },
    {
      key: "in",
      title: "In",
      render: (_, record) =>
        record.quantityChange > 0
          ? Number(record.quantityChange).toLocaleString()
          : "—",
    },
    {
      key: "out",
      title: "Out",
      render: (_, record) =>
        record.quantityChange < 0
          ? Number(Math.abs(record.quantityChange)).toLocaleString()
          : "—",
    },
    {
      key: "balance",
      dataIndex: "stockAfter",
      title: "Balance",
      render: (value: number) => Number(value).toLocaleString(),
    },
  ];

  return (
    <Table
      rowKey="id"
      loading={isLoading}
      dataSource={data}
      columns={columns}
      pagination={pagination}
      scroll={{ x: true }}
    />
  );
};

export default StockLogList;
