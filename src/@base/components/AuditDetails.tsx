import { Descriptions } from "antd";
import dayjs from "dayjs";
import React from "react";

interface IAuditActor {
  fullName?: string;
  name?: string;
  username?: string;
  email?: string;
}

interface IAuditRecord {
  createdAt?: string | Date;
  createdBy?: IAuditActor | string | null;
  updatedAt?: string | Date;
  updatedBy?: IAuditActor | string | null;
}

interface IProps {
  record?: unknown;
}

const getActorName = (actor?: IAuditActor | string | null) => {
  if (typeof actor === "string") return actor || "N/A";
  return (
    actor?.fullName || actor?.name || actor?.username || actor?.email || "N/A"
  );
};

const AuditDetails: React.FC<IProps> = ({ record }) => {
  const audit =
    record && typeof record === "object" ? (record as IAuditRecord) : {};

  return (
    <Descriptions
      className="mt-4"
      bordered
      size="small"
      column={{ xs: 1, sm: 2 }}
      items={[
        {
          key: "createdAt",
          label: "Created At",
          children: audit.createdAt
            ? dayjs(audit.createdAt).format("DD/MM/YYYY HH:mm")
            : "N/A",
        },
        {
          key: "createdBy",
          label: "Created By",
          children: getActorName(audit.createdBy),
        },
        {
          key: "updatedAt",
          label: "Updated At",
          children: audit.updatedAt
            ? dayjs(audit.updatedAt).format("DD/MM/YYYY HH:mm")
            : "N/A",
        },
        {
          key: "updatedBy",
          label: "Updated By",
          children: getActorName(audit.updatedBy),
        },
      ]}
    />
  );
};

export default AuditDetails;
