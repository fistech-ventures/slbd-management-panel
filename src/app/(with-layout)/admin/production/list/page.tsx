"use client";

import ActionMenu from "@base/components/ActionMenu";
import BaseFilter from "@base/components/BaseFilter";
import FilteredAmountSummary from "@base/components/FilteredAmountSummary";
import ConfirmationDialog from "@base/components/ConfirmationDialog";
import InfiniteScrollSelect from "@base/components/InfiniteScrollSelect";
import BaseSearch from "@base/components/BaseSearch";
import PageHeader from "@base/components/PageHeader";
import TablePrintButton from "@base/components/TablePrintButton";
import RecordDetailsModal from "@base/components/RecordDetailsModal";
import { Permissions } from "@lib/constant";
import { Toolbox } from "@lib/utils";
import Authorization from "@modules/auth/components/Authorization";
import { getAccess } from "@modules/auth/lib/utils/client";
import WithAuthorization from "@modules/auth/components/WithAuthorization";
import { ProductsHooks } from "@modules/products/lib/hooks";
import { IProduct } from "@modules/products/lib/interfaces";
import { ProductionHooks } from "@modules/production/lib/hooks";
import {
  IProductionCreate,
  IProductionFilter,
} from "@modules/production/lib/interfaces";
import { RawMaterialsHooks } from "@modules/raw-materials/lib/hooks";
import { IRawMaterial } from "@modules/raw-materials/lib/interfaces";
import dayjs from "dayjs";
import {
  Button,
  Card,
  Col,
  Divider,
  Drawer,
  Form,
  Input,
  InputNumber,
  Radio,
  Row,
  Select,
  Space,
  Table,
  Tag,
  message,
  Modal,
} from "antd";
import type { TableColumnsType } from "antd";
import { useRouter, useSearchParams } from "next/navigation";
import React, { useState } from "react";
import { AiFillDelete, AiFillEdit, AiOutlineEye } from "react-icons/ai";
import { MdOutlinePublishedWithChanges } from "react-icons/md";

const ProductionPage = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [messageApi, messageHolder] = message.useMessage();
  const [form] = Form.useForm();
  const [open, setOpen] = useState(false);
  const [detailsItem, setDetailsItem] = useState<any | null>(null);
  const [editingItem, setEditingItem] = useState<any | null>(null);
  const [statusItem, setStatusItem] = useState<any | null>(null);
  const [nextStatus, setNextStatus] = useState<"pending" | "approved">(
    "pending",
  );
  const [confirmationDialog, setConfirmationDialog] = useState<{
    open: boolean;
    title: string;
    content: string;
    onConfirm: () => void;
  }>({ open: false, title: "", content: "", onConfirm: () => {} });
  const [productSearch, setProductSearch] = useState("");
  const [materialSearch, setMaterialSearch] = useState("");
  const {
    page = 1,
    limit = 20,
    status = "all",
    ...filters
  } = Toolbox.parseQueryParams<IProductionFilter>(
    `?${searchParams.toString()}`,
  );
  const history = ProductionHooks.useFind({
    options: {
      ...filters,
      ...(status !== "all" ? { status } : {}),
      page,
      limit,
    },
  });
  const create = ProductionHooks.useCreate({
    config: {
      onSuccess: (response) => {
        if (!response.success) return messageApi.error(response.message);
        messageApi.success(response.message);
        form.resetFields();
        setOpen(false);
      },
    },
  });
  const update = ProductionHooks.useUpdate({
    config: {
      onSuccess: (response) => {
        if (!response.success) return messageApi.error(response.message);
        messageApi.success(response.message);
        setEditingItem(null);
        form.resetFields();
        setOpen(false);
      },
    },
  });
  const updateStatus = ProductionHooks.useUpdateStatus({
    config: {
      onSuccess: (response) => {
        if (!response.success) return messageApi.error(response.message);
        messageApi.success("Production status updated.");
        setStatusItem(null);
      },
    },
  });
  const deleteFn = ProductionHooks.useDelete({
    config: {
      onSuccess: (response) => {
        if (!response.success) return messageApi.error(response.message);
        messageApi.success(response.message);
      },
    },
  });
  const productsQuery = ProductsHooks.useFindInfinite({
    options: { limit: 20, searchTerm: productSearch },
  });
  const materialsQuery = RawMaterialsHooks.useFindInfinite({
    options: { limit: 20, searchTerm: materialSearch },
  });
  const loadedRawMaterials =
    materialsQuery.data?.pages.flatMap((result) => result.data ?? []) ?? [];
  const loadedProducts =
    productsQuery.data?.pages.flatMap((result) => result.data ?? []) ?? [];
  const watchedProducts = Form.useWatch("producedProducts", form) ?? [];
  const getMaterialCombinations = (rawMaterialId?: string) =>
    loadedRawMaterials.find((material) => material.id === rawMaterialId)
      ?.combinations ?? [];
  const getProduct = (productId?: string) =>
    loadedProducts.find((product) => product.id === productId);
  const rows = history.data?.data ?? [];
  const statusOptions = [
    { value: "all", label: "All" },
    { value: "pending", label: "Pending" },
    { value: "approved", label: "Approved" },
  ];

  const openCreateDrawer = () => {
    form.resetFields();
    form.setFieldsValue({
      producedProducts: [{ productMode: "existing", usedRawMaterials: [{}] }],
      otherCost: 0,
    });
    setEditingItem(null);
    setOpen(true);
  };

  const openEditDrawer = (record: (typeof rows)[number]) => {
    setEditingItem(record);
    setProductSearch(record.product?.title ?? "");
    const producedProducts = record.producedProducts?.length
      ? record.producedProducts
      : [
          {
            productId: record.productId,
            title: record.product?.title ?? "",
            productCode: record.product?.productCode,
            quantity: record.quantity,
            allocatedCost: record.totalProductionCost,
          },
        ];
    form.setFieldsValue({
      producedProducts: producedProducts.map((item, index) => ({
        productMode: "existing",
        productId: item.productId,
        skuId: item.skuId,
        productVariantOptionId: item.productVariantOptionId,
        title: item.title,
        productCode: item.productCode,
        combinationTitle: item.combinationTitle,
        unit: item.unit,
        quantity: item.quantity,
        usedRawMaterials: (
          item.usedRawMaterials ??
          (index === 0 ? record.usedRawMaterials : []) ??
          []
        ).map((material) => ({
          rawMaterialId: material.rawMaterialId,
          rawMaterialCombinationId: material.rawMaterialCombinationId,
          title: material.title,
          combinationTitle: material.combinationTitle,
          unit: material.unit,
          quantity: material.quantity,
        })),
      })),
      otherCost: record.otherCost ?? 0,
    });
    setOpen(true);
  };

  const closeDrawer = () => {
    setOpen(false);
    setEditingItem(null);
    form.resetFields();
  };

  const columns: TableColumnsType<(typeof rows)[number]> = [
    {
      title: "Date",
      dataIndex: "createdAt",
      render: (value) => (value ? dayjs(value).format("DD/MM/YYYY") : "N/A"),
    },
    {
      title: "Finished products",
      dataIndex: "producedProducts",
      render: (items: (typeof rows)[number]["producedProducts"], record) =>
        items?.length
          ? items
              .map(
                (item) =>
                  `${item.title}${item.combinationTitle ? ` / ${item.combinationTitle}` : ""} × ${item.quantity}`,
              )
              .join(", ")
          : (record.product?.title ?? "N/A"),
    },
    {
      title: "Type",
      dataIndex: "isNewProduct",
      render: (value) => (value ? "New product" : "Existing product"),
    },
    {
      title: "Status",
      dataIndex: "status",
      render: (value) => (
        <Tag color={value === "pending" ? "gold" : "green"}>
          {value === "pending" ? "Pending" : "Approved"}
        </Tag>
      ),
    },
    { title: "Quantity produced", dataIndex: "quantity" },
    {
      title: "Production cost",
      dataIndex: "totalProductionCost",
      render: (value) => Number(value ?? 0).toFixed(2),
    },
    {
      title: "Cost per unit",
      dataIndex: "productionCostPerUnit",
      render: (value) => Number(value ?? 0).toFixed(2),
    },
    {
      title: "Raw materials",
      dataIndex: "usedRawMaterials",
      render: (
        used: Array<{
          title: string;
          combinationTitle?: string;
          quantity: number;
          unit?: string;
        }>,
      ) =>
        used
          ?.map(
            (material) =>
              `${material.title}${material.combinationTitle ? ` / ${material.combinationTitle}` : ""}: ${material.quantity} ${material.unit ?? ""}`,
          )
          .join(", "),
    },
    {
      key: "action",
      title: "Action",
      fixed: "right",
      align: "center",
      render: (_, record) => (
        <ActionMenu
          content={
            <div className="flex flex-col gap-1">
              <Button
                title="View details"
                onClick={() => {
                  getAccess([Permissions.PRODUCTION_READ], () =>
                    setDetailsItem(record),
                  );
                }}
              >
                <AiOutlineEye />
              </Button>
              <Button
                title="Edit production"
                onClick={() => {
                  getAccess([Permissions.PRODUCTION_UPDATE], () =>
                    openEditDrawer(record),
                  );
                }}
              >
                <AiFillEdit />
              </Button>
              <Button
                title="Update production status"
                onClick={() => {
                  getAccess([Permissions.PRODUCTION_UPDATE], () => {
                    setNextStatus(
                      record.status === "approved" ? "pending" : "approved",
                    );
                    setStatusItem(record);
                  });
                }}
              >
                <MdOutlinePublishedWithChanges />
              </Button>
              <Button
                title="Delete production"
                danger
                onClick={() => {
                  getAccess([Permissions.PRODUCTION_DELETE], () => {
                    setConfirmationDialog({
                      open: true,
                      title: "Delete Production",
                      content: `Are you sure you want to delete this production record?`,
                      onConfirm: () => {
                        deleteFn.mutate(record.id);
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
      ),
    },
  ];

  const submit = (values: any) => {
    if (editingItem) {
      update.mutate({
        id: editingItem.id,
        data: {
          producedProducts: values.producedProducts.map((item: any) => ({
            productId: item.productId,
            skuId: item.skuId,
            productVariantOptionId: item.productVariantOptionId,
            quantity: Number(item.quantity),
            usedRawMaterials: (item.usedRawMaterials ?? []).map(
              (material: any) => ({
                rawMaterialId: material.rawMaterialId,
                rawMaterialCombinationId: material.rawMaterialCombinationId,
                quantity: Number(material.quantity),
              }),
            ),
          })),
          otherCost: Number(values.otherCost) || 0,
        },
      });
      return;
    }

    const payload: IProductionCreate = {
      producedProducts: (values.producedProducts ?? []).map((item: any) =>
        item.productMode === "new"
          ? {
              newProduct: {
                title: item.title,
                productCode: item.productCode,
                description: item.description,
                warranty: item.warranty,
                unit: item.unit,
                thumbnail: item.thumbnail,
              },
              quantity: Number(item.quantity),
              usedRawMaterials: (item.usedRawMaterials ?? []).map(
                (material: any) => ({
                  rawMaterialId: material.rawMaterialId,
                  rawMaterialCombinationId: material.rawMaterialCombinationId,
                  quantity: Number(material.quantity),
                }),
              ),
            }
          : {
              productId: item.productId,
              skuId: item.skuId,
              productVariantOptionId: item.productVariantOptionId,
              quantity: Number(item.quantity),
              usedRawMaterials: (item.usedRawMaterials ?? []).map(
                (material: any) => ({
                  rawMaterialId: material.rawMaterialId,
                  rawMaterialCombinationId: material.rawMaterialCombinationId,
                  quantity: Number(material.quantity),
                }),
              ),
            },
      ),
      otherCost: Number(values.otherCost) || 0,
    };
    create.mutate(payload);
  };

  return (
    <>
      {messageHolder}
      <PageHeader
        title="Production"
        subTitle={<BaseSearch />}
        tags={[
          <Tag key="total">Runs: {history.data?.meta?.total ?? 0}</Tag>,
          <FilteredAmountSummary
            key="amounts"
            summary={history.data?.meta?.summary}
          />,
        ]}
        extra={
          <>
            <BaseFilter
              inline
              initialValues={Toolbox.toCleanObject({
                ...Object.fromEntries(searchParams.entries()),
                status,
              })}
              showIsActive={false}
              onChange={(values) => {
                const params = Toolbox.toCleanObject({
                  ...Object.fromEntries(searchParams.entries()),
                  ...values,
                  status: values.status === "all" ? undefined : values.status,
                  page: 1,
                });
                router.push(`?${new URLSearchParams(params).toString()}`);
              }}
              extra={
                <Form.Item name="status" className="!mb-0">
                  <Select options={statusOptions} />
                </Form.Item>
              }
            />
            <Authorization allowedAccess={[Permissions.PRODUCTION_WRITE]}>
              <Button type="primary" onClick={openCreateDrawer}>
                Record production
              </Button>
            </Authorization>
            <TablePrintButton title="Production" />
          </>
        }
      />
      <Table
        rowKey="id"
        loading={history.isLoading}
        dataSource={rows}
        columns={columns}
        scroll={{ x: true }}
        pagination={{
          current: page,
          pageSize: limit,
          total: history.data?.meta?.total,
          showSizeChanger: true,
          onChange: (nextPage, nextLimit) => {
            const params = Toolbox.toCleanObject({
              ...Object.fromEntries(searchParams.entries()),
              page: nextPage,
              limit: nextLimit,
            });
            router.push(`?${new URLSearchParams(params).toString()}`);
          },
        }}
      />
      <Drawer
        width={720}
        title={editingItem ? "Edit production" : "Record production"}
        open={open}
        onClose={closeDrawer}
      >
        {editingItem ? (
          <Form form={form} size="large" layout="vertical" onFinish={submit}>
            <Form.List name="producedProducts">
              {(fields, { add, remove }) => (
                <Space direction="vertical" className="w-full" size="middle">
                  <div>
                    <h3 className="text-lg font-semibold">Produced items</h3>
                    <p className="text-gray-500">
                      Edit each product or combination and its own material
                      recipe.
                    </p>
                  </div>
                  {fields.map((field) => {
                    const item = watchedProducts[field.name] ?? {};
                    const product = getProduct(item.productId);
                    const itemMaterials = item.usedRawMaterials ?? [];
                    return (
                      <Card
                        key={field.key}
                        size="small"
                        title={`Produced item ${field.name + 1}`}
                        extra={
                          <Button
                            danger
                            type="text"
                            disabled={fields.length === 1}
                            onClick={() => remove(field.name)}
                          >
                            Remove
                          </Button>
                        }
                      >
                        <Row gutter={12}>
                          <Col xs={24} md={12}>
                            <Form.Item
                              name={[field.name, "productId"]}
                              label="Finished product"
                              rules={[{ required: true }]}
                            >
                              <InfiniteScrollSelect<IProduct>
                                showSearch
                                virtual={false}
                                placeholder="Select product"
                                initialOptions={
                                  product || item.productId
                                    ? [
                                        {
                                          ...(product ?? {}),
                                          id: item.productId,
                                          title:
                                            product?.title ??
                                            item.title ??
                                            "Finished product",
                                          productCode:
                                            product?.productCode ??
                                            item.productCode ??
                                            "",
                                        } as IProduct,
                                      ]
                                    : []
                                }
                                option={({ item: option }) => ({
                                  key: option.id,
                                  value: option.id,
                                  label: `${option.title} (${option.productCode})`,
                                })}
                                onChange={(productId) => {
                                  form.setFieldValue(
                                    ["producedProducts", field.name, "skuId"],
                                    undefined,
                                  );
                                  form.setFieldValue(
                                    [
                                      "producedProducts",
                                      field.name,
                                      "productVariantOptionId",
                                    ],
                                    undefined,
                                  );
                                  form.setFieldValue(
                                    [
                                      "producedProducts",
                                      field.name,
                                      "productId",
                                    ],
                                    productId,
                                  );
                                }}
                                onChangeSearchTerm={setProductSearch}
                                query={productsQuery}
                              />
                            </Form.Item>
                          </Col>
                          <Col xs={24} md={6}>
                            {product?.skus?.length || item.skuId ? (
                              <Form.Item
                                name={[field.name, "skuId"]}
                                label="SKU / combination"
                              >
                                <Select
                                  allowClear
                                  placeholder="Standard product"
                                  options={[
                                    ...(item.skuId &&
                                    !product?.skus?.some(
                                      (sku) => sku.id === item.skuId,
                                    )
                                      ? [
                                          {
                                            value: item.skuId,
                                            label:
                                              item.combinationTitle ??
                                              "Selected combination",
                                          },
                                        ]
                                      : []),
                                    ...(product?.skus ?? []).map((sku) => ({
                                      value: sku.id,
                                      label: `${sku.name || sku.productCode} (${sku.stockQuantity} in stock)`,
                                    })),
                                  ]}
                                  onChange={() =>
                                    form.setFieldValue(
                                      [
                                        "producedProducts",
                                        field.name,
                                        "productVariantOptionId",
                                      ],
                                      undefined,
                                    )
                                  }
                                />
                              </Form.Item>
                            ) : product?.variants?.length ||
                              item.productVariantOptionId ? (
                              <Form.Item
                                name={[field.name, "productVariantOptionId"]}
                                label="Variant"
                              >
                                <Select
                                  allowClear
                                  placeholder="Standard product"
                                  options={[
                                    ...(item.productVariantOptionId &&
                                    !product?.variants?.some(
                                      (variant) =>
                                        variant.id ===
                                        item.productVariantOptionId,
                                    )
                                      ? [
                                          {
                                            value: item.productVariantOptionId,
                                            label:
                                              item.combinationTitle ??
                                              "Selected variant",
                                          },
                                        ]
                                      : []),
                                    ...(product?.variants ?? []).map(
                                      (variant) => ({
                                        value: variant.id,
                                        label: `${variant.variant?.title ?? "Variant"}: ${variant.variantOption?.title ?? variant.sku ?? "Option"}`,
                                      }),
                                    ),
                                  ]}
                                  onChange={() =>
                                    form.setFieldValue(
                                      ["producedProducts", field.name, "skuId"],
                                      undefined,
                                    )
                                  }
                                />
                              </Form.Item>
                            ) : null}
                          </Col>
                          <Col xs={24} md={6}>
                            <Form.Item
                              name={[field.name, "quantity"]}
                              label="Quantity produced"
                              rules={[{ required: true }]}
                            >
                              <InputNumber
                                min={0.001}
                                precision={3}
                                className="w-full"
                              />
                            </Form.Item>
                          </Col>
                        </Row>
                        <Divider orientation="left" plain>
                          Materials for this item
                        </Divider>
                        <Form.List name={[field.name, "usedRawMaterials"]}>
                          {(materialFields, materialOps) => (
                            <Space
                              direction="vertical"
                              className="w-full"
                              size="small"
                            >
                              {materialFields.map((materialField) => {
                                const material =
                                  itemMaterials[materialField.name] ?? {};
                                const loadedCombinations =
                                  getMaterialCombinations(
                                    material.rawMaterialId,
                                  );
                                const materialCombinations =
                                  loadedCombinations.length > 0
                                    ? loadedCombinations
                                    : material.rawMaterialCombinationId
                                      ? [
                                          {
                                            id: material.rawMaterialCombinationId,
                                            title:
                                              material.combinationTitle ??
                                              "Selected combination",
                                            stock: 0,
                                            unit: material.unit,
                                            sourcingPrice: 0,
                                            sellingPrice: 0,
                                          },
                                        ]
                                      : [];
                                return (
                                  <Row
                                    key={materialField.key}
                                    gutter={8}
                                    align="middle"
                                  >
                                    <Col
                                      xs={24}
                                      md={materialCombinations.length ? 10 : 14}
                                    >
                                      <Form.Item
                                        name={[
                                          materialField.name,
                                          "rawMaterialId",
                                        ]}
                                        rules={[{ required: true }]}
                                        className="mb-0"
                                      >
                                        <InfiniteScrollSelect<IRawMaterial>
                                          showSearch
                                          virtual={false}
                                          placeholder="Raw material"
                                          initialOptions={
                                            loadedRawMaterials.some(
                                              (entry) =>
                                                entry.id ===
                                                material.rawMaterialId,
                                            )
                                              ? loadedRawMaterials.filter(
                                                  (entry) =>
                                                    entry.id ===
                                                    material.rawMaterialId,
                                                )
                                              : material.rawMaterialId
                                                ? [
                                                    {
                                                      id: material.rawMaterialId,
                                                      title:
                                                        material.title ??
                                                        "Raw material",
                                                      unit: material.unit,
                                                      stock: 0,
                                                      saleQuantity: 0,
                                                      sourcingPrice: 0,
                                                      sellingPrice: 0,
                                                      combinations:
                                                        materialCombinations,
                                                    } as IRawMaterial,
                                                  ]
                                                : []
                                          }
                                          option={({ item: entry }) => ({
                                            key: entry.id,
                                            value: entry.id,
                                            label: `${entry.title} (${entry.stock} ${entry.unit ?? ""} available)`,
                                          })}
                                          onChange={(rawMaterialId) => {
                                            form.setFieldValue(
                                              [
                                                "producedProducts",
                                                field.name,
                                                "usedRawMaterials",
                                                materialField.name,
                                                "rawMaterialId",
                                              ],
                                              rawMaterialId,
                                            );
                                            form.setFieldValue(
                                              [
                                                "producedProducts",
                                                field.name,
                                                "usedRawMaterials",
                                                materialField.name,
                                                "rawMaterialCombinationId",
                                              ],
                                              undefined,
                                            );
                                          }}
                                          onChangeSearchTerm={setMaterialSearch}
                                          query={materialsQuery}
                                        />
                                      </Form.Item>
                                    </Col>
                                    {!!materialCombinations.length && (
                                      <Col xs={24} md={8}>
                                        <Form.Item
                                          name={[
                                            materialField.name,
                                            "rawMaterialCombinationId",
                                          ]}
                                          rules={[
                                            {
                                              required: true,
                                              message:
                                                "Select a raw-material combination",
                                            },
                                          ]}
                                          className="mb-0"
                                        >
                                          <Select
                                            placeholder="Combination"
                                            options={materialCombinations.map(
                                              (combination) => ({
                                                value: combination.id,
                                                label: `${combination.title} (${combination.stock} ${combination.unit ?? ""})`,
                                              }),
                                            )}
                                          />
                                        </Form.Item>
                                      </Col>
                                    )}
                                    <Col xs={18} md={4}>
                                      <Form.Item
                                        name={[materialField.name, "quantity"]}
                                        rules={[{ required: true }]}
                                        className="mb-0"
                                      >
                                        <InputNumber
                                          min={0.001}
                                          precision={3}
                                          placeholder="Qty"
                                          className="w-full"
                                        />
                                      </Form.Item>
                                    </Col>
                                    <Col xs={6} md={2}>
                                      <Button
                                        danger
                                        type="text"
                                        onClick={() =>
                                          materialOps.remove(materialField.name)
                                        }
                                      >
                                        ×
                                      </Button>
                                    </Col>
                                  </Row>
                                );
                              })}
                              <Button
                                type="dashed"
                                block
                                onClick={() => materialOps.add({})}
                              >
                                Add material
                              </Button>
                            </Space>
                          )}
                        </Form.List>
                      </Card>
                    );
                  })}
                  <Button
                    type="dashed"
                    block
                    onClick={() =>
                      add({ productMode: "existing", usedRawMaterials: [{}] })
                    }
                  >
                    Add product / combination
                  </Button>
                </Space>
              )}
            </Form.List>
            <Divider />
            <Form.Item name="otherCost" label="Other production cost">
              <InputNumber min={0} precision={2} className="w-full" />
            </Form.Item>
            <Button
              className="mt-6"
              type="primary"
              htmlType="submit"
              loading={update.isPending}
            >
              Save changes
            </Button>
          </Form>
        ) : (
          <Form form={form} size="large" layout="vertical" onFinish={submit}>
            <Form.List name="producedProducts">
              {(fields, { add, remove }) => (
                <Space direction="vertical" className="w-full" size="middle">
                  <h3 className="font-semibold">Products produced</h3>
                  {fields.map((field) => {
                    const item = watchedProducts[field.name] ?? {};
                    const product = getProduct(item.productId);
                    const productMode = item.productMode ?? "existing";
                    return (
                      <Card
                        key={field.key}
                        size="small"
                        title={`Produced item ${field.name + 1}`}
                        className="shadow-sm"
                        extra={
                          <Button
                            danger
                            type="text"
                            disabled={fields.length === 1}
                            onClick={() => remove(field.name)}
                          >
                            Remove
                          </Button>
                        }
                      >
                        <div className="flex justify-between items-center mb-2">
                          <Form.Item
                            name={[field.name, "productMode"]}
                            className="mb-0"
                          >
                            <Radio.Group
                              size="small"
                              buttonStyle="solid"
                              onChange={(event) => {
                                const outputs = [
                                  ...(form.getFieldValue("producedProducts") ??
                                    []),
                                ];
                                outputs[field.name] = {
                                  productMode: event.target.value,
                                  quantity: outputs[field.name]?.quantity,
                                };
                                form.setFieldsValue({
                                  producedProducts: outputs,
                                });
                              }}
                            >
                              <Radio.Button value="existing">
                                Existing
                              </Radio.Button>
                              <Radio.Button value="new">
                                New product
                              </Radio.Button>
                            </Radio.Group>
                          </Form.Item>
                        </div>
                        {productMode === "existing" ? (
                          <>
                            <Form.Item
                              name={[field.name, "productId"]}
                              rules={[
                                {
                                  required: true,
                                  message: "Select a finished product",
                                },
                              ]}
                              className="mb-0"
                            >
                              <InfiniteScrollSelect<IProduct>
                                showSearch
                                virtual={false}
                                placeholder="Finished product"
                                option={({ item: option }) => ({
                                  key: option.id,
                                  value: option.id,
                                  label: `${option.title} (${option.productCode})`,
                                })}
                                onChange={(productId) => {
                                  form.setFieldValue(
                                    ["producedProducts", field.name, "skuId"],
                                    undefined,
                                  );
                                  form.setFieldValue(
                                    [
                                      "producedProducts",
                                      field.name,
                                      "productVariantOptionId",
                                    ],
                                    undefined,
                                  );
                                  form.setFieldValue(
                                    [
                                      "producedProducts",
                                      field.name,
                                      "productId",
                                    ],
                                    productId,
                                  );
                                }}
                                onChangeSearchTerm={setProductSearch}
                                query={productsQuery}
                              />
                            </Form.Item>
                            {!!product?.skus?.length && (
                              <Form.Item
                                name={[field.name, "skuId"]}
                                className="mb-0"
                              >
                                <Select
                                  allowClear
                                  placeholder="Product SKU / combination"
                                  onChange={() =>
                                    form.setFieldValue(
                                      [
                                        "producedProducts",
                                        field.name,
                                        "productVariantOptionId",
                                      ],
                                      undefined,
                                    )
                                  }
                                  options={product.skus.map((sku) => ({
                                    value: sku.id,
                                    label: `${sku.name || sku.productCode} (${sku.stockQuantity} available)`,
                                  }))}
                                />
                              </Form.Item>
                            )}
                            {!!product?.variants?.length && (
                              <Form.Item
                                name={[field.name, "productVariantOptionId"]}
                                className="mb-0"
                              >
                                <Select
                                  allowClear
                                  placeholder="Product variant option"
                                  onChange={() =>
                                    form.setFieldValue(
                                      ["producedProducts", field.name, "skuId"],
                                      undefined,
                                    )
                                  }
                                  options={product.variants.map((variant) => ({
                                    value: variant.id,
                                    label: `${variant.variant?.title ?? "Variant"}: ${variant.variantOption?.title ?? variant.sku ?? "Option"} (${variant.stockQuantity ?? 0} available)`,
                                  }))}
                                />
                              </Form.Item>
                            )}
                          </>
                        ) : (
                          <Row gutter={[12, 0]}>
                            <Col xs={24} md={12}>
                              <Form.Item
                                name={[field.name, "title"]}
                                label="Title"
                                rules={[{ required: true }]}
                              >
                                <Input />
                              </Form.Item>
                            </Col>
                            <Col xs={24} md={12}>
                              <Form.Item
                                name={[field.name, "productCode"]}
                                label="Product code"
                                rules={[{ required: true }]}
                              >
                                <Input />
                              </Form.Item>
                            </Col>
                            <Col xs={24} md={12}>
                              <Form.Item
                                name={[field.name, "unit"]}
                                label="Unit"
                              >
                                <Input />
                              </Form.Item>
                            </Col>
                            <Col xs={24} md={12}>
                              <Form.Item
                                name={[field.name, "warranty"]}
                                label="Warranty"
                              >
                                <Input />
                              </Form.Item>
                            </Col>
                            <Col xs={24}>
                              <Form.Item
                                name={[field.name, "description"]}
                                label="Description"
                              >
                                <Input.TextArea rows={2} />
                              </Form.Item>
                            </Col>
                          </Row>
                        )}
                        <Form.Item
                          name={[field.name, "quantity"]}
                          label="Quantity produced"
                          rules={[{ required: true }]}
                          className="mb-0"
                        >
                          <InputNumber
                            min={1}
                            precision={0}
                            className="w-full"
                          />
                        </Form.Item>
                        <Divider orientation="left" plain>
                          Materials for this item
                        </Divider>
                        <Form.List name={[field.name, "usedRawMaterials"]}>
                          {(materialFields, materialOps) => (
                            <Space
                              direction="vertical"
                              className="w-full"
                              size="small"
                            >
                              {materialFields.map((materialField) => {
                                const material =
                                  item.usedRawMaterials?.[materialField.name] ??
                                  {};
                                const combinations = getMaterialCombinations(
                                  material.rawMaterialId,
                                );
                                return (
                                  <Row
                                    key={materialField.key}
                                    gutter={8}
                                    align="middle"
                                  >
                                    <Col
                                      xs={24}
                                      md={combinations.length ? 10 : 14}
                                    >
                                      <Form.Item
                                        name={[
                                          materialField.name,
                                          "rawMaterialId",
                                        ]}
                                        rules={[{ required: true }]}
                                        className="mb-0"
                                      >
                                        <InfiniteScrollSelect<IRawMaterial>
                                          showSearch
                                          virtual={false}
                                          placeholder="Raw material"
                                          initialOptions={loadedRawMaterials.filter(
                                            (entry) =>
                                              entry.id ===
                                              material.rawMaterialId,
                                          )}
                                          option={({ item: entry }) => ({
                                            key: entry.id,
                                            value: entry.id,
                                            label: `${entry.title} (${entry.stock} ${entry.unit ?? ""} available)`,
                                          })}
                                          onChange={(rawMaterialId) => {
                                            form.setFieldValue(
                                              [
                                                "producedProducts",
                                                field.name,
                                                "usedRawMaterials",
                                                materialField.name,
                                                "rawMaterialId",
                                              ],
                                              rawMaterialId,
                                            );
                                            form.setFieldValue(
                                              [
                                                "producedProducts",
                                                field.name,
                                                "usedRawMaterials",
                                                materialField.name,
                                                "rawMaterialCombinationId",
                                              ],
                                              undefined,
                                            );
                                          }}
                                          onChangeSearchTerm={setMaterialSearch}
                                          query={materialsQuery}
                                        />
                                      </Form.Item>
                                    </Col>
                                    {!!combinations.length && (
                                      <Col xs={24} md={8}>
                                        <Form.Item
                                          name={[
                                            materialField.name,
                                            "rawMaterialCombinationId",
                                          ]}
                                          rules={[
                                            {
                                              required: true,
                                              message: "Select a combination",
                                            },
                                          ]}
                                          className="mb-0"
                                        >
                                          <Select
                                            placeholder="Material combination"
                                            options={combinations.map(
                                              (combination) => ({
                                                value: combination.id,
                                                label: `${combination.title} (${combination.stock} ${combination.unit ?? ""})`,
                                              }),
                                            )}
                                          />
                                        </Form.Item>
                                      </Col>
                                    )}
                                    <Col xs={18} md={4}>
                                      <Form.Item
                                        name={[materialField.name, "quantity"]}
                                        rules={[{ required: true }]}
                                        className="mb-0"
                                      >
                                        <InputNumber
                                          min={0.001}
                                          precision={3}
                                          placeholder="Quantity"
                                          className="w-full"
                                        />
                                      </Form.Item>
                                    </Col>
                                    <Col xs={6} md={2}>
                                      <Button
                                        danger
                                        type="text"
                                        onClick={() =>
                                          materialOps.remove(materialField.name)
                                        }
                                      >
                                        ×
                                      </Button>
                                    </Col>
                                  </Row>
                                );
                              })}
                              <Button
                                type="dashed"
                                block
                                onClick={() => materialOps.add({})}
                              >
                                Add raw material
                              </Button>
                            </Space>
                          )}
                        </Form.List>
                      </Card>
                    );
                  })}
                  <Button
                    type="dashed"
                    block
                    onClick={() =>
                      add({
                        productMode: "existing",
                        usedRawMaterials: [{}],
                      })
                    }
                  >
                    Add product / combination
                  </Button>
                </Space>
              )}
            </Form.List>
            <Form.Item
              name="otherCost"
              label="Other production cost"
              className="mt-4"
            >
              <InputNumber min={0} precision={2} className="w-full" />
            </Form.Item>
            <Button
              className="mt-6"
              type="primary"
              htmlType="submit"
              loading={create.isPending}
            >
              Save production
            </Button>
          </Form>
        )}
      </Drawer>
      <RecordDetailsModal
        open={!!detailsItem?.id}
        onClose={() => setDetailsItem(null)}
        resource="production"
        id={detailsItem?.id}
        title={`Production Details - ${detailsItem?.product?.title ?? ""}`}
      />
      <Modal
        title="Update production status"
        open={!!statusItem}
        confirmLoading={updateStatus.isPending}
        onCancel={() => setStatusItem(null)}
        onOk={() => {
          if (!statusItem) return;
          updateStatus.mutate({
            id: statusItem.id,
            data: { status: nextStatus },
          });
        }}
      >
        <p className="mb-2">Select the status for this production record.</p>
        <Select
          className="w-full"
          value={nextStatus}
          onChange={setNextStatus}
          options={[
            { value: "pending", label: "Pending" },
            { value: "approved", label: "Approved" },
          ]}
        />
      </Modal>
      <ConfirmationDialog
        open={confirmationDialog.open}
        title={confirmationDialog.title}
        content={confirmationDialog.content}
        onCancel={() =>
          setConfirmationDialog({
            open: false,
            title: "",
            content: "",
            onConfirm: () => {},
          })
        }
        onConfirm={confirmationDialog.onConfirm}
      />
    </>
  );
};

export default WithAuthorization(ProductionPage, {
  allowedAccess: [Permissions.PRODUCTION_READ],
});
