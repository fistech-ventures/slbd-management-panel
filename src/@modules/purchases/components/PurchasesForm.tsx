import InfiniteScrollSelect from "@base/components/InfiniteScrollSelect";
import { Toolbox } from "@lib/utils";
import { ENUM_PAYMENT_METHODS } from "@lib/constant";
import { ProductsHooks } from "@modules/products/lib/hooks";
import { IProduct } from "@modules/products/lib/interfaces";
import { RawMaterialsHooks } from "@modules/raw-materials/lib/hooks";
import { IRawMaterial } from "@modules/raw-materials/lib/interfaces";
import { PartiesHooks } from "@modules/parties/lib/hooks";
import { IParty } from "@modules/parties/lib/interfaces";
import { VariantsHooks } from "@modules/variants/lib/hooks";
import { IVariant } from "@modules/variants/lib/interfaces";
import { EmployeesHooks } from "@modules/employees/lib/hooks";
import { IEmployee } from "@modules/employees/lib/interfaces";
import {
  Button,
  Col,
  DatePicker,
  Divider,
  Form,
  FormInstance,
  Input,
  InputNumber,
  Modal,
  Radio,
  Row,
  Select,
  Switch,
  message,
} from "antd";
import dayjs from "dayjs";
import React, { useEffect, useRef, useState } from "react";
import { AiOutlinePlus } from "react-icons/ai";
import { MdOutlineDeleteOutline } from "react-icons/md";
import { IPurchaseCreate } from "../lib/interfaces";

interface IProps {
  isLoading: boolean;
  form: FormInstance;
  formType?: "create" | "update";
  initialValues?: any;
  onFinish: (values: IPurchaseCreate) => Promise<unknown> | unknown;
  backendError?: string | null;
  _onSuccess?: () => void;
}

const getItemEntryType = (item: any) => {
  if (
    [
      "product:existing",
      "product:new",
      "rawMaterial:existing",
      "rawMaterial:new",
    ].includes(item?.entryType)
  ) {
    return item.entryType;
  }
  const itemType =
    item?.itemType ?? (item?.rawMaterialId ? "rawMaterial" : "product");
  const mode =
    item?.mode ?? (item?.productId || item?.rawMaterialId ? "existing" : "new");
  return `${itemType}:${mode}`;
};

const roundCurrency = (value: number) =>
  Math.round((value + Number.EPSILON) * 100) / 100;

const toFormCostLine = (line: any) => {
  const { totalProductCost, ...rest } = line;
  const quantity = Number(line?.quantity) || 0;
  return {
    ...rest,
    pricePerUnit:
      quantity > 0
        ? Number(((Number(totalProductCost) || 0) / quantity).toFixed(6))
        : 0,
  };
};

const toStoredCostLine = (line: any) => {
  const { pricePerUnit, ...rest } = line;
  return {
    ...rest,
    totalProductCost: roundCurrency(
      (Number(pricePerUnit) || 0) * (Number(line?.quantity) || 0),
    ),
  };
};

const PurchasesForm: React.FC<IProps> = ({
  isLoading,
  form,
  formType = "create",
  initialValues,
  onFinish,
  backendError,
  _onSuccess,
}) => {
  const [messageApi, messageHolder] = message.useMessage();
  const [supplierSearchTerm, setSupplierSearchTerm] = useState(null);
  const [productSearchTerm, setProductSearchTerm] = useState(null);
  const [rawMaterialSearchTerm, setRawMaterialSearchTerm] = useState(null);
  const [userSearchTerm, setUserSearchTerm] = useState(null);
  const hasInitializedValues = useRef(false);
  const initializedRecordId = useRef(initialValues?.id);
  const watchedItems = Form.useWatch("items", form) || [];
  const [isSupplierModalOpen, setIsSupplierModalOpen] = useState(false);
  const [supplierModalForm] = Form.useForm();
  const partyCreateFn = PartiesHooks.useCreate();

  useEffect(() => {
    if (backendError) {
      messageApi.error(backendError);
    }
  }, [backendError, messageApi]);

  const handleFinishFailed = (errorInfo: any) => {
    const { errorFields } = errorInfo;
    if (errorFields && errorFields.length > 0) {
      const firstErrorField = errorFields[0];
      const errorMessage = firstErrorField.errors[0];

      messageApi.warning(`${errorMessage}`);

      form.scrollToField(firstErrorField.name, {
        behavior: "smooth",
        block: "center",
      });
    }
  };

  const handleFinish = async (values: any) => {
    const submittedValues = {
      ...values,
      purchaseDate: dayjs(values.purchaseDate).toISOString(),
      items: (values?.items ?? []).map((item) => {
        const combinations = item.combinations ?? [];
        const storedCombinations = combinations.map(
          ({ selectionKey: _selectionKey, ...combination }) =>
            toStoredCostLine(combination),
        );
        const normalizedItem = combinations.length
          ? {
              ...toStoredCostLine(item),
              quantity: combinations.reduce(
                (sum, combination) => sum + (Number(combination.quantity) || 0),
                0,
              ),
              totalProductCost: combinations.reduce(
                (sum, combination) =>
                  sum +
                  roundCurrency(
                    (Number(combination.pricePerUnit) || 0) *
                      (Number(combination.quantity) || 0),
                  ),
                0,
              ),
              otherCost: combinations.reduce(
                (sum, combination) =>
                  sum + (Number(combination.otherCost) || 0),
                0,
              ),
              combinations: storedCombinations,
            }
          : toStoredCostLine(item);

        return Toolbox.pickProps(normalizedItem, [
          "productId",
          "itemType",
          "rawMaterialId",
          "rawMaterialCombinationId",
          "rawMaterialName",
          "variantId",
          "skuId",
          "productName",
          "productCode",
          "quantity",
          "unit",
          "totalProductCost",
          "otherCost",
          "variants",
          "skus",
          "combinations",
        ]);
      }),
    };
    try {
      const valuesToSubmit =
        formType === "update"
          ? Toolbox.pickTouchedFields(form, submittedValues)
          : submittedValues;
      if (formType === "update" && form.isFieldsTouched([["items"]], false)) {
        valuesToSubmit.items = submittedValues.items;
      }

      const result = await onFinish(valuesToSubmit);
      if (
        result &&
        typeof result === "object" &&
        "success" in result &&
        result.success === true
      ) {
        _onSuccess?.();
      }
    } catch {
      return;
    }
  };

  useEffect(() => {
    // Only reset form when initialValues change and there's no backend error
    const recordChanged = initializedRecordId.current !== initialValues?.id;

    if (
      initialValues &&
      !backendError &&
      (!hasInitializedValues.current || recordChanged)
    ) {
      form.setFieldsValue({
        ...initialValues,
        partyId: initialValues?.partyId ?? initialValues?.supplier?.partyId,
        isActive: initialValues?.isActive ?? true,
        purchaseDate: initialValues?.purchaseDate
          ? dayjs(initialValues.purchaseDate)
          : dayjs(),
        items: Toolbox.isNotEmpty(initialValues?.items)
          ? initialValues.items.map((item) => ({
              ...toFormCostLine(item),
              itemType:
                item?.itemType ??
                (item?.rawMaterialId ? "rawMaterial" : "product"),
              unit:
                item?.unit ?? item?.product?.unit ?? item?.rawMaterial?.unit,
              mode: item?.productId || item?.rawMaterialId ? "existing" : "new",
              entryType: getItemEntryType(item),
              combinations: item.combinations?.map(toFormCostLine),
            }))
          : [],
      });
      hasInitializedValues.current = true;
      initializedRecordId.current = initialValues?.id;
    }
  }, [initialValues, form, backendError]);

  const partiesQuery = PartiesHooks.useFindInfinite({
    options: {
      limit: 20,
      searchTerm: supplierSearchTerm,
    },
  });

  const productsQuery = ProductsHooks.useFindInfinite({
    options: {
      limit: 20,
      searchTerm: productSearchTerm,
    },
  });

  const rawMaterialsQuery = RawMaterialsHooks.useFindInfinite({
    options: { limit: 20, searchTerm: rawMaterialSearchTerm },
  });

  const employeeQuery = EmployeesHooks.useFindInfinite({
    options: {
      limit: 20,
      searchTerm: userSearchTerm,
    },
  });

  const purchaserQuery = EmployeesHooks.useFindById({
    id: initialValues?.purchasedById,
    config: {
      queryKey: [],
      enabled: !!initialValues?.purchasedById,
    },
  });

  const loadedProducts =
    productsQuery.data?.pages?.flatMap((page) => page?.data ?? []) ?? [];
  const loadedRawMaterials =
    rawMaterialsQuery.data?.pages?.flatMap((page) => page?.data ?? []) ?? [];

  const variantsQuery = VariantsHooks.useFind({
    options: { page: 1, limit: 300 },
  });
  const allVariants: IVariant[] = variantsQuery.data?.data ?? [];
  const findVariantOptions = (variantId: string) =>
    allVariants.find((variant) => variant.id === variantId)?.options ?? [];

  const filterVariantOption = (
    input: string,
    option: { value?: string | number },
  ) => {
    const variant = allVariants.find((item) => item.id === option?.value);
    const searchTerm = input.toLowerCase();
    return [
      variant?.title,
      ...(variant?.options ?? []).map((variantOption) => variantOption.title),
    ].some((value) => value?.toLowerCase().includes(searchTerm));
  };

  const findProductVariantOptions = (productId: string) => {
    const product = loadedProducts.find(
      (item: IProduct) => item.id === productId,
    );
    return product?.variants ?? [];
  };

  const findProductSkus = (productId: string) =>
    loadedProducts.find((item: IProduct) => item.id === productId)?.skus ?? [];

  const handleItemEntryChangeFn = (idx: number, entryType: string) => {
    const itemType = entryType.startsWith("rawMaterial:")
      ? "rawMaterial"
      : "product";
    const mode = entryType.endsWith(":new") ? "new" : "existing";
    form.setFields([
      { name: ["items", idx, "itemType"], value: itemType },
      { name: ["items", idx, "mode"], value: mode },
      { name: ["items", idx, "productId"], value: null },
      { name: ["items", idx, "product"], value: null },
      { name: ["items", idx, "rawMaterialId"], value: null },
      { name: ["items", idx, "rawMaterial"], value: null },
      { name: ["items", idx, "rawMaterialCombinationId"], value: null },
      { name: ["items", idx, "productName"], value: null },
      { name: ["items", idx, "productCode"], value: null },
      { name: ["items", idx, "rawMaterialName"], value: null },
      { name: ["items", idx, "variantId"], value: null },
      { name: ["items", idx, "skuId"], value: null },
      { name: ["items", idx, "unit"], value: null },
      { name: ["items", idx, "pricePerUnit"], value: null },
      { name: ["items", idx, "variants"], value: [] },
      { name: ["items", idx, "skus"], value: [] },
      { name: ["items", idx, "combinations"], value: [] },
    ]);
  };

  const totalPurchaseAmount = watchedItems?.reduce((sum: number, item: any) => {
    const combinations = item?.combinations ?? [];
    const totalProductCost = combinations.length
      ? combinations.reduce(
          (total, combination) =>
            total +
            roundCurrency(
              (Number(combination?.pricePerUnit) || 0) *
                (Number(combination?.quantity) || 0),
            ),
          0,
        )
      : roundCurrency(
          (Number(item?.pricePerUnit) || 0) * (Number(item?.quantity) || 0),
        );
    const otherCost = combinations.length
      ? combinations.reduce(
          (total, combination) => total + (Number(combination?.otherCost) || 0),
          0,
        )
      : Number(item?.otherCost) || 0;

    return sum + totalProductCost + otherCost;
  }, 0);

  return (
    <React.Fragment>
      {messageHolder}
      <Form
        autoComplete="off"
        size="large"
        layout="vertical"
        form={form}
        initialValues={{
          ...initialValues,
          isActive: initialValues?.isActive ?? true,
          purchaseDate: initialValues?.purchaseDate
            ? dayjs(initialValues.purchaseDate)
            : dayjs(),
          paymentMethod: initialValues?.paymentMethod || "cash",
          items: Toolbox.isNotEmpty(initialValues?.items)
            ? initialValues.items.map((item) => ({
                ...item,
                itemType:
                  item?.itemType ??
                  (item?.rawMaterialId ? "rawMaterial" : "product"),
                unit: item?.unit ?? item?.product?.unit,
                mode:
                  item?.productId || item?.rawMaterialId ? "existing" : "new",
                entryType: getItemEntryType(item),
              }))
            : [],
        }}
        onFinish={handleFinish}
        onFinishFailed={handleFinishFailed}
        validateMessages={{
          required: "${label} is required!",
        }}
      >
        <Row gutter={[16, 16]}>
          <Col xs={24} md={12}>
            <Form.Item
              name="isActive"
              label="Purchase status"
              valuePropName="checked"
              className="mb-0!"
            >
              <Switch checkedChildren="Active" unCheckedChildren="Inactive" />
            </Form.Item>
          </Col>
          <Col xs={24} md={12}>
            <Form.Item
              name="purchaseDate"
              rules={[
                { required: true, message: "Purchase date is required!" },
              ]}
              className="mb-0!"
            >
              <DatePicker
                className="w-full"
                placeholder="Purchase Date"
                showTime={{ format: "HH:mm" }}
                format="DD/MM/YYYY HH:mm"
              />
            </Form.Item>
          </Col>
          <Col xs={24} md={12}>
            <Form.Item
              name="purchaseType"
              rules={[
                { required: true, message: "Purchase type is required!" },
              ]}
              className="mb-0!"
            >
              <Input placeholder="Purchase Type (e.g. Bangladesh, China)" />
            </Form.Item>
          </Col>
          <Col xs={24}>
            <Form.Item
              name="partyId"
              rules={[{ required: true, message: "Party is required!" }]}
              className="mb-0!"
            >
              <InfiniteScrollSelect<IParty>
                showSearch
                allowClear
                virtual={false}
                placeholder="Party"
                initialOptions={
                  initialValues?.party
                    ? [initialValues.party as IParty]
                    : initialValues?.supplier
                      ? [
                          {
                            id: initialValues.supplier.partyId,
                            name: initialValues.supplier.contactPerson,
                            companyName: initialValues.supplier.companyName,
                            customerType: "B2C",
                            contactNumber: initialValues.supplier.contactNumber,
                          } as IParty,
                        ]
                      : []
                }
                option={({ item: party }) => ({
                  key: party?.id,
                  label: `${party?.companyName || party?.name || party?.contactPerson || "Unnamed party"}${party?.contactNumber ? ` - ${party.contactNumber}` : ""}`,
                  value: party?.id,
                })}
                onChangeSearchTerm={(searchTerm) =>
                  setSupplierSearchTerm(searchTerm)
                }
                query={partiesQuery}
                renderFooter={(searchTerm) => {
                  const partyExists = partiesQuery.data?.pages?.some((page) =>
                    page?.data?.some(
                      (party: IParty) =>
                        party?.companyName
                          ?.toLowerCase()
                          .includes(searchTerm?.toLowerCase()) ||
                        party?.name
                          ?.toLowerCase()
                          .includes(searchTerm?.toLowerCase()) ||
                        party?.contactNumber?.includes(searchTerm),
                    ),
                  );

                  if (!partyExists && searchTerm && searchTerm.length > 2) {
                    return (
                      <Button
                        type="dashed"
                        block
                        icon={<AiOutlinePlus />}
                        onClick={() => {
                          setIsSupplierModalOpen(true);
                          supplierModalForm.setFieldsValue({
                            companyName: searchTerm,
                          });
                        }}
                      >
                        Create Party: {searchTerm}
                      </Button>
                    );
                  }
                  return null;
                }}
              />
            </Form.Item>
          </Col>
          <Col xs={24}>
            <Divider orientation="left" plain>
              Items
            </Divider>
            <Form.List name="items">
              {(fields, { add, remove }) => (
                <div className="flex flex-col gap-2">
                  {fields.map((field, idx) => {
                    const currentItems = watchedItems ?? [];
                    const currentRow = currentItems[idx] ?? {};
                    const [itemType, mode] =
                      getItemEntryType(currentRow).split(":");
                    const isExisting = mode === "existing";
                    const isRawMaterial = itemType === "rawMaterial";
                    const selectedProduct =
                      loadedProducts.find(
                        (product: IProduct) =>
                          product.id === currentRow?.productId,
                      ) ??
                      currentRow?.product ??
                      initialValues?.items?.[idx]?.product;
                    const selectedRawMaterial =
                      loadedRawMaterials.find(
                        (rawMaterial) =>
                          rawMaterial.id === currentRow?.rawMaterialId,
                      ) ??
                      currentRow?.rawMaterial ??
                      initialValues?.items?.[idx]?.rawMaterial;
                    const rawMaterialCombinations =
                      selectedRawMaterial?.combinations ??
                      initialValues?.items?.[idx]?.rawMaterial?.combinations ??
                      [];
                    const variantOptions = isExisting
                      ? findProductVariantOptions(currentRow?.productId)
                      : [];
                    const skus = isExisting
                      ? findProductSkus(currentRow?.productId)
                      : [];
                    const filterSkuOption = (
                      input: string,
                      option: { value?: string | number },
                    ) => {
                      const sku = skus.find(
                        (item) => item.id === option?.value,
                      );
                      const searchTerm = input.toLowerCase();
                      return [
                        sku?.productCode,
                        ...(sku?.values ?? []).flatMap((value) => [
                          value.variant?.title,
                          value.variantOption?.title,
                        ]),
                      ].some((value) =>
                        value?.toLowerCase().includes(searchTerm),
                      );
                    };

                    return (
                      <div
                        key={`${field.key}-${getItemEntryType(currentRow)}`}
                        className="border border-gray-200 rounded-lg p-3 flex flex-col gap-2"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <Form.Item
                            name={[field.name, "entryType"]}
                            className="mb-0! flex-1"
                            initialValue={getItemEntryType(currentRow)}
                          >
                            <Radio.Group
                              size="small"
                              buttonStyle="solid"
                              onChange={(event) =>
                                handleItemEntryChangeFn(idx, event.target.value)
                              }
                            >
                              <Radio.Button value="product:existing">
                                Existing Product
                              </Radio.Button>
                              <Radio.Button value="product:new">
                                New Product
                              </Radio.Button>
                              <Radio.Button value="rawMaterial:existing">
                                Existing Raw Material
                              </Radio.Button>
                              <Radio.Button value="rawMaterial:new">
                                New Raw Material
                              </Radio.Button>
                            </Radio.Group>
                          </Form.Item>
                          <Button
                            type="text"
                            danger
                            icon={<MdOutlineDeleteOutline />}
                            onClick={() => remove(field.name)}
                          />
                        </div>
                        {isExisting ? (
                          <>
                            {isRawMaterial && (
                              <Form.Item
                                name={[field.name, "rawMaterialId"]}
                                rules={[
                                  {
                                    required: true,
                                    message: "Raw material is required!",
                                  },
                                ]}
                                className="mb-0!"
                              >
                                <InfiniteScrollSelect<IRawMaterial>
                                  showSearch
                                  allowClear
                                  virtual={false}
                                  placeholder="Raw material"
                                  initialOptions={
                                    initialValues?.items?.[idx]?.rawMaterial
                                      ? [initialValues.items[idx].rawMaterial]
                                      : []
                                  }
                                  option={({ item }) => ({
                                    key: item.id,
                                    label: `${item.title} (${item.stock} ${item.unit ?? ""} available)`,
                                    value: item.id,
                                  })}
                                  onChange={(rawMaterialId) => {
                                    const rawMaterial = loadedRawMaterials.find(
                                      (entry) => entry.id === rawMaterialId,
                                    );
                                    form.setFields([
                                      {
                                        name: ["items", idx, "itemType"],
                                        value: "rawMaterial",
                                      },
                                      {
                                        name: ["items", idx, "rawMaterial"],
                                        value: rawMaterial ?? null,
                                      },
                                      {
                                        name: ["items", idx, "product"],
                                        value: null,
                                      },
                                      {
                                        name: [
                                          "items",
                                          idx,
                                          "rawMaterialCombinationId",
                                        ],
                                        value: null,
                                      },
                                      {
                                        name: ["items", idx, "productId"],
                                        value: null,
                                      },
                                      {
                                        name: ["items", idx, "variantId"],
                                        value: null,
                                      },
                                      {
                                        name: ["items", idx, "skuId"],
                                        value: null,
                                      },
                                      {
                                        name: ["items", idx, "unit"],
                                        value: rawMaterial?.unit ?? null,
                                      },
                                      {
                                        name: ["items", idx, "combinations"],
                                        value: [],
                                      },
                                    ]);
                                  }}
                                  onChangeSearchTerm={setRawMaterialSearchTerm}
                                  query={rawMaterialsQuery}
                                />
                              </Form.Item>
                            )}
                            {!isRawMaterial && (
                              <Form.Item
                                name={[field.name, "productId"]}
                                rules={[
                                  {
                                    required: true,
                                    message: "Product is required!",
                                  },
                                ]}
                                className="mb-0!"
                              >
                                <Select
                                  showSearch
                                  allowClear
                                  placeholder="Product"
                                  filterOption={false}
                                  loading={productsQuery.isLoading}
                                  getPopupContainer={(trigger) =>
                                    trigger.parentElement!
                                  }
                                  options={Toolbox.toCleanArray([
                                    ...(selectedProduct
                                      ? [selectedProduct]
                                      : []),
                                    ...loadedProducts.filter(
                                      (product) =>
                                        product.id !== selectedProduct?.id,
                                    ),
                                  ]).map((product) => ({
                                    label: `${product.title} (${product.productCode})`,
                                    value: product.id,
                                  }))}
                                  onSearch={setProductSearchTerm}
                                  onPopupScroll={(event) => {
                                    const element = event.currentTarget;
                                    if (
                                      element.scrollTop +
                                        element.clientHeight >=
                                        element.scrollHeight - 16 &&
                                      productsQuery.hasNextPage &&
                                      !productsQuery.isFetchingNextPage
                                    ) {
                                      void productsQuery.fetchNextPage();
                                    }
                                  }}
                                  onChange={(productId) => {
                                    const product = loadedProducts.find(
                                      (item: IProduct) => item.id === productId,
                                    );
                                    setProductSearchTerm(null);
                                    form.setFields([
                                      {
                                        name: ["items", idx, "itemType"],
                                        value: "product",
                                      },
                                      {
                                        name: ["items", idx, "product"],
                                        value: product ?? null,
                                      },
                                      {
                                        name: ["items", idx, "rawMaterial"],
                                        value: null,
                                      },
                                      {
                                        name: ["items", idx, "rawMaterialId"],
                                        value: null,
                                      },
                                      {
                                        name: [
                                          "items",
                                          idx,
                                          "rawMaterialCombinationId",
                                        ],
                                        value: null,
                                      },
                                      {
                                        name: ["items", idx, "variantId"],
                                        value: null,
                                      },
                                      {
                                        name: ["items", idx, "skuId"],
                                        value: null,
                                      },
                                      {
                                        name: ["items", idx, "unit"],
                                        value: product?.unit ?? null,
                                      },
                                      {
                                        name: ["items", idx, "combinations"],
                                        value: [],
                                      },
                                    ]);
                                  }}
                                />
                              </Form.Item>
                            )}
                            {isRawMaterial && (
                              <Form.Item
                                name={[field.name, "rawMaterialCombinationId"]}
                                rules={
                                  rawMaterialCombinations.length > 0
                                    ? [
                                        {
                                          required: true,
                                          message: "Combination is required!",
                                        },
                                      ]
                                    : []
                                }
                                className="mb-0!"
                              >
                                <Select
                                  showSearch
                                  disabled={
                                    rawMaterialCombinations.length === 0
                                  }
                                  placeholder={
                                    rawMaterialCombinations.length
                                      ? "Raw-material combination"
                                      : "No combinations configured"
                                  }
                                  options={rawMaterialCombinations.map(
                                    (combination) => ({
                                      value: combination.id,
                                      label: `${combination.title}${combination.code ? ` (${combination.code})` : ""} - ${combination.stock} ${combination.unit ?? selectedRawMaterial?.unit ?? ""}`,
                                    }),
                                  )}
                                  onChange={(combinationId) => {
                                    const combination =
                                      rawMaterialCombinations.find(
                                        (candidate) =>
                                          candidate.id === combinationId,
                                      );
                                    form.setFieldValue(
                                      ["items", idx, "unit"],
                                      combination?.unit ??
                                        selectedRawMaterial?.unit,
                                    );
                                  }}
                                />
                              </Form.Item>
                            )}
                            {!isRawMaterial && skus.length === 0 && (
                              <Form.Item
                                name={[field.name, "variantId"]}
                                className="mb-0!"
                              >
                                <Select
                                  showSearch
                                  allowClear
                                  placeholder="Variant (optional)"
                                  options={Toolbox.toCleanArray(
                                    variantOptions.map((variant) => ({
                                      key: variant?.id,
                                      label: `${variant?.variant?.title}: ${variant?.variantOption?.title}`,
                                      value: variant?.id,
                                    })),
                                  )}
                                  filterOption={(input, option) =>
                                    String(option?.label ?? "")
                                      .toLowerCase()
                                      .includes(input.toLowerCase())
                                  }
                                />
                              </Form.Item>
                            )}
                            {!isRawMaterial && skus.length > 0 && (
                              <Form.Item
                                name={[field.name, "skuId"]}
                                rules={[
                                  {
                                    required: true,
                                    message: "Combination is required!",
                                  },
                                ]}
                                className="mb-0!"
                              >
                                <Select
                                  showSearch
                                  placeholder="Sellable combination"
                                  options={skus.map((sku) => ({
                                    value: sku.id,
                                    label: `${sku.productCode} - ${(
                                      sku.values ?? []
                                    )
                                      .map(
                                        (value) => value.variantOption?.title,
                                      )
                                      .join(" / ")}`,
                                  }))}
                                  filterOption={filterSkuOption}
                                  onChange={() => {
                                    form.setFieldValue(
                                      ["items", idx, "variantId"],
                                      null,
                                    );
                                  }}
                                />
                              </Form.Item>
                            )}
                          </>
                        ) : isRawMaterial ? (
                          <>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                              <Form.Item
                                name={[field.name, "rawMaterialName"]}
                                rules={[
                                  {
                                    required: true,
                                    message: "Raw material name is required!",
                                  },
                                ]}
                                className="mb-0!"
                              >
                                <Input placeholder="New Raw Material Name" />
                              </Form.Item>
                              {!!currentRow?.combinations?.length && (
                                <Form.Item
                                  name={[field.name, "unit"]}
                                  className="mb-0!"
                                >
                                  <Input placeholder="Unit (kg, meter, pcs)" />
                                </Form.Item>
                              )}
                            </div>
                            {!currentRow?.combinations?.length && (
                              <div className="grid grid-cols-1 md:grid-cols-4 gap-2">
                                <Form.Item
                                  name={[field.name, "quantity"]}
                                  rules={[
                                    {
                                      required: true,
                                      message: "Quantity is required!",
                                    },
                                  ]}
                                  className="mb-0!"
                                >
                                  <InputNumber
                                    className="w-full!"
                                    placeholder="Quantity"
                                    min={0.001}
                                    precision={3}
                                  />
                                </Form.Item>
                                <Form.Item
                                  name={[field.name, "unit"]}
                                  className="mb-0!"
                                >
                                  <Input placeholder="Unit (kg, meter, pcs)" />
                                </Form.Item>
                                <Form.Item
                                  name={[field.name, "pricePerUnit"]}
                                  rules={[
                                    {
                                      required: true,
                                      message: "Price per unit is required!",
                                    },
                                  ]}
                                  className="mb-0!"
                                >
                                  <InputNumber
                                    className="w-full!"
                                    placeholder="Price per Unit"
                                    min={0}
                                    precision={2}
                                  />
                                </Form.Item>
                                <Form.Item
                                  name={[field.name, "otherCost"]}
                                  className="mb-0!"
                                >
                                  <InputNumber
                                    className="w-full!"
                                    placeholder="Other Cost"
                                    min={0}
                                    precision={2}
                                  />
                                </Form.Item>
                              </div>
                            )}
                            <Divider plain>
                              New raw-material combinations (optional)
                            </Divider>
                            <Form.List name={[field.name, "combinations"]}>
                              {(combinationFields, { add, remove }) => (
                                <div className="flex flex-col gap-2">
                                  {combinationFields.map((combinationField) => (
                                    <div
                                      key={combinationField.key}
                                      className="grid grid-cols-1 md:grid-cols-3 gap-2 items-start"
                                    >
                                      <Form.Item
                                        name={[combinationField.name, "name"]}
                                        rules={[
                                          {
                                            required: true,
                                            message:
                                              "Combination name is required!",
                                          },
                                        ]}
                                        className="mb-0!"
                                      >
                                        <Input placeholder="Combination name" />
                                      </Form.Item>
                                      <Form.Item
                                        name={[
                                          combinationField.name,
                                          "productCode",
                                        ]}
                                        className="mb-0!"
                                      >
                                        <Input placeholder="Code (optional)" />
                                      </Form.Item>
                                      <Form.Item
                                        name={[combinationField.name, "unit"]}
                                        className="mb-0!"
                                      >
                                        <Input placeholder="Unit (optional)" />
                                      </Form.Item>
                                      <Form.Item
                                        name={[
                                          combinationField.name,
                                          "quantity",
                                        ]}
                                        rules={[{ required: true }]}
                                        className="mb-0!"
                                      >
                                        <InputNumber
                                          min={0.001}
                                          precision={3}
                                          placeholder="Quantity"
                                          className="w-full!"
                                        />
                                      </Form.Item>
                                      <Form.Item
                                        name={[
                                          combinationField.name,
                                          "pricePerUnit",
                                        ]}
                                        rules={[{ required: true }]}
                                        className="mb-0!"
                                      >
                                        <InputNumber
                                          min={0}
                                          precision={2}
                                          placeholder="Price per Unit"
                                          className="w-full!"
                                        />
                                      </Form.Item>
                                      <Form.Item
                                        name={[
                                          combinationField.name,
                                          "otherCost",
                                        ]}
                                        className="mb-0!"
                                      >
                                        <InputNumber
                                          min={0}
                                          precision={2}
                                          placeholder="Other cost"
                                          className="w-full!"
                                        />
                                      </Form.Item>
                                      <Button
                                        type="text"
                                        danger
                                        icon={<MdOutlineDeleteOutline />}
                                        onClick={() =>
                                          remove(combinationField.name)
                                        }
                                      >
                                        Remove
                                      </Button>
                                    </div>
                                  ))}
                                  <Button
                                    block
                                    type="dashed"
                                    onClick={() => add({ otherCost: 0 })}
                                  >
                                    Add raw-material combination
                                  </Button>
                                </div>
                              )}
                            </Form.List>
                          </>
                        ) : (
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                            <Form.Item
                              name={[field.name, "productName"]}
                              rules={[
                                {
                                  required: true,
                                  message: "Product name is required!",
                                },
                              ]}
                              className="mb-0!"
                            >
                              <Input placeholder="New Product Name" />
                            </Form.Item>
                            <Form.Item
                              name={[field.name, "productCode"]}
                              rules={[
                                {
                                  required: true,
                                  message: "Product code is required!",
                                },
                              ]}
                              className="mb-0!"
                            >
                              <Input placeholder="New Product Code" />
                            </Form.Item>
                            <Form.Item
                              name={[field.name, "unit"]}
                              rules={[
                                {
                                  required: true,
                                  message: "Unit is required!",
                                },
                              ]}
                              className="mb-0!"
                            >
                              <Input placeholder="Unit" />
                            </Form.Item>
                          </div>
                        )}
                        {(isExisting ||
                          (!isRawMaterial &&
                            !currentRow?.combinations?.length)) && (
                          <div
                            className={`grid grid-cols-1 ${isExisting ? "md:grid-cols-4" : "md:grid-cols-3"} gap-2`}
                          >
                            <Form.Item
                              name={[field.name, "quantity"]}
                              rules={[
                                {
                                  required: true,
                                  message: "Quantity is required!",
                                },
                              ]}
                              className="mb-0!"
                            >
                              <InputNumber
                                className="w-full!"
                                placeholder="Quantity"
                                min={isRawMaterial ? 0.001 : 1}
                                precision={isRawMaterial ? 3 : 0}
                              />
                            </Form.Item>
                            {isExisting && (
                              <Form.Item
                                name={[field.name, "unit"]}
                                className="mb-0!"
                              >
                                <Input
                                  placeholder="Unit"
                                  value={
                                    currentRow?.unit ??
                                    selectedProduct?.unit ??
                                    selectedRawMaterial?.unit
                                  }
                                  readOnly
                                />
                              </Form.Item>
                            )}
                            <Form.Item
                              name={[field.name, "pricePerUnit"]}
                              rules={[
                                {
                                  required: true,
                                  message: "Price per unit is required!",
                                },
                              ]}
                              className="mb-0!"
                            >
                              <InputNumber
                                className="w-full!"
                                placeholder="Price per Unit"
                                min={0}
                                precision={2}
                              />
                            </Form.Item>
                            <Form.Item
                              name={[field.name, "otherCost"]}
                              className="mb-0!"
                            >
                              <InputNumber
                                className="w-full!"
                                placeholder="Other Cost"
                                min={0}
                                precision={2}
                              />
                            </Form.Item>
                          </div>
                        )}
                        {!isExisting && !isRawMaterial && (
                          <>
                            <Divider plain>Sellable combinations</Divider>
                            <Form.List name={[field.name, "combinations"]}>
                              {(
                                skuFields,
                                { add: addSku, remove: removeSku },
                              ) => (
                                <div className="flex flex-col gap-2">
                                  {skuFields.map(
                                    (skuField, combinationIndex) => {
                                      const combination =
                                        currentRow?.combinations?.[
                                          combinationIndex
                                        ] ?? {};
                                      const quantity =
                                        Number(combination.quantity) || 0;
                                      const sourcingPrice =
                                        quantity > 0
                                          ? (Number(
                                              combination.pricePerUnit || 0,
                                            ) *
                                              quantity +
                                              Number(
                                                combination.otherCost || 0,
                                              )) /
                                            quantity
                                          : 0;
                                      const totalCost = roundCurrency(
                                        (Number(combination.pricePerUnit) ||
                                          0) *
                                          quantity +
                                          (Number(combination.otherCost) || 0),
                                      );

                                      return (
                                        <div
                                          key={skuField.key}
                                          className="border border-blue-200 rounded-lg p-3 flex flex-col gap-2"
                                        >
                                          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                                            <Form.Item
                                              name={[
                                                skuField.name,
                                                "productCode",
                                              ]}
                                              rules={[
                                                {
                                                  required: true,
                                                  message:
                                                    "SKU/Combination code is required!",
                                                },
                                              ]}
                                              className="!mb-0"
                                            >
                                              <Input placeholder="SKU/Combination code" />
                                            </Form.Item>
                                            <Form.Item
                                              name={[skuField.name, "quantity"]}
                                              rules={[
                                                {
                                                  required: true,
                                                  message:
                                                    "Combination quantity is required!",
                                                },
                                              ]}
                                              className="!mb-0"
                                            >
                                              <InputNumber
                                                className="w-full!"
                                                min={1}
                                                precision={0}
                                                placeholder="Quantity"
                                              />
                                            </Form.Item>
                                            <Form.Item
                                              name={[
                                                skuField.name,
                                                "pricePerUnit",
                                              ]}
                                              rules={[
                                                {
                                                  required: true,
                                                  message:
                                                    "Price per unit is required!",
                                                },
                                              ]}
                                              className="!mb-0"
                                            >
                                              <InputNumber
                                                className="w-full!"
                                                min={0}
                                                precision={2}
                                                placeholder="Price per Unit"
                                              />
                                            </Form.Item>
                                            <Form.Item
                                              name={[
                                                skuField.name,
                                                "otherCost",
                                              ]}
                                              className="!mb-0"
                                            >
                                              <InputNumber
                                                className="w-full!"
                                                min={0}
                                                precision={2}
                                                placeholder="Other Cost"
                                              />
                                            </Form.Item>
                                            <Input
                                              value={`Total: ${totalCost.toFixed(2)} | Sourcing Price: ${sourcingPrice.toFixed(2)}`}
                                              readOnly
                                            />
                                            <Button
                                              type="text"
                                              danger
                                              icon={<MdOutlineDeleteOutline />}
                                              onClick={() =>
                                                removeSku(skuField.name)
                                              }
                                            />
                                          </div>
                                          <Form.List
                                            name={[skuField.name, "values"]}
                                          >
                                            {(
                                              valueFields,
                                              {
                                                add: addValue,
                                                remove: removeValue,
                                              },
                                            ) => (
                                              <div className="flex flex-col gap-2">
                                                {valueFields.map(
                                                  (valueField, valueIndex) => {
                                                    const values =
                                                      combination.values ?? [];
                                                    const value =
                                                      values[valueIndex] ?? {};
                                                    return (
                                                      <div
                                                        key={valueField.key}
                                                        className="grid grid-cols-[1fr_1fr_auto] gap-2 items-center"
                                                      >
                                                        <Form.Item
                                                          name={[
                                                            valueField.name,
                                                            "variantId",
                                                          ]}
                                                          rules={[
                                                            { required: true },
                                                          ]}
                                                          className="!mb-0"
                                                        >
                                                          <Select
                                                            showSearch
                                                            placeholder="Attribute"
                                                            options={allVariants.map(
                                                              (variant) => ({
                                                                label:
                                                                  variant.title,
                                                                value:
                                                                  variant.id,
                                                              }),
                                                            )}
                                                            filterOption={
                                                              filterVariantOption
                                                            }
                                                            onChange={() => {
                                                              const next = [
                                                                ...(form.getFieldValue(
                                                                  [
                                                                    "items",
                                                                    idx,
                                                                    "combinations",
                                                                    combinationIndex,
                                                                    "values",
                                                                  ],
                                                                ) ?? []),
                                                              ];
                                                              next[valueIndex] =
                                                                {
                                                                  ...next[
                                                                    valueIndex
                                                                  ],
                                                                  variantOptionId:
                                                                    undefined,
                                                                };
                                                              form.setFieldValue(
                                                                [
                                                                  "items",
                                                                  idx,
                                                                  "combinations",
                                                                  combinationIndex,
                                                                  "values",
                                                                ],
                                                                next,
                                                              );
                                                            }}
                                                          />
                                                        </Form.Item>
                                                        <Form.Item
                                                          name={[
                                                            valueField.name,
                                                            "variantOptionId",
                                                          ]}
                                                          rules={[
                                                            { required: true },
                                                          ]}
                                                          className="!mb-0"
                                                        >
                                                          <Select
                                                            showSearch
                                                            placeholder="Option"
                                                            options={Toolbox.toCleanArray(
                                                              findVariantOptions(
                                                                value.variantId,
                                                              ).map(
                                                                (option) => ({
                                                                  label:
                                                                    option.title,
                                                                  value:
                                                                    option.id,
                                                                }),
                                                              ),
                                                            )}
                                                          />
                                                        </Form.Item>
                                                        <Button
                                                          type="text"
                                                          danger
                                                          icon={
                                                            <MdOutlineDeleteOutline />
                                                          }
                                                          onClick={() =>
                                                            removeValue(
                                                              valueField.name,
                                                            )
                                                          }
                                                        />
                                                      </div>
                                                    );
                                                  },
                                                )}
                                                <Button
                                                  type="dashed"
                                                  onClick={() => addValue({})}
                                                >
                                                  Add attribute
                                                </Button>
                                              </div>
                                            )}
                                          </Form.List>
                                        </div>
                                      );
                                    },
                                  )}
                                  <Button
                                    block
                                    type="dashed"
                                    onClick={() => addSku({ values: [] })}
                                  >
                                    Add combination
                                  </Button>
                                </div>
                              )}
                            </Form.List>
                            <Divider plain>Legacy variants</Divider>
                            <Form.List name={[field.name, "variants"]}>
                              {(
                                variantFields,
                                { add: addVariant, remove: removeVariant },
                              ) => (
                                <div className="flex flex-col gap-2">
                                  {variantFields.map((variantField) => {
                                    const variants =
                                      form.getFieldValue([
                                        "items",
                                        idx,
                                        "variants",
                                      ]) ?? [];
                                    const variant =
                                      variants[variantField.name] ?? {};
                                    return (
                                      <div
                                        key={variantField.key}
                                        className="grid grid-cols-[1fr_1fr_1fr_auto] gap-2 items-center"
                                      >
                                        <Form.Item
                                          name={[
                                            variantField.name,
                                            "variantId",
                                          ]}
                                          rules={[{ required: true }]}
                                          className="!mb-0"
                                        >
                                          <Select
                                            showSearch
                                            placeholder="Variant"
                                            options={allVariants.map(
                                              (item) => ({
                                                label: item.title,
                                                value: item.id,
                                              }),
                                            )}
                                            filterOption={filterVariantOption}
                                          />
                                        </Form.Item>
                                        <Form.Item
                                          name={[
                                            variantField.name,
                                            "variantOptionId",
                                          ]}
                                          rules={[{ required: true }]}
                                          className="!mb-0"
                                        >
                                          <Select
                                            showSearch
                                            placeholder="Variant option"
                                            options={Toolbox.toCleanArray(
                                              findVariantOptions(
                                                variant.variantId,
                                              ).map((option) => ({
                                                label: option.title,
                                                value: option.id,
                                              })),
                                            )}
                                            filterOption={(input, option) =>
                                              String(option?.label ?? "")
                                                .toLowerCase()
                                                .includes(input.toLowerCase())
                                            }
                                          />
                                        </Form.Item>
                                        <Form.Item
                                          name={[
                                            variantField.name,
                                            "stockQuantity",
                                          ]}
                                          className="!mb-0"
                                        >
                                          <InputNumber
                                            className="w-full!"
                                            min={0}
                                            precision={0}
                                            placeholder="Stock"
                                          />
                                        </Form.Item>
                                        <Button
                                          type="text"
                                          danger
                                          icon={<MdOutlineDeleteOutline />}
                                          onClick={() =>
                                            removeVariant(variantField.name)
                                          }
                                        />
                                      </div>
                                    );
                                  })}
                                  <Button
                                    block
                                    type="dashed"
                                    onClick={() => addVariant({})}
                                  >
                                    Add variant
                                  </Button>
                                </div>
                              )}
                            </Form.List>
                          </>
                        )}
                      </div>
                    );
                  })}
                  <Button
                    block
                    type="dashed"
                    icon={<AiOutlinePlus />}
                    onClick={() =>
                      add({
                        itemType: "product",
                        mode: "existing",
                        entryType: "product:existing",
                      })
                    }
                  >
                    Add Item
                  </Button>
                </div>
              )}
            </Form.List>
          </Col>
          <Col xs={12}>
            <Form.Item
              name="paidAmount"
              rules={[{ required: true, message: "Paid amount is required!" }]}
              className="mb-0!"
            >
              <InputNumber
                className="w-full!"
                placeholder="Paid Amount"
                min={0}
                precision={2}
              />
            </Form.Item>
          </Col>
          <Col xs={12}>
            <Form.Item
              name="paymentMethod"
              className="!mb-0"
              rules={[
                { required: true, message: "Payment method is required!" },
              ]}
            >
              <Select
                placeholder="Payment Method"
                options={ENUM_PAYMENT_METHODS.map((method) => ({
                  value: method,
                  label: method,
                }))}
              />
            </Form.Item>
          </Col>
          <Col xs={24}>
            <Form.Item
              name="purchasedById"
              rules={[{ required: true, message: "Purchased by is required!" }]}
              className="mb-0!"
            >
              <InfiniteScrollSelect<IEmployee>
                showSearch
                allowClear
                virtual={false}
                placeholder="Purchased By"
                initialOptions={
                  purchaserQuery.data?.data ? [purchaserQuery.data.data] : []
                }
                option={({ item: user }) => ({
                  key: user?.id,
                  label: user?.name || user?.email,
                  value: user?.id,
                })}
                onChangeSearchTerm={(searchTerm) =>
                  setUserSearchTerm(searchTerm)
                }
                query={employeeQuery}
              />
            </Form.Item>
          </Col>
          <Col xs={24}>
            <Form.Item name="note" className="mb-0!">
              <Input.TextArea rows={3} placeholder="Note (optional)" />
            </Form.Item>
          </Col>
          <Col xs={24}>
            <div className="flex justify-between border-t border-gray-200 pt-2 text-sm">
              <span>Total Purchase Amount</span>
              <span className="font-semibold">
                {Number(totalPurchaseAmount || 0).toFixed(2)}
              </span>
            </div>
          </Col>
          <Col xs={24}>
            <Form.Item className="text-right mb-0!">
              <Button loading={isLoading} type="primary" htmlType="submit">
                {formType === "create" ? "Submit" : "Update"}
              </Button>
            </Form.Item>
          </Col>
        </Row>
      </Form>

      <Modal
        title="Create New Party"
        open={isSupplierModalOpen}
        onCancel={() => {
          setIsSupplierModalOpen(false);
          supplierModalForm.resetFields();
        }}
        footer={[
          <Button
            key="cancel"
            onClick={() => {
              setIsSupplierModalOpen(false);
              supplierModalForm.resetFields();
            }}
          >
            Cancel
          </Button>,
          <Button
            key="submit"
            type="primary"
            loading={partyCreateFn.isPending}
            onClick={() => {
              supplierModalForm.validateFields().then((values) => {
                partyCreateFn.mutate(values, {
                  onSuccess: (res) => {
                    if (res.success) {
                      messageApi.success("Party created successfully");
                      setIsSupplierModalOpen(false);
                      supplierModalForm.resetFields();
                      form.setFieldsValue({ partyId: res.data.id });
                      // Refresh supplier list
                      partiesQuery.refetch();
                    } else {
                      messageApi.error(res.message);
                    }
                  },
                });
              });
            }}
          >
            Create Party
          </Button>,
        ]}
      >
        <Form form={supplierModalForm} layout="vertical">
          <Form.Item name="name">
            <Input placeholder="Person name (optional)" />
          </Form.Item>
          <Form.Item name="companyName">
            <Input placeholder="Company name" />
          </Form.Item>
          <Form.Item name="contactNumber" rules={[]}>
            <Input placeholder="Contact Number (optional)" />
          </Form.Item>
          <Form.Item name="contactPerson">
            <Input placeholder="Contact Person (optional)" />
          </Form.Item>
          <Form.Item name="email">
            <Input placeholder="Email (optional)" />
          </Form.Item>
          <Form.Item name="address">
            <Input placeholder="Address (optional)" />
          </Form.Item>
        </Form>
      </Modal>
    </React.Fragment>
  );
};

export default PurchasesForm;
