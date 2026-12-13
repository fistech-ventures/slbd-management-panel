import DetailsBody from "@base/components/DetailsBody";
import AuditDetails from "@base/components/AuditDetails";
import { TId } from "@base/interfaces";
import { Button, Descriptions, Tag } from "antd";
import dayjs from "dayjs";
import React from "react";
import { FiExternalLink } from "react-icons/fi";
import { LedgerHooks } from "../lib/hooks";

interface IProps {
  id: TId;
  /** Opens the referenced record (sale/purchase/expense/payment) in a nested popup. */
  onViewReference?: (resource: string, id: TId) => void;
}

const LedgerDetails: React.FC<IProps> = ({ id, onViewReference }) => {
  const query = LedgerHooks.useFindById({
    id,
    config: { queryKey: [], enabled: !!id },
  });
  const ledger = query.data?.data;

  return (
    <DetailsBody isLoading={query.isLoading} error={query.error}>
      <Descriptions
        bordered
        size="small"
        column={{ xs: 1, sm: 2 }}
        items={[
          {
            key: "transactionDate",
            label: "Transaction Date",
            children: ledger?.transactionDate
              ? dayjs(ledger.transactionDate).format("DD/MM/YYYY HH:mm")
              : "N/A",
          },
          {
            key: "entityType",
            label: "Entity Type",
            children: ledger?.entityType ? (
              <Tag
                color={ledger.entityType === "employee" ? "green" : "purple"}
              >
                {ledger.entityType === "customer" ||
                ledger.entityType === "supplier"
                  ? "Party"
                  : ledger.entityType}
              </Tag>
            ) : (
              "N/A"
            ),
          },
          {
            key: "type",
            label: "Type",
            children: ledger?.type ? (
              <Tag color={ledger.type === "paid" ? "green" : "orange"}>
                {ledger.type}
              </Tag>
            ) : (
              "N/A"
            ),
          },
          {
            key: "partyName",
            label: "Party Name",
            children: ledger?.partyName || "N/A",
          },
          {
            key: "amount",
            label: "Amount",
            children: Number(ledger?.amount || 0).toFixed(2),
          },
          {
            key: "referenceTitle",
            label: "Reference",
            children: (
              <div className="flex items-center gap-2">
                <span>
                  {ledger?.referenceTitle || ledger?.referenceType || "N/A"}
                </span>
                {!!ledger?.referenceType &&
                  !!ledger?.referenceId &&
                  !!onViewReference && (
                    <Button
                      size="small"
                      type="link"
                      icon={<FiExternalLink />}
                      onClick={() =>
                        onViewReference(
                          ledger.referenceType,
                          ledger.referenceId,
                        )
                      }
                    >
                      View {ledger.referenceType}
                    </Button>
                  )}
              </div>
            ),
          },
          {
            key: "description",
            label: "Description",
            span: 2,
            children: ledger?.description || "N/A",
          },
        ]}
      />
      <AuditDetails record={ledger} />
    </DetailsBody>
  );
};

export default LedgerDetails;
