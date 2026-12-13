"use client";

import BaseFilter from "@base/components/BaseFilter";
import BaseSearch from "@base/components/BaseSearch";
import FilteredAmountSummary from "@base/components/FilteredAmountSummary";
import ConfirmationDialog from "@base/components/ConfirmationDialog";
import PageHeader from "@base/components/PageHeader";
import TablePrintButton from "@base/components/TablePrintButton";
import { Paths, Permissions } from "@lib/constant";
import { Toolbox } from "@lib/utils";
import Authorization from "@modules/auth/components/Authorization";
import WithAuthorization from "@modules/auth/components/WithAuthorization";
import QuotationForm from "@modules/quotations/components/QuotationForm";
import { QuotationsHooks } from "@modules/quotations/lib/hooks";
import {
  IQuotation,
  IQuotationCreate,
  IQuotationFilter,
} from "@modules/quotations/lib/interfaces";
import { Button, Drawer, Form, message, Table, Tag } from "antd";
import type { PaginationProps, TableColumnsType } from "antd";
import dayjs from "dayjs";
import { useRouter, useSearchParams } from "next/navigation";
import React, { useState } from "react";
import { AiFillDelete, AiFillEdit, AiOutlineFilePdf } from "react-icons/ai";

const QuotationsPage = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [messageApi, messageHolder] = message.useMessage();
  const [form] = Form.useForm();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<IQuotation | null>(null);
  const {
    page = 1,
    limit = 20,
    ...rest
  } = Toolbox.parseQueryParams<IQuotationFilter>(`?${searchParams.toString()}`);

  const quotationsQuery = QuotationsHooks.useFind({
    options: { ...rest, page, limit },
  });
  const quotationQuery = QuotationsHooks.useFindById({
    id: editingId || "",
    config: { queryKey: [], enabled: Boolean(editingId) },
  });

  const closeDrawer = () => {
    setDrawerOpen(false);
    setEditingId(null);
    form.resetFields();
  };

  const createMutation = QuotationsHooks.useCreate({
    config: {
      onSuccess: (response) => {
        if (!response.success) {
          messageApi.error(response.message);
          return;
        }
        closeDrawer();
        messageApi.success(response.message || "Quotation created.");
      },
      onError: (error) => messageApi.error(error.message),
    },
  });
  const updateMutation = QuotationsHooks.useUpdate({
    config: {
      onSuccess: (response) => {
        if (!response.success) {
          messageApi.error(response.message);
          return;
        }
        closeDrawer();
        messageApi.success(response.message || "Quotation updated.");
      },
      onError: (error) => messageApi.error(error.message),
    },
  });
  const deleteMutation = QuotationsHooks.useDelete({
    config: {
      onSuccess: (response) => {
        if (!response.success) {
          messageApi.error(response.message);
          return;
        }
        setDeleteTarget(null);
        messageApi.success(response.message || "Quotation deleted.");
      },
      onError: (error) => messageApi.error(error.message),
    },
  });

  const openCreate = () => {
    form.resetFields();
    setEditingId(null);
    setDrawerOpen(true);
  };

  const openEdit = (quotation: IQuotation) => {
    form.resetFields();
    setEditingId(String(quotation.id));
    setDrawerOpen(true);
  };

  const onFinish = (values: IQuotationCreate) => {
    if (editingId) {
      updateMutation.mutate({ id: editingId, data: values });
    } else {
      createMutation.mutate(values);
    }
  };

  const data = quotationsQuery.data?.data || [];
  const columns: TableColumnsType<IQuotation> = [
    {
      title: "Quotation No.",
      dataIndex: "quotationNo",
      key: "quotationNo",
    },
    {
      title: "Date",
      dataIndex: "date",
      key: "date",
      render: (value: string) =>
        value ? dayjs(value).format("DD/MM/YYYY") : "—",
    },
    {
      title: "Customer",
      dataIndex: "customerName",
      key: "customerName",
    },
    {
      title: "Company",
      dataIndex: "companyName",
      key: "companyName",
      render: (value?: string) => value || "—",
    },
    {
      title: "Total (BDT)",
      dataIndex: "grandTotal",
      key: "grandTotal",
      align: "right",
      render: (value: number) => Number(value || 0).toFixed(2),
    },
    {
      title: "Actions",
      key: "actions",
      align: "center",
      render: (_, quotation) => (
        <div className="flex justify-center gap-2">
          {quotation.pdfUrl && (
            <Button
              title="Open quotation PDF"
              icon={<AiOutlineFilePdf />}
              href={quotation.pdfUrl}
              target="_blank"
              rel="noreferrer"
            />
          )}
          <Authorization allowedAccess={[Permissions.QUOTATIONS_UPDATE]}>
            <Button
              title="Edit quotation"
              icon={<AiFillEdit />}
              onClick={() => openEdit(quotation)}
            />
          </Authorization>
          <Authorization allowedAccess={[Permissions.QUOTATIONS_DELETE]}>
            <Button
              title="Delete quotation"
              danger
              icon={<AiFillDelete />}
              onClick={() => setDeleteTarget(quotation)}
            />
          </Authorization>
        </div>
      ),
    },
  ];

  const pagination: PaginationProps = {
    current: page,
    pageSize: limit,
    total: quotationsQuery.data?.meta?.total || 0,
    showSizeChanger: true,
    pageSizeOptions: ["10", "20", "50", "100"],
    onChange: (nextPage, nextLimit) => {
      const params = Toolbox.toCleanObject({
        ...Object.fromEntries(searchParams.entries()),
        page: nextPage,
        limit: nextLimit,
      });
      router.push(
        `${Paths.admin.quotations.list}?${new URLSearchParams(params).toString()}`,
      );
    },
  };

  const filterParams = Object.fromEntries(searchParams.entries());

  return (
    <>
      {messageHolder}
      <PageHeader
        title="Quotations"
        subTitle={<BaseSearch />}
        tags={[
          <Tag key="total">
            Total: {quotationsQuery.data?.meta?.total || 0}
          </Tag>,
          <FilteredAmountSummary
            key="amounts"
            summary={quotationsQuery.data?.meta?.summary}
          />,
        ]}
        extra={
          <>
            <BaseFilter
              inline
              initialValues={Toolbox.toCleanObject(filterParams)}
              onChange={(values) => {
                const params = Toolbox.toCleanObject({
                  ...filterParams,
                  ...values,
                });
                router.push(
                  `${Paths.admin.quotations.list}?${new URLSearchParams(params).toString()}`,
                );
              }}
            />
            <Authorization allowedAccess={[Permissions.QUOTATIONS_WRITE]}>
              <Button type="primary" onClick={openCreate}>
                Create
              </Button>
            </Authorization>
            <TablePrintButton title="Quotations" />
          </>
        }
      />
      <Table<IQuotation>
        rowKey="id"
        loading={quotationsQuery.isLoading}
        dataSource={data}
        columns={columns}
        pagination={pagination}
        scroll={{ x: true }}
      />
      <Drawer
        destroyOnHidden
        width={960}
        title={editingId ? "Edit quotation" : "Create quotation"}
        open={drawerOpen}
        onClose={closeDrawer}
      >
        {(!editingId || quotationQuery.data?.data) && (
          <QuotationForm
            key={editingId || "new"}
            form={form}
            quotation={editingId ? quotationQuery.data?.data : undefined}
            isLoading={
              createMutation.isPending ||
              updateMutation.isPending ||
              quotationQuery.isLoading
            }
            onFinish={onFinish}
          />
        )}
      </Drawer>
      <ConfirmationDialog
        open={Boolean(deleteTarget)}
        title="Delete quotation"
        content={`Are you sure you want to delete "${deleteTarget?.quotationNo}"?`}
        onConfirm={() => {
          if (deleteTarget) deleteMutation.mutate(deleteTarget.id);
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </>
  );
};

export default WithAuthorization(QuotationsPage, {
  allowedAccess: [Permissions.QUOTATIONS_READ],
});
