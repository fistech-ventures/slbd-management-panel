import InfiniteScrollSelect from "@base/components/InfiniteScrollSelect";
import { Toolbox } from "@lib/utils";
import { ENUM_PAYMENT_METHODS, ENUM_CUSTOMER_TYPES } from "@lib/constant";
import { PartiesHooks } from "@modules/parties/lib/hooks";
import { IParty } from "@modules/parties/lib/interfaces";
import { ProductsHooks } from "@modules/products/lib/hooks";
import { IProduct } from "@modules/products/lib/interfaces";
import { RawMaterialsHooks } from "@modules/raw-materials/lib/hooks";
import { IRawMaterial } from "@modules/raw-materials/lib/interfaces";
import { EmployeesHooks } from "@modules/employees/lib/hooks";
import { IEmployee } from "@modules/employees/lib/interfaces";
import {
  Button,
  Checkbox,
  Col,
  DatePicker,
  Divider,
  Form,
  FormInstance,
  Input,
  InputNumber,
  Modal,
  Row,
  Select,
  message,
} from "antd";
import dayjs from "dayjs";
import React, { useEffect, useRef, useState } from "react";
import { AiOutlinePlus } from "react-icons/ai";
import { MdOutlineDeleteOutline } from "react-icons/md";
import { ISaleCreate } from "../lib/interfaces";

interface IProps {
  isLoading: boolean;
  form: FormInstance;
  formType?: "create" | "update";
  initialValues?: any;
  onFinish: (values: ISaleCreate) => void;
  backendError?: string | null;
}

const SalesForm: React.FC<IProps> = ({
  isLoading,
  form,
  formType = "create",
  initialValues,
  onFinish,
  backendError,
}) => {
  const [messageApi, messageHolder] = message.useMessage();
  const [customerSearchTerm, setCustomerSearchTerm] = useState(null);
  const [productSearchTerm, setProductSearchTerm] = useState(null);
  const [rawMaterialSearchTerm, setRawMaterialSearchTerm] = useState(null);
  const [employeeSearchTerm, setEmployeeSearchTerm] = useState(null);
  const hasInitializedValues = useRef(false);
  const initializedRecordId = useRef(initialValues?.id);
  const watchedItems = Form.useWatch("items", form) || [];
  const [isCustomerModalOpen, setIsCustomerModalOpen] = useState(false);
  const [customerModalForm] = Form.useForm();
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

  useEffect(() => {
    // Only sync the form when initialValues change and there's no backend error,
    // otherwise a parent re-render (e.g. after creating a customer) would wipe
    // the selection made by the user or by the create modal.
    const recordChanged = initializedRecordId.current !== initialValues?.id;

    if (
      initialValues &&
      !backendError &&
      (!hasInitializedValues.current || recordChanged)
    ) {
      form.setFieldsValue({
        ...initialValues,
        partyId: initialValues?.partyId ?? initialValues?.customer?.partyId,
        soldById: initialValues?.soldById,
        date: initialValues?.date ? dayjs(initialValues.date) : dayjs(),
        paymentMethod: initialValues?.paymentMethod || "cash",
        shippingTo:
          initialValues?.shippingTo ??
          initialValues?.customer?.companyName ??
          initialValues?.customer?.name ??
          "",
        shippingAddress:
          initialValues?.shippingAddress ??
          initialValues?.customer?.address ??
          "",
        shippingContact:
          initialValues?.shippingContact ??
          initialValues?.customer?.contactNumber ??
          "",
        showCustomerPhone: initialValues?.showCustomerPhone ?? true,
        showShippingPhone: initialValues?.showShippingPhone ?? true,
        items: Toolbox.isNotEmpty(initialValues?.items)
          ? initialValues.items.map((item) => ({
              ...item,
              itemType:
                item.itemType ??
                (item.description && !item.productId && !item.rawMaterialId
                  ? "service"
                  : item.rawMaterialId
                    ? "rawMaterial"
                    : "product"),
              amount: Number(
                item.amount ?? item.totalAmount ?? item.sellingPrice ?? 0,
              ),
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
      searchTerm: customerSearchTerm,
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

  const employeesQuery = EmployeesHooks.useFindInfinite({
    options: {
      limit: 20,
      searchTerm: employeeSearchTerm,
    },
  });
  const soldByQuery = EmployeesHooks.useFindById({
    id: initialValues?.soldById,
    config: {
      queryKey: [],
      enabled: !!initialValues?.soldById && !initialValues?.soldBy,
    },
  });

  const loadedProducts =
    productsQuery.data?.pages?.flatMap((page) => page?.data ?? []) ?? [];
  const loadedParties =
    partiesQuery.data?.pages?.flatMap((page) => page?.data ?? []) ?? [];
  const loadedRawMaterials =
    rawMaterialsQuery.data?.pages?.flatMap((page) => page?.data ?? []) ?? [];
  const selectedEmployee = initialValues?.soldBy ?? soldByQuery.data?.data;

  const findProductVariantOptions = (productId: string) => {
    const product = loadedProducts.find(
      (item: IProduct) => item.id === productId,
    );
    return product?.variants ?? [];
  };

  const findProductSkus = (productId: string) =>
    loadedProducts.find((item: IProduct) => item.id === productId)?.skus ?? [];

  const totalAmount = watchedItems?.reduce(
    (sum: number, item: any) =>
      sum +
      (item?.itemType === "service"
        ? Number(item?.amount) || 0
        : (Number(item?.quantity) || 0) * (Number(item?.sellingPrice) || 0)),
    0,
  );
  const discount = Number(Form.useWatch("discount", form)) || 0;
  const vatEnabled = !!Form.useWatch("vatEnabled", form);
  const aitEnabled = !!Form.useWatch("aitEnabled", form);
  const taxableAmount = (totalAmount || 0) - discount;
  const vatAmount = vatEnabled ? Math.round(taxableAmount * 10) / 100 : 0;
  const aitAmount = aitEnabled ? Math.round(taxableAmount * 5) / 100 : 0;
  const grandTotal = taxableAmount + vatAmount;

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
          partyId: initialValues?.partyId ?? initialValues?.customer?.partyId,
          soldById: initialValues?.soldById,
          date: initialValues?.date ? dayjs(initialValues.date) : dayjs(),
          paymentMethod: initialValues?.paymentMethod || "cash",
          shippingTo:
            initialValues?.shippingTo ??
            initialValues?.customer?.companyName ??
            initialValues?.customer?.name ??
            "",
          shippingAddress:
            initialValues?.shippingAddress ??
            initialValues?.customer?.address ??
            "",
          shippingContact:
            initialValues?.shippingContact ??
            initialValues?.customer?.contactNumber ??
            "",
          showCustomerPhone: initialValues?.showCustomerPhone ?? true,
          showShippingPhone: initialValues?.showShippingPhone ?? true,
          items: Toolbox.isNotEmpty(initialValues?.items)
          ? initialValues.items.map((item) => ({
              ...item,
              itemType:
                item.itemType ??
                (item.description && !item.productId && !item.rawMaterialId
                  ? "service"
                  : item.rawMaterialId
                    ? "rawMaterial"
                    : "product"),
              amount: Number(
                item.amount ?? item.totalAmount ?? item.sellingPrice ?? 0,
              ),
            }))
          : [],
        }}
        onFinish={(values) => {
          const submittedValues = {
            ...values,
            date: dayjs(values.date).toISOString(),
            discount: Number(values.discount) || 0,
            paidAmount: Number(values.paidAmount) || 0,
            vatEnabled: !!values.vatEnabled,
            aitEnabled: !!values.aitEnabled,
            showCustomerPhone: values.showCustomerPhone !== false,
            showShippingPhone: values.showShippingPhone !== false,
            items: (values.items ?? []).map((item) =>
              item.itemType === "service"
                ? {
                    itemType: "service",
                    description: String(item.description ?? "").trim(),
                    amount: Number(item.amount) || 0,
                    quantity: 1,
                    sellingPrice: Number(item.amount) || 0,
                  }
                : {
                    itemType: item.itemType ?? "product",
                    ...(item.itemType === "rawMaterial"
                      ? {
                          rawMaterialId: item.rawMaterialId,
                          rawMaterialCombinationId:
                            item.rawMaterialCombinationId,
                        }
                      : {
                          productId: item.productId,
                          variantId: item.variantId,
                          skuId: item.skuId,
                        }),
                    quantity: item.quantity,
                    sellingPrice: item.sellingPrice,
                  },
            ),
          };
          onFinish(
            formType === "update"
              ? Toolbox.pickTouchedFields(form, submittedValues)
              : submittedValues,
          );
        }}
        onFinishFailed={handleFinishFailed}
        validateMessages={{
          required: "${label} is required!",
        }}
      >
        <Row gutter={[16, 16]}>
          <Col xs={24} md={12}>
            <Form.Item
              name="date"
              rules={[{ required: true, message: "Date is required!" }]}
              className="mb-0!"
            >
              <DatePicker
                className="w-full"
                placeholder="Date"
                showTime={{ format: "HH:mm" }}
                format="DD/MM/YYYY HH:mm"
              />
            </Form.Item>
          </Col>
          <Col xs={24} md={12}>
            <Form.Item
              name="paymentMethod"
              rules={[
                { required: true, message: "Payment method is required!" },
              ]}
              className="mb-0!"
            >
              <Select
                showSearch
                placeholder="Payment Method"
                options={ENUM_PAYMENT_METHODS.map((method) => ({
                  key: method,
                  label: method,
                  value: method,
                }))}
              />
            </Form.Item>
          </Col>
          <Col xs={12}>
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
                    : initialValues?.customer
                      ? [
                          {
                            id: initialValues.customer.partyId,
                            name: initialValues.customer.name,
                            companyName: initialValues.customer.companyName,
                            customerType: initialValues.customer.customerType,
                            contactNumber: initialValues.customer.contactNumber,
                            address: initialValues.customer.address,
                          } as IParty,
                        ]
                      : []
                }
                option={({ item: party }) => ({
                  key: party?.id,
                  label: `${party?.companyName || party?.name || party?.contactPerson || "Unnamed party"}${party?.contactNumber ? ` - ${party.contactNumber}` : ""}`,
                  value: party?.id,
                })}
                onChange={(partyId) => {
                  const party =
                    loadedParties.find((item) => item.id === partyId) ??
                    (initialValues?.party?.id === partyId
                      ? initialValues.party
                      : initialValues?.customer?.partyId === partyId
                        ? initialValues.customer
                        : undefined);
                  form.setFieldsValue({
                    shippingTo: party
                      ? party.companyName ||
                        party.name ||
                        party.contactPerson ||
                        ""
                      : "",
                    shippingAddress: party?.address ?? "",
                    shippingContact: party?.contactNumber ?? "",
                  });
                }}
                onChangeSearchTerm={(searchTerm) =>
                  setCustomerSearchTerm(searchTerm)
                }
                query={partiesQuery}
                renderFooter={(searchTerm) => {
                  const partyExists = partiesQuery.data?.pages?.some((page) =>
                    page?.data?.some(
                      (party: IParty) =>
                        party?.name
                          ?.toLowerCase()
                          .includes(searchTerm?.toLowerCase()) ||
                        party?.companyName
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
                          setIsCustomerModalOpen(true);
                          customerModalForm.setFieldsValue({
                            name: searchTerm,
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
          <Col xs={12}>
            <Form.Item name="poNumber" className="mb-0!">
              <Input
                className="w-full"
                placeholder="PO Number (optional)"
                maxLength={100}
              />
            </Form.Item>
          </Col>
          <Col xs={12}>
            <Form.Item
              name="soldById"
              rules={[{ required: true, message: "Employee is required!" }]}
              className="mb-0!"
            >
              <InfiniteScrollSelect<IEmployee>
                showSearch
                allowClear
                virtual={false}
                placeholder="Sold By (Employee)"
                initialOptions={selectedEmployee ? [selectedEmployee] : []}
                option={({ item: employee }) => ({
                  key: employee?.id,
                  label: `${employee?.name || "Employee"}${employee?.employeeId ? ` (${employee.employeeId})` : ""}`,
                  value: employee?.id,
                })}
                onChangeSearchTerm={(searchTerm) =>
                  setEmployeeSearchTerm(searchTerm)
                }
                query={employeesQuery}
              />
            </Form.Item>
          </Col>

          <Col xs={12}>
            <Form.Item
              name="shippingTo"
              rules={[{ required: true, message: "Shipping to is required!" }]}
              className="mb-0!"
            >
              <Input className="w-full" placeholder="Shipping to" />
            </Form.Item>
          </Col>
          <Col xs={12}>
            <Form.Item
              name="shippingAddress"
              rules={[
                { required: true, message: "Shipping address is required!" },
              ]}
              className="mb-0!"
            >
              <Input className="w-full" placeholder="Shipping Address" />
            </Form.Item>
          </Col>
          <Col xs={12}>
            <Form.Item
              name="shippingContact"
              rules={[
                {
                  required: true,
                  message: "Shipping contact number is required!",
                },
              ]}
              className="mb-0!"
            >
              <Input className="w-full" placeholder="Shipping Contact Number" />
            </Form.Item>
          </Col>
          <Col xs={12}>
            <Form.Item
              name="showCustomerPhone"
              valuePropName="checked"
              className="mb-0!"
            >
              <Checkbox>Print customer phone on invoice/challan</Checkbox>
            </Form.Item>
          </Col>
          <Col xs={12}>
            <Form.Item
              name="showShippingPhone"
              valuePropName="checked"
              className="mb-0!"
            >
              <Checkbox>Print shipping phone on invoice/challan</Checkbox>
            </Form.Item>
          </Col>
          <Col xs={24}>
            <Form.Item name="note" className="mb-0!">
              <Input.TextArea rows={3} placeholder="Note (optional)" />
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
                    const isRawMaterial =
                      currentRow?.itemType === "rawMaterial";
                    const isService = currentRow?.itemType === "service";
                    const selectedRawMaterial =
                      loadedRawMaterials.find(
                        (rawMaterial) =>
                          rawMaterial.id === currentRow?.rawMaterialId,
                      ) ?? initialValues?.items?.[idx]?.rawMaterial;
                    const rawMaterialCombinations =
                      selectedRawMaterial?.combinations ?? [];
                    const variantOptions = findProductVariantOptions(
                      currentRow?.productId,
                    );
                    const skus = findProductSkus(currentRow?.productId);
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
                        key={field.key}
                        className="border border-gray-200 rounded-lg p-3 flex flex-col gap-2"
                      >
                        <Form.Item
                          {...field}
                          name={[field.name, "itemType"]}
                          initialValue="product"
                          className="mb-0!"
                        >
                          <Select
                            options={[
                              { label: "Finished product", value: "product" },
                              { label: "Raw material", value: "rawMaterial" },
                              { label: "Service / manual charge", value: "service" },
                            ]}
                            onChange={(itemType) => {
                              const items = [
                                ...(form.getFieldValue("items") || []),
                              ];
                              items[idx] = {
                                ...items[idx],
                                itemType,
                                productId: null,
                                rawMaterialId: null,
                                rawMaterialCombinationId: null,
                                variantId: null,
                                skuId: null,
                                description: undefined,
                                amount: undefined,
                              };
                              form.setFieldsValue({ items });
                            }}
                          />
                        </Form.Item>
                        <div className="flex items-center justify-between gap-2">
                          {isService ? (
                            <div className="grid flex-1 grid-cols-2 gap-2">
                              <Form.Item
                                {...field}
                                name={[field.name, "description"]}
                                rules={[
                                  {
                                    required: true,
                                    message: "Service description is required!",
                                  },
                                ]}
                                className="mb-0!"
                              >
                                <Input placeholder="Service description" />
                              </Form.Item>
                              <Form.Item
                                {...field}
                                name={[field.name, "amount"]}
                                rules={[
                                  {
                                    required: true,
                                    message: "Service amount is required!",
                                  },
                                ]}
                                className="mb-0!"
                              >
                                <InputNumber
                                  className="w-full!"
                                  placeholder="Amount"
                                  min={0}
                                  precision={2}
                                />
                              </Form.Item>
                            </div>
                          ) : isRawMaterial ? (
                            <Form.Item
                              {...field}
                              name={[field.name, "rawMaterialId"]}
                              rules={[
                                {
                                  required: true,
                                  message: "Raw material is required!",
                                },
                              ]}
                              className="mb-0! flex-1"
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
                                  const items = [
                                    ...(form.getFieldValue("items") || []),
                                  ];
                                  const rawMaterial = loadedRawMaterials.find(
                                    (entry) => entry.id === rawMaterialId,
                                  );
                                  items[idx] = {
                                    ...items[idx],
                                    rawMaterialId,
                                    rawMaterialCombinationId: null,
                                    productId: null,
                                  };
                                  form.setFieldsValue({ items });
                                  if (
                                    rawMaterial &&
                                    !rawMaterial.combinations?.length
                                  ) {
                                    form.setFieldValue(
                                      ["items", idx, "sellingPrice"],
                                      rawMaterial.sellingPrice,
                                    );
                                  }
                                }}
                                onChangeSearchTerm={setRawMaterialSearchTerm}
                                query={rawMaterialsQuery}
                              />
                            </Form.Item>
                          ) : (
                            <Form.Item
                              {...field}
                              name={[field.name, "productId"]}
                              rules={[
                                {
                                  required: true,
                                  message: "Product is required!",
                                },
                              ]}
                              className="mb-0! flex-1"
                            >
                              <InfiniteScrollSelect<IProduct>
                                showSearch
                                allowClear
                                virtual={false}
                                placeholder="Product"
                                option={({ item: product }) => ({
                                  key: product?.id,
                                  label: `${product?.title} (${product?.productCode})`,
                                  value: product?.id,
                                })}
                                onChange={(productId) => {
                                  const items = [
                                    ...(form.getFieldValue("items") || []),
                                  ];
                                  items[idx] = {
                                    ...items[idx],
                                    productId,
                                    rawMaterialId: null,
                                    variantId: null,
                                    skuId: null,
                                  };
                                  form.setFieldsValue({ items });
                                }}
                                onChangeSearchTerm={setProductSearchTerm}
                                query={productsQuery}
                              />
                            </Form.Item>
                          )}
                          <Button
                            type="text"
                            danger
                            icon={<MdOutlineDeleteOutline />}
                            onClick={() => remove(field.name)}
                          />
                        </div>
                        {isRawMaterial && (
                          <Form.Item
                            {...field}
                            name={[field.name, "rawMaterialCombinationId"]}
                            rules={
                              rawMaterialCombinations.length > 0
                                ? [
                                    {
                                      required: true,
                                      message:
                                        "Raw-material combination is required!",
                                    },
                                  ]
                                : []
                            }
                            className="mb-0!"
                          >
                            <Select
                              showSearch
                              disabled={rawMaterialCombinations.length === 0}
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
                                if (combination) {
                                  form.setFieldValue(
                                    ["items", idx, "sellingPrice"],
                                    combination.sellingPrice,
                                  );
                                }
                              }}
                            />
                          </Form.Item>
                        )}
                        {!isRawMaterial && !isService && skus.length === 0 && (
                          <Form.Item
                            {...field}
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
                        {!isRawMaterial && !isService && skus.length > 0 && (
                          <Form.Item
                            {...field}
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
                                label: `${sku.productCode} - ${(sku.values ?? []).map((value) => value.variantOption?.title).join(" / ")}`,
                              }))}
                              filterOption={filterSkuOption}
                              onChange={(skuId) => {
                                const sku = skus.find(
                                  (item) => item.id === skuId,
                                );
                                if (sku?.sellingPrice == null) return;
                                form.setFieldValue(
                                  ["items", idx, "sellingPrice"],
                                  sku.sellingPrice,
                                );
                              }}
                            />
                          </Form.Item>
                        )}
                        {!isService && <div className="grid grid-cols-2 gap-2">
                          <Form.Item
                            {...field}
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
                          <Form.Item
                            {...field}
                            name={[field.name, "sellingPrice"]}
                            rules={[
                              {
                                required: true,
                                message: "Selling price is required!",
                              },
                            ]}
                            className="mb-0!"
                          >
                            <InputNumber
                              className="w-full!"
                              placeholder="Selling Price (unit)"
                              min={0}
                              precision={2}
                            />
                          </Form.Item>
                        </div>}
                      </div>
                    );
                  })}
                  <Button
                    block
                    type="dashed"
                    icon={<AiOutlinePlus />}
                    onClick={() => add({ itemType: "product" })}
                  >
                    Add Product or Raw Material
                  </Button>
                  <Button
                    block
                    type="dashed"
                    icon={<AiOutlinePlus />}
                    onClick={() => add({ itemType: "service" })}
                  >
                    Add Service / Manual Charge
                  </Button>
                </div>
              )}
            </Form.List>
          </Col>
          <Col xs={24} md={12}>
            <Form.Item
              name="discount"
              className="mb-0!"
              rules={[
                {
                  validator: async (_, value) => {
                    if (Number(value || 0) > Number(totalAmount || 0)) {
                      throw new Error("Discount cannot exceed the sale subtotal.");
                    }
                  },
                },
              ]}
            >
              <InputNumber
                className="w-full!"
                placeholder="Discount"
                min={0}
                precision={2}
              />
            </Form.Item>
          </Col>
          <Col xs={12} md={6}>
            <Form.Item
              name="vatEnabled"
              valuePropName="checked"
              className="mb-0!"
            >
              <Checkbox>VAT (10%)</Checkbox>
            </Form.Item>
          </Col>
          <Col xs={12} md={6}>
            <Form.Item
              name="aitEnabled"
              valuePropName="checked"
              className="mb-0!"
            >
              <Checkbox>AIT (5%)</Checkbox>
            </Form.Item>
          </Col>
          <Col xs={24} md={12}>
            <Form.Item
              name="paidAmount"
              rules={[{ required: true, message: "Paid amount is required!" }]}
              className="mb-0! w-full!"
            >
              <InputNumber
                className="w-full!"
                placeholder="Paid Amount"
                min={0}
                precision={2}
              />
            </Form.Item>
          </Col>
          <Col xs={24}>
            <div className="flex flex-col gap-1 border-t border-gray-200 pt-2 text-sm">
              <div className="flex justify-between">
                <span>Total Amount</span>
                <span className="font-semibold">
                  {Number(totalAmount || 0).toFixed(2)}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Discount</span>
                <span className="font-semibold">{discount.toFixed(2)}</span>
              </div>
              {vatEnabled && (
                <div className="flex justify-between">
                  <span>VAT (10%)</span>
                  <span className="font-semibold">{vatAmount.toFixed(2)}</span>
                </div>
              )}
              {aitEnabled && (
                <div className="flex justify-between">
                  <span>AIT (5%, deducted from us)</span>
                  <span className="font-semibold">{aitAmount.toFixed(2)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span>Grand Total (customer amount)</span>
                <span className="font-semibold">
                  {Number(grandTotal || 0).toFixed(2)}
                </span>
              </div>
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
        open={isCustomerModalOpen}
        onCancel={() => {
          setIsCustomerModalOpen(false);
          customerModalForm.resetFields();
        }}
        footer={[
          <Button
            key="cancel"
            onClick={() => {
              setIsCustomerModalOpen(false);
              customerModalForm.resetFields();
            }}
          >
            Cancel
          </Button>,
          <Button
            key="submit"
            type="primary"
            loading={partyCreateFn.isPending}
            onClick={() => {
              customerModalForm.validateFields().then((values) => {
                partyCreateFn.mutate(values, {
                  onSuccess: (res) => {
                    if (res.success) {
                      messageApi.success("Party created successfully");
                      setIsCustomerModalOpen(false);
                      customerModalForm.resetFields();
                      form.setFieldsValue({
                        partyId: res.data.id,
                        shippingTo:
                          res.data.companyName ||
                          res.data.name ||
                          res.data.contactPerson ||
                          "",
                        shippingAddress: res.data.address ?? "",
                        shippingContact: res.data.contactNumber ?? "",
                      });
                      // Refresh customer list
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
        <Form
          form={customerModalForm}
          layout="vertical"
          initialValues={{
            customerType: "B2C",
          }}
        >
          <Form.Item
            name="name"
            rules={[{ required: true, message: "Person name is required!" }]}
          >
            <Input placeholder="Person name" />
          </Form.Item>
          <Form.Item name="companyName">
            <Input placeholder="Company name (optional)" />
          </Form.Item>
          <Form.Item name="contactPerson">
            <Input placeholder="Contact person (optional)" />
          </Form.Item>
          <Form.Item name="contactNumber">
            <Input placeholder="Contact Number (optional)" />
          </Form.Item>
          <Form.Item
            name="customerType"
            rules={[
              { required: true, message: "Product pricing type is required!" },
            ]}
          >
            <Select
              options={ENUM_CUSTOMER_TYPES.map((type) => ({
                value: type,
                label: type,
              }))}
            />
          </Form.Item>
          <Form.Item name="email">
            <Input placeholder="Email (optional)" />
          </Form.Item>
          <Form.Item name="address">
            <Input placeholder="Address (optional)" />
          </Form.Item>
          <Form.Item name="companyName">
            <Input placeholder="Company Name (optional)" />
          </Form.Item>
          <Form.Item name="contactPerson">
            <Input placeholder="Contact Person (optional)" />
          </Form.Item>
        </Form>
      </Modal>
    </React.Fragment>
  );
};

export default SalesForm;
