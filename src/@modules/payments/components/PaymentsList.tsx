import ConfirmationDialog from "@base/components/ConfirmationDialog";
import RecordDetailsModal from "@base/components/RecordDetailsModal";
import TablePrintButton from "@base/components/TablePrintButton";
import ActionMenu from "@base/components/ActionMenu";
import { getAccess } from "@modules/auth/lib/utils/client";
import { PaymentsHooks } from "@modules/payments/lib/hooks";
import { IPayment } from "@modules/payments/lib/interfaces";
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
import PaymentsForm from "./PaymentsForm";

interface IProps {
  isLoading?: boolean;
  data?: IPayment[];
  pagination?: any;
}

const PaymentsList: React.FC<IProps> = ({ isLoading, data, pagination }) => {
  const [messageApi, messageHolder] = message.useMessage();
  const [form] = Form.useForm();
  const [updateItem, setUpdateItem] = useState<IPayment | null>(null);
  const [detailsId, setDetailsId] = useState<string | null>(null);
  const [deleteItem, setDeleteItem] = useState<IPayment | null>(null);

  const updatePayment = PaymentsHooks.useUpdate({
    config: {
      onSuccess: (response) => {
        if (!response.success) {
          messageApi.error(response.message);
          return;
        }
        setUpdateItem(null);
        form.resetFields();
        messageApi.success(response.message);
      },
      onError: (error) => messageApi.error(error.message || "Unable to update payment"),
    },
  });

  const deletePayment = PaymentsHooks.useDelete({
    config: {
      onSuccess: (response) => {
        if (!response.success) {
          messageApi.error(response.message);
          return;
        }
        setDeleteItem(null);
        messageApi.success(response.message);
      },
      onError: (error) => messageApi.error(error.message || "Unable to delete payment"),
    },
  });

  const columns: TableColumnsType<IPayment> = [
    {
      key: "paymentDate",
      dataIndex: "paymentDate",
      title: "Date",
      render: (date) => (date ? dayjs(date).format("DD/MM/YYYY HH:mm") : "N/A"),
    },
    {
      key: "entityType",
      dataIndex: "entityType",
      title: "Direction",
      render: (type) => (
        <Tag color={type === "customer" ? "blue" : type === "employee" ? "green" : "orange"}>
          {type === "customer"
            ? "Received from party"
            : type === "employee"
              ? "Employee advance"
              : "Paid to party"}
        </Tag>
      ),
    },
    {
      key: "amount",
      dataIndex: "amount",
      title: "Amount",
      render: (amount) => (amount != null ? Number(amount).toFixed(2) : "N/A"),
    },
    {
      key: "paymentMethod",
      dataIndex: "paymentMethod",
      title: "Payment Method",
      render: (method) => method || "N/A",
    },
    {
      key: "referenceType",
      dataIndex: "referenceType",
      title: "Reference Type",
      render: (type) => type || "N/A",
    },
    {
      key: "referenceTitle",
      dataIndex: "referenceTitle",
      title: "Reference",
      render: (title, payment) => title || payment.referenceId || "N/A",
    },
    {
      key: "partyName",
      dataIndex: "partyName",
      title: "Party Name",
      render: (name) => name || "N/A",
    },
    {
      key: "note",
      dataIndex: "note",
      title: "Note",
      render: (note) => note || "N/A",
    },
    {
      key: "action",
      title: "Action",
      align: "center",
      render: (_, payment) => (
        <ActionMenu
          content={
            <div className="flex flex-col gap-1">
              <Button
                title="View details"
                icon={<AiOutlineEye />}
                onClick={() =>
                  getAccess(["payments:read"], () =>
                    setDetailsId(String(payment.id)),
                  )
                }
              />
              <Button
                title="Edit payment"
                icon={<AiFillEdit />}
                onClick={() =>
                  getAccess(["payments:update"], () => {
                    form.resetFields();
                    setUpdateItem(payment);
                  })
                }
              />
              <Button
                title="Delete payment"
                danger
                icon={<AiFillDelete />}
                onClick={() =>
                  getAccess(["payments:delete"], () => setDeleteItem(payment))
                }
              />
            </div>
          }
        />
      ),
    },
  ];

  return (
    <>
      {messageHolder}
      <div className="mb-2 flex justify-end">
        <TablePrintButton title="Payments" placement="filter" />
      </div>
      <div id="payments-table">
        <Table
          rowKey="id"
          loading={isLoading}
          dataSource={data}
          columns={columns}
          pagination={pagination}
          scroll={{ x: true }}
        />
      </div>
      <Drawer
        width={640}
        title={`Edit Payment${updateItem?.paymentDate ? ` - ${dayjs(updateItem.paymentDate).format("YYYY-MM-DD")}` : ""}`}
        open={!!updateItem}
        onClose={() => setUpdateItem(null)}
        destroyOnClose
      >
        {updateItem && (
          <PaymentsForm
            key={updateItem.id}
            form={form}
            initialValues={updateItem}
            isLoading={updatePayment.isPending}
            onFinish={(values) =>
              updatePayment.mutate({ id: updateItem.id, data: values })
            }
          />
        )}
      </Drawer>
      <RecordDetailsModal
        open={!!detailsId}
        onClose={() => setDetailsId(null)}
        resource="payment"
        id={detailsId || undefined}
      />
      <ConfirmationDialog
        open={!!deleteItem}
        title="Delete Payment"
        content={
          deleteItem
            ? `Are you sure you want to delete this payment of ${Number(deleteItem.amount || 0).toFixed(2)}?`
            : ""
        }
        onConfirm={() => deleteItem && deletePayment.mutate(deleteItem.id)}
        onCancel={() => setDeleteItem(null)}
      />
    </>
  );
};

export default PaymentsList;
