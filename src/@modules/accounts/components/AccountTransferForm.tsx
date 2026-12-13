"use client";

import { ENUM_PAYMENT_METHODS, Permissions } from "@lib/constant";
import { getAccess } from "@modules/auth/lib/utils/client";
import { AccountsHooks } from "@modules/accounts/lib/hooks";
import { IAccountTransferCreate } from "@modules/accounts/lib/interfaces";
import {
  Button,
  DatePicker,
  Form,
  FormInstance,
  Input,
  InputNumber,
  Modal,
  Select,
  message,
} from "antd";
import dayjs from "dayjs";
import React, { useState } from "react";

interface IAccountTransferFieldsProps {
  form: FormInstance;
  initialValues?: Omit<Partial<IAccountTransferCreate>, "transactionDate"> & {
    transactionDate?: dayjs.ConfigType;
  };
  isLoading: boolean;
  onFinish: (
    values: Omit<IAccountTransferCreate, "transactionDate"> & {
      transactionDate: dayjs.Dayjs;
    },
  ) => void;
  onCancel: () => void;
  submitLabel?: string;
}

export const AccountTransferFields: React.FC<IAccountTransferFieldsProps> = ({
  form,
  initialValues,
  isLoading,
  onFinish,
  onCancel,
  submitLabel = "Transfer",
}) => (
  <Form
    form={form}
    layout="vertical"
    initialValues={{ transactionDate: dayjs(), ...initialValues }}
    onFinish={onFinish}
  >
    <Form.Item
      name="transactionDate"
      label="Date"
      rules={[{ required: true, message: "Date is required" }]}
    >
      <DatePicker className="w-full" />
    </Form.Item>
    <Form.Item
      name="fromPaymentMethod"
      label="From Account"
      rules={[{ required: true, message: "Select a source account" }]}
    >
      <Select
        placeholder="Source account"
        options={ENUM_PAYMENT_METHODS.map((method) => ({
          label: method,
          value: method,
        }))}
      />
    </Form.Item>
    <Form.Item
      name="toPaymentMethod"
      label="To Account"
      rules={[
        { required: true, message: "Select a destination account" },
        ({ getFieldValue }) => ({
          validator(_, value) {
            if (!value || value !== getFieldValue("fromPaymentMethod")) {
              return Promise.resolve();
            }
            return Promise.reject(
              new Error("Choose a different destination account"),
            );
          },
        }),
      ]}
    >
      <Select
        placeholder="Destination account"
        options={ENUM_PAYMENT_METHODS.map((method) => ({
          label: method,
          value: method,
        }))}
      />
    </Form.Item>
    <Form.Item
      name="amount"
      label="Amount"
      rules={[{ required: true, message: "Amount is required" }]}
    >
      <InputNumber className="w-full!" min={0.01} precision={2} />
    </Form.Item>
    <Form.Item name="description" label="Description">
      <Input.TextArea rows={2} maxLength={500} />
    </Form.Item>
    <div className="flex justify-end gap-2">
      <Button onClick={onCancel}>Cancel</Button>
      <Button type="primary" htmlType="submit" loading={isLoading}>
        {submitLabel}
      </Button>
    </div>
  </Form>
);

const AccountTransferForm: React.FC = () => {
  const [open, setOpen] = useState(false);
  const [form] = Form.useForm();
  const [messageApi, messageHolder] = message.useMessage();
  const transferMutation = AccountsHooks.useCreateTransfer();

  const submitTransfer = (
    values: Omit<IAccountTransferCreate, "transactionDate"> & {
      transactionDate: dayjs.Dayjs;
    },
  ) => {
    transferMutation.mutate(
      {
        ...values,
        transactionDate: values.transactionDate.format("YYYY-MM-DD"),
        amount: Number(values.amount),
      },
      {
        onSuccess: () => {
          messageApi.success("Account transfer recorded");
          form.resetFields();
          setOpen(false);
        },
        onError: (error) =>
          messageApi.error(
            error.message || "Unable to record account transfer",
          ),
      },
    );
  };

  return (
    <>
      {messageHolder}
      <Button
        type="primary"
        onClick={() =>
          getAccess([Permissions.ACCOUNTS_TRANSFER], () => setOpen(true))
        }
      >
        Transfer Funds
      </Button>
      <Modal
        title="Transfer Funds Between Accounts"
        open={open}
        onCancel={() => {
          setOpen(false);
          form.resetFields();
        }}
        footer={null}
        destroyOnClose
      >
        <AccountTransferFields
          form={form}
          isLoading={transferMutation.isPending}
          onFinish={submitTransfer}
          onCancel={() => {
            setOpen(false);
            form.resetFields();
          }}
        />
      </Modal>
    </>
  );
};

export default AccountTransferForm;
