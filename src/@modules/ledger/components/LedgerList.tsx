import ConfirmationDialog from "@base/components/ConfirmationDialog";
import ActionMenu from "@base/components/ActionMenu";
import RecordDetailsModal from "@base/components/RecordDetailsModal";
import { getAccess } from "@modules/auth/lib/utils/client";
import dayjs from "dayjs";
import type { PaginationProps, TableColumnsType } from "antd";
import { Button, Drawer, Form, Table, Tag, message } from "antd";
import React, { useState } from "react";
import { AiFillEdit, AiFillDelete, AiOutlineEye } from "react-icons/ai";
import { LedgerHooks } from "../lib/hooks";
import { ILedger } from "../lib/interfaces";
import LedgerForm from "./LedgerForm";

interface IProps {
  isLoading: boolean;
  data: ILedger[];
  pagination: PaginationProps;
}

const LedgerList: React.FC<IProps> = ({ isLoading, data, pagination }) => {
  const [messageApi, messageHolder] = message.useMessage();
  const [formInstance] = Form.useForm();
  const [updateItem, setUpdateItem] = useState<ILedger>(null);
  const [detailsItem, setDetailsItem] = useState<ILedger>(null);
  const [confirmationDialog, setConfirmationDialog] = useState<{
    open: boolean;
    title: string;
    content: string;
    onConfirm: () => void;
  }>({ open: false, title: "", content: "", onConfirm: () => {} });

  const ledgerUpdateFn = LedgerHooks.useUpdate({
    config: {
      onSuccess: (res) => {
        if (!res.success) {
          messageApi.error(res.message);
          return;
        }

        setUpdateItem(null);
        messageApi.success(res.message);
      },
    },
  });

  const ledgerDeleteFn = LedgerHooks.useDelete({
    config: {
      onSuccess: (res) => {
        if (!res.success) {
          messageApi.error(res.message);
          return;
        }
        messageApi.success(res.message);
      },
    },
  });

  const dataSource = data?.map((elem) => ({
    key: elem?.id,
    id: elem?.id,
    transactionDate: elem?.transactionDate,
    entityType: elem?.entityType,
    partyName: elem?.partyName,
    type: elem?.type,
    amount: elem?.amount,
    description: elem?.description,
    referenceType: elem?.referenceType,
    referenceTitle: elem?.referenceTitle,
    createdAt: elem?.createdAt,
  }));

  const columns: TableColumnsType<(typeof dataSource)[number]> = [
    {
      key: "transactionDate",
      dataIndex: "transactionDate",
      title: "Date",
      render: (date) => (date ? dayjs(date).format("DD/MM/YYYY HH:mm") : "N/A"),
    },
    {
      key: "entityType",
      dataIndex: "entityType",
      title: "Entity",
      render: (entityType) => (
        <Tag
          color={
            entityType === "supplier"
              ? "geekblue"
              : entityType === "employee"
                ? "green"
                : "purple"
          }
        >
          {entityType === "customer" || entityType === "supplier"
            ? "Party"
            : entityType}
        </Tag>
      ),
    },
    {
      key: "partyName",
      dataIndex: "partyName",
      title: "Party Name",
      render: (name) => name || "—",
    },
    {
      key: "type",
      dataIndex: "type",
      title: "Type",
      render: (type) => (
        <Tag color={type === "paid" || type === "advance" ? "green" : "orange"}>
          {type}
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
      key: "description",
      dataIndex: "description",
      title: "Description",
      render: (description) => description || "N/A",
    },
    {
      key: "referenceTitle",
      dataIndex: "referenceTitle",
      title: "Reference",
      render: (title, record) =>
        title ||
        (record.referenceType
          ? record.referenceType.charAt(0).toUpperCase() +
            record.referenceType.slice(1)
          : "N/A"),
    },
    {
      key: "id",
      dataIndex: "id",
      title: "Action",
      align: "center",
      render: (id) => {
        const item = data?.find((item) => item.id === id);
        return (
          <ActionMenu
            content={
              <div className="flex flex-col gap-1">
                <Button
                  title="View details"
                  onClick={() => {
                    getAccess(["ledger:read"], () => {
                      setDetailsItem(item);
                    });
                  }}
                >
                  <AiOutlineEye />
                </Button>
                <Button
                  title="Edit ledger entry"
                  onClick={() => {
                    getAccess(["ledger:update"], () => {
                      formInstance.resetFields();
                      setUpdateItem(item);
                    });
                  }}
                >
                  <AiFillEdit />
                </Button>
                <Button
                  title="Delete ledger entry"
                  danger
                  onClick={() => {
                    getAccess(["ledger:delete"], () => {
                      setConfirmationDialog({
                        open: true,
                        title: "Delete Ledger Entry",
                        content:
                          "Are you sure you want to delete this ledger entry?",
                        onConfirm: () => {
                          ledgerDeleteFn.mutate(item.id);
                          setConfirmationDialog({
                            open: false,
                            title: "",
                            content: "",
                            onConfirm: () => {},
                          });
                        },
                      });
                    });
                  }}
                >
                  <AiFillDelete />
                </Button>
              </div>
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
        width={640}
        title={`Update Ledger Entry - ${updateItem?.type}`}
        open={!!updateItem?.id}
        onClose={() => setUpdateItem(null)}
      >
        <LedgerForm
          key={updateItem?.id}
          formType="update"
          form={formInstance}
          initialValues={updateItem}
          isLoading={ledgerUpdateFn.isPending}
          onFinish={(values) =>
            ledgerUpdateFn.mutate({
              id: updateItem?.id,
              data: values,
            })
          }
        />
      </Drawer>
      <RecordDetailsModal
        open={!!detailsItem?.id}
        onClose={() => setDetailsItem(null)}
        resource="ledger"
        id={detailsItem?.id}
        title={`Ledger Entry Details - ${detailsItem?.type ?? ""}`}
      />
      <ConfirmationDialog
        open={confirmationDialog.open}
        title={confirmationDialog.title}
        content={confirmationDialog.content}
        onConfirm={confirmationDialog.onConfirm}
        onCancel={() =>
          setConfirmationDialog({
            open: false,
            title: "",
            content: "",
            onConfirm: () => {},
          })
        }
      />
    </React.Fragment>
  );
};

export default LedgerList;
