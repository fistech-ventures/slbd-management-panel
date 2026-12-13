"use client";

import PageHeader from "@base/components/PageHeader";
import BaseFilter from "@base/components/BaseFilter";
import BaseSearch from "@base/components/BaseSearch";
import ActionMenu from "@base/components/ActionMenu";
import ConfirmationDialog from "@base/components/ConfirmationDialog";
import TablePrintButton from "@base/components/TablePrintButton";
import { IBaseFilter } from "@base/interfaces";
import { Toolbox } from "@lib/utils";
import { Permissions } from "@lib/constant/_permissions";
import Authorization from "@modules/auth/components/Authorization";
import { getAccess } from "@modules/auth/lib/utils/client";
import WithAuthorization from "@modules/auth/components/WithAuthorization";
import PartyForm from "@modules/parties/components/PartyForm";
import PartyGroupsModal from "@modules/parties/components/PartyGroupsModal";
import { PartiesHooks } from "@modules/parties/lib/hooks";
import { IParty, IPartyCreate } from "@modules/parties/lib/interfaces";
import {
  Button,
  Descriptions,
  Drawer,
  Form,
  Modal,
  Table,
  Tag,
  message,
} from "antd";
import type { TableColumnsType } from "antd";
import { useRouter, useSearchParams } from "next/navigation";
import React, { useMemo, useState } from "react";
import { AiFillDelete, AiFillEdit, AiOutlineEye } from "react-icons/ai";
import { FaBook } from "react-icons/fa";

const PartiesPage = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [messageApi, messageHolder] = message.useMessage();
  const [form] = Form.useForm<IPartyCreate>();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<IParty | null>(null);
  const [details, setDetails] = useState<IParty | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<IParty | null>(null);
  const [groupsOpen, setGroupsOpen] = useState(false);
  const {
    page = 1,
    limit = 20,
    ...filters
  } = Toolbox.parseQueryParams<IBaseFilter>(`?${searchParams.toString()}`);
  const query = PartiesHooks.useFind({
    options: { ...filters, page, limit },
  });
  const createParty = PartiesHooks.useCreate({
    config: {
      onSuccess: (response) => {
        if (!response.success) {
          messageApi.error(response.message);
          return;
        }
        messageApi.success("Party created.");
        form.resetFields();
        setOpen(false);
      },
    },
  });
  const updateParty = PartiesHooks.useUpdate({
    config: {
      onSuccess: (response) => {
        if (!response.success) {
          messageApi.error(response.message);
          return;
        }
        messageApi.success("Party updated.");
        form.resetFields();
        setEditing(null);
        setOpen(false);
      },
    },
  });
  const deleteParty = PartiesHooks.useDelete({
    config: {
      onSuccess: (response) => {
        if (!response.success) {
          messageApi.error(response.message);
          return;
        }
        messageApi.success(response.message || "Party deleted.");
        setConfirmDelete(null);
      },
    },
  });

  const columns: TableColumnsType<IParty> = useMemo(
    () => [
      {
        title: "Party",
        key: "name",
        render: (_, party) =>
          party.companyName ||
          party.name ||
          party.contactPerson ||
          "Unnamed party",
      },
      {
        title: "Contact person",
        dataIndex: "contactPerson",
        render: (value: string) => value || "—",
      },
      {
        title: "Phone",
        dataIndex: "contactNumber",
        render: (value: string) => value || "—",
      },
      {
        title: "Email",
        dataIndex: "email",
        render: (value: string) => value || "—",
      },
      {
        title: "Address",
        dataIndex: "address",
        render: (value: string) => value || "—",
      },
      {
        title: "Party Type",
        dataIndex: "customerType",
      },
      {
        title: "Company group",
        key: "group",
        render: (_, party) => party.group?.name || "—",
      },
      {
        title: "Action",
        key: "action",
        align: "center",
        render: (_, party) => (
          <ActionMenu
            content={
              <div className="flex flex-col gap-1">
                <Button
                  title="View details"
                  onClick={() =>
                    getAccess([Permissions.PARTIES_READ], () =>
                      setDetails(party),
                    )
                  }
                >
                  <AiOutlineEye />
                </Button>
                <Button
                  title="View statement"
                  onClick={() =>
                    getAccess([Permissions.PARTIES_READ], () =>
                      router.push(
                        `/admin/ledger/statement?entityType=party&entityId=${party.id}`,
                      ),
                    )
                  }
                >
                  <FaBook />
                </Button>
                <Authorization allowedAccess={[Permissions.PARTIES_UPDATE]}>
                  <Button
                    title="Edit party"
                    onClick={() => {
                      setEditing(party);
                      form.setFieldsValue(party);
                      setOpen(true);
                    }}
                  >
                    <AiFillEdit />
                  </Button>
                </Authorization>
                <Button
                  title="Delete party"
                  danger
                  onClick={() =>
                    getAccess([Permissions.PARTIES_DELETE], () =>
                      setConfirmDelete(party),
                    )
                  }
                >
                  <AiFillDelete />
                </Button>
              </div>
            }
          />
        ),
      },
    ],
    [form, router],
  );

  return (
    <>
      {messageHolder}
      <PageHeader
        title="Parties"
        subTitle={<BaseSearch />}
        tags={[<Tag key="total">Total: {query.data?.meta?.total || 0}</Tag>]}
        extra={
          <>
            <BaseFilter
              inline
              initialValues={Toolbox.toCleanObject(
                Object.fromEntries(searchParams.entries()),
              )}
              onChange={(values) => {
                const params = Toolbox.toCleanObject({
                  ...Object.fromEntries(searchParams.entries()),
                  ...values,
                  page: 1,
                });
                router.push(`?${new URLSearchParams(params).toString()}`);
              }}
            />
            <Authorization allowedAccess={[Permissions.PARTIES_WRITE]}>
              <Button
                type="primary"
                onClick={() => {
                  setEditing(null);
                  form.resetFields();
                  setOpen(true);
                }}
              >
                Create party
              </Button>
              <Button onClick={() => setGroupsOpen(true)}>
                Company groups
              </Button>
            </Authorization>
            <TablePrintButton title="Parties" />
          </>
        }
      />
      <Table<IParty>
        rowKey="id"
        loading={query.isLoading}
        dataSource={query.data?.data ?? []}
        columns={columns}
        pagination={{
          current: page,
          pageSize: limit,
          total: query.data?.meta?.total,
          showSizeChanger: true,
          onChange: (nextPage, nextLimit) => {
            const params = new URLSearchParams(searchParams.toString());
            params.set("page", String(nextPage));
            params.set("limit", String(nextLimit));
            window.history.replaceState(null, "", `?${params.toString()}`);
          },
        }}
        scroll={{ x: true }}
      />
      <Drawer
        width={640}
        title={editing ? "Edit party" : "Create party"}
        open={open}
        onClose={() => {
          setOpen(false);
          setEditing(null);
          form.resetFields();
        }}
      >
        <PartyForm
          form={form}
          initialValues={editing ?? undefined}
          isLoading={createParty.isPending || updateParty.isPending}
          onFinish={(values) => {
            const payload = Toolbox.toCleanObject(values) as IPartyCreate;
            if (editing) {
              payload.groupId = values.groupId || null;
              updateParty.mutate({ id: String(editing.id), data: payload });
            } else {
              createParty.mutate(payload);
            }
          }}
        />
      </Drawer>
      <Modal
        open={!!details}
        title="Party details"
        footer={null}
        onCancel={() => setDetails(null)}
      >
        <Descriptions
          bordered
          size="small"
          column={1}
          items={[
            {
              key: "party",
              label: "Party",
              children:
                details?.companyName ||
                details?.name ||
                details?.contactPerson ||
                "Unnamed party",
            },
            {
              key: "contactPerson",
              label: "Contact person",
              children: details?.contactPerson || "—",
            },
            {
              key: "phone",
              label: "Phone",
              children: details?.contactNumber || "—",
            },
            { key: "email", label: "Email", children: details?.email || "—" },
            {
              key: "address",
              label: "Address",
              children: details?.address || "—",
            },
            {
              key: "type",
              label: "Product pricing",
              children: details?.customerType || "—",
            },
            {
              key: "group",
              label: "Company group",
              children: details?.group?.name || "—",
            },
          ]}
        />
      </Modal>
      <ConfirmationDialog
        open={!!confirmDelete}
        title="Delete party"
        content={`Are you sure you want to delete "${confirmDelete?.companyName || confirmDelete?.name || confirmDelete?.contactPerson || "this party"}"? The party will no longer be available for new transactions; existing transaction history is preserved.`}
        onConfirm={() => {
          if (confirmDelete) deleteParty.mutate(String(confirmDelete.id));
        }}
        onCancel={() => setConfirmDelete(null)}
        confirmText="Delete"
      />
      <PartyGroupsModal
        open={groupsOpen}
        onClose={() => setGroupsOpen(false)}
      />
    </>
  );
};

export default WithAuthorization(PartiesPage, {
  allowedAccess: [Permissions.PARTIES_READ],
});
