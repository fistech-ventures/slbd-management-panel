"use client";

import { Tag } from "antd";
import React from "react";

const LABELS: Record<string, string> = {
  totalAmount: "Subtotal",
  subTotal: "Subtotal",
  discount: "Discount",
  grandTotal: "Grand total",
  paidAmount: "Paid",
  dueAmount: "Due",
  totalPurchaseAmount: "Purchase total",
  amount: "Amount",
  amountSpent: "Amount spent",
  totalProductionCost: "Production cost",
  revenue: "Revenue",
  totalCost: "Cost",
  profit: "Profit",
};

interface IProps {
  summary?: Record<string, number>;
}

const FilteredAmountSummary: React.FC<IProps> = ({ summary }) => {
  if (!summary) return null;

  return Object.entries(summary).map(([field, amount]) => (
    <Tag key={field}>
      {LABELS[field] || field}: {Number(amount || 0).toFixed(2)}
    </Tag>
  ));
};

export default FilteredAmountSummary;
