"use client";

import { Toolbox } from "@lib/utils";
import { EmployeesHooks } from "@modules/employees/lib/hooks";
import { PartiesHooks } from "@modules/parties/lib/hooks";
import { ILedgerStatementOptions } from "@modules/ledger/lib/interfaces";
import { Button, DatePicker, Form, Modal, Select } from "antd";
import dayjs from "dayjs";
import React from "react";

interface IProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (options: ILedgerStatementOptions) => void;
  initialValues?: Partial<ILedgerStatementOptions>;
}

const PARTY_LABELS: Record<string, string> = {
  party: "Party",
  employee: "Employee",
};

const LedgerStatementSelector: React.FC<IProps> = ({
  open,
  onClose,
  onSubmit,
  initialValues,
}) => {
  const [form] = Form.useForm();
  const entityType = Form.useWatch("entityType", form);
  const employeesQuery = EmployeesHooks.useFind({
    options: { page: 1, limit: 300 },
  });
  const partiesQuery = PartiesHooks.useFind({
    options: { page: 1, limit: 1000, searchTerm: "" },
  });

  const partyOptions =
    entityType === "party"
      ? partiesQuery.data?.data?.map((party) => ({
          label: `${party.companyName || party.name || party.contactPerson || "Unnamed party"}${
            party.contactNumber ? ` — ${party.contactNumber}` : ""
          }`,
          value: party.id,
        }))
      : entityType === "employee"
        ? employeesQuery.data?.data?.map((employee) => ({
            label: `${employee.name} (${employee.employeeId})`,
            value: employee.id,
          }))
        : [];

  const partyLabel = PARTY_LABELS[entityType] || "Party";

  const handleClose = () => {
    form.resetFields();
    onClose();
  };

  return (
    <Modal
      title="View Statement"
      open={open}
      onCancel={handleClose}
      footer={null}
      destroyOnClose
    >
      <Form
        form={form}
        layout="vertical"
        initialValues={initialValues}
        onFinish={(values) => {
          const range = values.dateRange;
          onSubmit({
            entityType: values.entityType,
            entityId: values.entityId,
            ...(range?.length
              ? {
                  startDate: dayjs(range[0]).format("YYYY-MM-DD"),
                  endDate: dayjs(range[1]).format("YYYY-MM-DD"),
                }
              : {}),
          });
          form.resetFields();
        }}
      >
        <Form.Item
          name="entityType"
          label="Entity type"
          rules={[{ required: true, message: "Select an entity type." }]}
        >
          <Select
            placeholder="Select entity type"
            options={[
              { label: "Party", value: "party" },
              { label: "Employee", value: "employee" },
            ]}
            onChange={() => form.setFieldValue("entityId", undefined)}
          />
        </Form.Item>
        <Form.Item
          name="entityId"
          label={partyLabel}
          rules={[{ required: true, message: "Select a party." }]}
        >
          <Select
            showSearch
            allowClear
            disabled={!entityType}
            placeholder={`Search ${partyLabel.toLowerCase()}s`}
            options={Toolbox.toCleanArray(partyOptions)}
            filterOption={(input, option) =>
              String(option?.label ?? "")
                .toLowerCase()
                .includes(input.toLowerCase())
            }
          />
        </Form.Item>
        <Form.Item name="dateRange" label="Date range">
          <DatePicker.RangePicker className="w-full" format="DD/MM/YYYY" />
        </Form.Item>
        <div className="flex justify-end">
          <Button type="primary" htmlType="submit">
            View Statement
          </Button>
        </div>
      </Form>
    </Modal>
  );
};

export default LedgerStatementSelector;
