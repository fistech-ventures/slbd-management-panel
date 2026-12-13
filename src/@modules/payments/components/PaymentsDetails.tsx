import DetailsBody from "@base/components/DetailsBody";
import AuditDetails from "@base/components/AuditDetails";
import { TId } from "@base/interfaces";
import { Button, Descriptions } from "antd";
import dayjs from "dayjs";
import React from "react";
import { FiExternalLink } from "react-icons/fi";
import { PaymentsHooks } from "../lib/hooks";

interface IProps {
  id: TId;
  /** Opens a referenced sale or purchase in a nested popup. */
  onViewReference?: (resource: string, id: TId) => void;
}

const PaymentsDetails: React.FC<IProps> = ({ id, onViewReference }) => {
  const query = PaymentsHooks.useFindById({
    id,
    config: { queryKey: [], enabled: !!id },
  });
  const payment = query.data?.data;

  const referenceType = payment?.referenceType;
  const referenceId = payment?.referenceId;

  return (
    <DetailsBody isLoading={query.isLoading} error={query.error}>
      <Descriptions
        bordered
        size="small"
        column={{ xs: 1, sm: 2 }}
        items={[
          {
            key: "paymentDate",
            label: "Payment Date",
            children: payment?.paymentDate
              ? dayjs(payment.paymentDate).format("DD/MM/YYYY HH:mm")
              : "N/A",
          },
          {
            key: "amount",
            label: "Amount",
            children: Number(payment?.amount || 0).toFixed(2),
          },
          {
            key: "paymentMethod",
            label: "Payment Method",
            children: payment?.paymentMethod || "N/A",
          },
          {
            key: "entityType",
            label: "Direction",
            children:
              payment?.entityType === "customer"
                ? "Received from party"
                : payment?.entityType === "supplier"
                  ? "Paid to party"
                  : "Employee advance",
          },
          {
            key: "partyName",
            label: "Party Name",
            children: payment?.partyName || "N/A",
          },
          {
            key: "referenceTitle",
            label: "Reference",
            children: (
              <div className="flex items-center gap-2">
                <span>
                  {payment?.referenceTitle || payment?.referenceType || "N/A"}
                </span>
                {!!referenceType && !!referenceId && !!onViewReference && (
                  <Button
                    size="small"
                    type="link"
                    icon={<FiExternalLink />}
                    onClick={() => onViewReference(referenceType, referenceId)}
                  >
                    View {referenceType}
                  </Button>
                )}
              </div>
            ),
          },
          { key: "note", label: "Note", children: payment?.note || "N/A" },
        ]}
      />
      <AuditDetails record={payment} />
    </DetailsBody>
  );
};

export default PaymentsDetails;
