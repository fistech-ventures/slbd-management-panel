"use client";

import { IPartyGroup, IPartyGroupInput } from "@modules/parties/lib/interfaces";
import { PartiesHooks } from "@modules/parties/lib/hooks";
import { Button, Form, Input, Modal, Popconfirm, Table, message } from "antd";
import type { TableColumnsType } from "antd";
import React, { useMemo, useState } from "react";
import { AiFillDelete, AiFillEdit } from "react-icons/ai";

interface IProps {
  open: boolean;
  onClose: () => void;
}

const formatAmount = (value: number) => Number(value || 0).toFixed(2);

const PartyGroupsModal: React.FC<IProps> = ({ open, onClose }) => {
  const [form] = Form.useForm<IPartyGroupInput>();
  const [editing, setEditing] = useState<IPartyGroup | null>(null);
  const [messageApi, messageHolder] = message.useMessage();
  const groupsQuery = PartiesHooks.useFindGroupSummaries();
  const createGroup = PartiesHooks.useCreateGroup({
    config: {
      onSuccess: (response) => {
        if (!response.success) {
          messageApi.error(response.message);
          return;
        }
        messageApi.success("Company group created.");
        form.resetFields();
      },
      onError: (error) => messageApi.error(error.message),
    },
  });
  const updateGroup = PartiesHooks.useUpdateGroup({
    config: {
      onSuccess: (response) => {
        if (!response.success) {
          messageApi.error(response.message);
          return;
        }
        messageApi.success("Company group updated.");
        setEditing(null);
        form.resetFields();
      },
      onError: (error) => messageApi.error(error.message),
    },
  });
  const deleteGroup = PartiesHooks.useDeleteGroup({
    config: {
      onSuccess: (response) => {
        if (!response.success) {
          messageApi.error(response.message);
          return;
        }
        messageApi.success(response.message || "Company group deleted.");
      },
      onError: (error) => messageApi.error(error.message),
    },
  });

  const columns: TableColumnsType<IPartyGroup> = useMemo(
    () => [
      { title: "Group", dataIndex: "name" },
      { title: "Companies", dataIndex: "companyCount" },
      {
        title: "Sales",
        dataIndex: "salesTotal",
        render: formatAmount,
      },
      {
        title: "Sales paid",
        dataIndex: "salesPaid",
        render: formatAmount,
      },
      {
        title: "Sales due",
        dataIndex: "salesDue",
        render: formatAmount,
      },
      {
        title: "Purchases",
        dataIndex: "purchaseTotal",
        render: formatAmount,
      },
      {
        title: "Purchase paid",
        dataIndex: "purchasePaid",
        render: formatAmount,
      },
      {
        title: "Purchase due",
        dataIndex: "purchaseDue",
        render: formatAmount,
      },
      {
        title: "Actions",
        align: "center",
        render: (_, group) => (
          <div className="flex justify-center gap-2">
            <Button
              title="Edit group"
              icon={<AiFillEdit />}
              onClick={() => {
                setEditing(group);
                form.setFieldsValue({
                  name: group.name,
                  description: group.description || "",
                });
              }}
            />
            <Popconfirm
              title="Delete company group?"
              description="Groups with assigned companies cannot be deleted."
              onConfirm={() => deleteGroup.mutate(group.id)}
            >
              <Button
                title="Delete group"
                danger
                icon={<AiFillDelete />}
                loading={deleteGroup.isPending}
              />
            </Popconfirm>
          </div>
        ),
      },
    ],
    [deleteGroup, form],
  );

  return (
    <>
      {messageHolder}
      <Modal
        title="Company groups"
        open={open}
        width={1000}
        footer={null}
        onCancel={() => {
          setEditing(null);
          form.resetFields();
          onClose();
        }}
        destroyOnHidden
      >
        <Form
          form={form}
          layout="inline"
          className="mb-4"
          onFinish={(values) => {
            if (editing) {
              updateGroup.mutate({ id: editing.id, data: values });
            } else {
              createGroup.mutate(values);
            }
          }}
        >
          <Form.Item
            name="name"
            rules={[
              {
                required: true,
                whitespace: true,
                message: "Enter a group name.",
              },
            ]}
          >
            <Input placeholder="Group name" maxLength={255} />
          </Form.Item>
          <Form.Item name="description">
            <Input placeholder="Description (optional)" />
          </Form.Item>
          <Button
            type="primary"
            htmlType="submit"
            loading={createGroup.isPending || updateGroup.isPending}
          >
            {editing ? "Update group" : "Create group"}
          </Button>
          {editing && (
            <Button
              onClick={() => {
                setEditing(null);
                form.resetFields();
              }}
            >
              Cancel edit
            </Button>
          )}
        </Form>
        <Table
          rowKey="id"
          size="small"
          loading={groupsQuery.isLoading}
          dataSource={groupsQuery.data?.data ?? []}
          columns={columns}
          pagination={false}
          scroll={{ x: true }}
        />
      </Modal>
    </>
  );
};

export default PartyGroupsModal;
