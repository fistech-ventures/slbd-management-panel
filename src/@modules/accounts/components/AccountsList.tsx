import ConfirmationDialog from "@base/components/ConfirmationDialog";
import RecordDetailsModal from "@base/components/RecordDetailsModal";
import { Permissions } from "@lib/constant";
import ActionMenu from "@base/components/ActionMenu";
import {
  IAccountTransaction,
  IAccountTransfer,
} from "@modules/accounts/lib/interfaces";
import { getAccess } from "@modules/auth/lib/utils/client";
import { AccountsHooks } from "@modules/accounts/lib/hooks";
import { AccountTransferFields } from "@modules/accounts/components/AccountTransferForm";
import {
  Button,
  Drawer,
  Form,
  message,
  Table,
  TableColumnsType,
  Tag,
} from "antd";
import dayjs from "dayjs";
import React, { useState } from "react";
import { AiFillDelete, AiFillEdit, AiOutlineEye } from "react-icons/ai";

interface IProps {
  isLoading?: boolean;
  data?: IAccountTransaction[];
  pagination?: any;
}

const AccountsList: React.FC<IProps> = ({ isLoading, data, pagination }) => {
  const [messageApi, messageHolder] = message.useMessage();
  const [form] = Form.useForm();
  const [detailsRef, setDetailsRef] = useState<{
    resource: string;
    id: string;
  } | null>(null);
  const [updateTransfer, setUpdateTransfer] = useState<IAccountTransfer | null>(
    null,
  );
  const [deleteTransfer, setDeleteTransfer] = useState<IAccountTransfer | null>(
    null,
  );
  const updateTransferMutation = AccountsHooks.useUpdateTransfer({
    config: {
      onSuccess: () => {
        setUpdateTransfer(null);
        form.resetFields();
        messageApi.success("Account transfer updated");
      },
      onError: (error) =>
        messageApi.error(error.message || "Unable to update account transfer"),
    },
  });
  const deleteTransferMutation = AccountsHooks.useDeleteTransfer({
    config: {
      onSuccess: () => {
        setDeleteTransfer(null);
        messageApi.success("Account transfer deleted");
      },
      onError: (error) =>
        messageApi.error(error.message || "Unable to delete account transfer"),
    },
  });

  const dataSource = data?.map((transaction) => ({
    key: transaction?.id,
    id: transaction?.id,
    transactionDate: transaction?.transactionDate,
    transactionType: transaction?.transactionType,
    paymentMethod: transaction?.paymentMethod,
    amount: transaction?.amount,
    balance: transaction?.balance,
    referenceType: transaction?.referenceType,
    referenceId: transaction?.referenceId,
    description: transaction?.description,
    entityType: transaction?.entityType,
    partyName: transaction?.partyName,
    referenceTitle: transaction?.referenceTitle,
    transfer: transaction?.transfer,
  }));

  const columns: TableColumnsType<(typeof dataSource)[number]> = [
    {
      key: "transactionDate",
      dataIndex: "transactionDate",
      title: "Date",
      render: (date) => (date ? dayjs(date).format("DD/MM/YYYY HH:mm") : "N/A"),
    },
    {
      key: "transactionType",
      dataIndex: "transactionType",
      title: "Type",
      render: (type) => (
        <Tag
          color={
            type === "employeeExpense"
              ? "orange"
              : type === "cashIn"
                ? "green"
                : "red"
          }
        >
          {type === "employeeExpense"
            ? "Employee Expense"
            : type === "cashIn"
              ? "Cash In"
              : "Cash Out"}
        </Tag>
      ),
    },
    {
      key: "paymentMethod",
      dataIndex: "paymentMethod",
      title: "Payment Method",
      render: (method) =>
        method?.charAt(0).toUpperCase() + method?.slice(1) || "N/A",
    },
    {
      key: "amount",
      dataIndex: "amount",
      title: "Amount",
      render: (amount) => (amount != null ? Number(amount).toFixed(2) : "N/A"),
    },
    {
      key: "balance",
      dataIndex: "balance",
      title: "Balance",
      render: (balance) =>
        balance != null ? Number(balance).toFixed(2) : "N/A",
    },
    {
      key: "reference",
      dataIndex: "referenceTitle",
      title: "Reference",
      render: (title, record) =>
        title ||
        record.referenceType?.charAt(0).toUpperCase() +
          record.referenceType?.slice(1) ||
        "N/A",
    },
    {
      key: "partyName",
      dataIndex: "partyName",
      title: "Party Name",
      render: (name, record) =>
        name ||
        (record.entityType
          ? record.entityType.charAt(0).toUpperCase() +
            record.entityType.slice(1)
          : "N/A"),
    },
    {
      key: "entityType",
      dataIndex: "entityType",
      title: "Entity Type",
      render: (type) =>
        type === "customer" || type === "supplier"
          ? "Party"
          : type?.charAt(0).toUpperCase() + type?.slice(1) || "N/A",
    },
    {
      key: "description",
      dataIndex: "description",
      title: "Description",
      render: (desc) => desc || "N/A",
    },
    {
      key: "action",
      dataIndex: "referenceId",
      title: "Action",
      align: "center",
      render: (referenceId, record) => {
        if (record.referenceType === "transfer") {
          if (record.transactionType !== "cashOut" || !record.transfer) {
            return "N/A";
          }

          return (
            <ActionMenu
              content={
                <div className="flex flex-col gap-1">
                  <Button
                    title="Edit fund transfer"
                    icon={<AiFillEdit />}
                    onClick={() =>
                      getAccess([Permissions.ACCOUNTS_TRANSFER], () =>
                        setUpdateTransfer(record.transfer),
                      )
                    }
                  />
                  <Button
                    title="Delete fund transfer"
                    danger
                    icon={<AiFillDelete />}
                    onClick={() =>
                      getAccess([Permissions.ACCOUNTS_TRANSFER], () =>
                        setDeleteTransfer(record.transfer),
                      )
                    }
                  />
                </div>
              }
            />
          );
        }

        if (
          !record?.referenceType ||
          record.referenceType === "openingBalance" ||
          !referenceId
        ) {
          return "N/A";
        }

        return (
          <ActionMenu
            content={
              <Button
                title="View details"
                icon={<AiOutlineEye />}
                onClick={() => {
                  getAccess([Permissions.ACCOUNTS_READ], () => {
                    setDetailsRef({
                      resource: record.referenceType,
                      id: String(referenceId),
                    });
                  });
                }}
              />
            }
          />
        );
      },
    },
  ];

  return (
    <React.Fragment>
      {messageHolder}
      <Table
        loading={isLoading}
        dataSource={dataSource}
        columns={columns}
        pagination={pagination}
        scroll={{ x: true }}
      />
      <Drawer
        width={520}
        title="Edit Fund Transfer"
        open={!!updateTransfer}
        onClose={() => {
          setUpdateTransfer(null);
          form.resetFields();
        }}
        destroyOnClose
      >
        {updateTransfer && (
          <AccountTransferFields
            key={updateTransfer.id}
            form={form}
            initialValues={{
              transactionDate: dayjs(updateTransfer.transactionDate),
              fromPaymentMethod: updateTransfer.fromPaymentMethod,
              toPaymentMethod: updateTransfer.toPaymentMethod,
              amount: Number(updateTransfer.amount),
              description: updateTransfer.description,
            }}
            isLoading={updateTransferMutation.isPending}
            submitLabel="Save transfer"
            onFinish={(values) =>
              updateTransferMutation.mutate({
                id: updateTransfer.id,
                data: {
                  ...values,
                  transactionDate: values.transactionDate.format("YYYY-MM-DD"),
                  amount: Number(values.amount),
                },
              })
            }
            onCancel={() => {
              setUpdateTransfer(null);
              form.resetFields();
            }}
          />
        )}
      </Drawer>
      <ConfirmationDialog
        open={!!deleteTransfer}
        title="Delete Fund Transfer"
        content={
          deleteTransfer
            ? `Are you sure you want to delete this transfer of ${Number(deleteTransfer.amount || 0).toFixed(2)}?`
            : ""
        }
        onConfirm={() =>
          deleteTransfer && deleteTransferMutation.mutate(deleteTransfer.id)
        }
        onCancel={() => setDeleteTransfer(null)}
      />
      <RecordDetailsModal
        open={!!detailsRef?.id}
        onClose={() => setDetailsRef(null)}
        resource={detailsRef?.resource}
        id={detailsRef?.id}
      />
    </React.Fragment>
  );
};

export default AccountsList;
