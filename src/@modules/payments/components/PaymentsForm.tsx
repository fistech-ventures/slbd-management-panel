import InfiniteScrollSelect from "@base/components/InfiniteScrollSelect";
import { TId } from "@base/interfaces";
import { ENUM_PAYMENT_METHODS } from "@lib/constant";
import { EmployeesHooks } from "@modules/employees/lib/hooks";
import { IEmployee } from "@modules/employees/lib/interfaces";
import { PartiesHooks } from "@modules/parties/lib/hooks";
import { IPaymentCreate } from "@modules/payments/lib/interfaces";
import { PurchasesHooks } from "@modules/purchases/lib/hooks";
import { IPurchase } from "@modules/purchases/lib/interfaces";
import { SalesHooks } from "@modules/sales/lib/hooks";
import { ISale } from "@modules/sales/lib/interfaces";
import { CustomersHooks } from "@modules/customers/lib/hooks";
import { ICustomer } from "@modules/customers/lib/interfaces";
import { SuppliersHooks } from "@modules/suppliers/lib/hooks";
import { ISupplier } from "@modules/suppliers/lib/interfaces";
import { Button, DatePicker, Form, Input, InputNumber, Select } from "antd";
import dayjs from "dayjs";
import React, { useEffect, useState } from "react";

const PAYMENT_METHODS = ENUM_PAYMENT_METHODS as readonly string[];

interface IPartyOption {
  id: TId;
  name?: string;
  companyName?: string;
  contactPerson?: string;
  contactNumber?: string;
}

interface IProps {
  form: any;
  initialValues?: Partial<IPaymentCreate>;
  isLoading?: boolean;
  onFinish: (values: IPaymentCreate) => void;
}

const PaymentsForm: React.FC<IProps> = ({
  form,
  initialValues,
  isLoading,
  onFinish,
}) => {
  const entityType = Form.useWatch("entityType", form);
  const entityId = Form.useWatch("entityId", form);
  const referenceType = Form.useWatch("referenceType", form);
  const [entitySearchTerm, setEntitySearchTerm] = useState<string | null>(null);
  const [referenceSearchTerm, setReferenceSearchTerm] = useState<string | null>(
    null,
  );

  const partiesQuery = PartiesHooks.useFindInfinite({
    options: {
      limit: 20,
      searchTerm: entityType === "employee" ? null : entitySearchTerm,
    },
    config: { queryKey: [], enabled: entityType !== "employee" },
  });
  const employeesQuery = EmployeesHooks.useFindInfinite({
    options: {
      limit: 20,
      searchTerm: entityType === "employee" ? entitySearchTerm : null,
    },
    config: { queryKey: [], enabled: entityType === "employee" },
  });
  const salesQuery = SalesHooks.useFindInfinite({
    options: {
      limit: 20,
      searchTerm: referenceType === "sale" ? referenceSearchTerm : null,
      partyId: entityType === "employee" ? undefined : entityId,
    },
    config: { queryKey: [], enabled: referenceType === "sale" },
  });
  const purchasesQuery = PurchasesHooks.useFindInfinite({
    options: {
      limit: 20,
      searchTerm: referenceType === "purchase" ? referenceSearchTerm : null,
      partyId: entityType === "employee" ? undefined : entityId,
    },
    config: { queryKey: [], enabled: referenceType === "purchase" },
  });

  const customerQuery = CustomersHooks.useFindById({
    id:
      initialValues?.entityType === "customer"
        ? initialValues.entityId
        : undefined,
    config: {
      queryKey: [],
      enabled:
        initialValues?.entityType === "customer" && !!initialValues.entityId,
    },
  });
  const supplierQuery = SuppliersHooks.useFindById({
    id:
      initialValues?.entityType === "supplier"
        ? initialValues.entityId
        : undefined,
    config: {
      queryKey: [],
      enabled:
        initialValues?.entityType === "supplier" && !!initialValues.entityId,
    },
  });
  const employeeQuery = EmployeesHooks.useFindById({
    id:
      initialValues?.entityType === "employee"
        ? initialValues.entityId
        : undefined,
    config: {
      queryKey: [],
      enabled:
        initialValues?.entityType === "employee" && !!initialValues.entityId,
    },
  });
  const saleQuery = SalesHooks.useFindById({
    id:
      initialValues?.referenceType === "sale"
        ? initialValues.referenceId
        : undefined,
    config: {
      queryKey: [],
      enabled:
        initialValues?.referenceType === "sale" && !!initialValues.referenceId,
    },
  });
  const purchaseQuery = PurchasesHooks.useFindById({
    id:
      initialValues?.referenceType === "purchase"
        ? initialValues.referenceId
        : undefined,
    config: {
      queryKey: [],
      enabled:
        initialValues?.referenceType === "purchase" &&
        !!initialValues.referenceId,
    },
  });

  const customer = customerQuery.data?.data as ICustomer | undefined;
  const supplier = supplierQuery.data?.data as ISupplier | undefined;
  const employee = employeeQuery.data?.data;
  const partyInitialOptions: IPartyOption[] =
    entityType === "customer" && customer
      ? [
          {
            id: customer.partyId,
            name: customer.name,
            companyName: customer.companyName,
            contactNumber: customer.contactNumber,
          },
        ]
      : entityType === "supplier" && supplier
        ? [
            {
              id: supplier.partyId,
              companyName: supplier.companyName,
              contactPerson: supplier.contactPerson,
              contactNumber: supplier.contactNumber,
            },
          ]
        : [];
  const employeeInitialOptions = employee ? [employee] : [];
  const saleInitial =
    saleQuery.data?.data &&
    (!entityId || saleQuery.data.data.customer?.partyId === entityId)
      ? [saleQuery.data.data]
      : [];
  const purchaseInitial =
    purchaseQuery.data?.data &&
    (!entityId || purchaseQuery.data.data.supplier?.partyId === entityId)
      ? [purchaseQuery.data.data]
      : [];

  useEffect(() => {
    const partyId =
      entityType === "customer"
        ? customer?.partyId
        : entityType === "supplier"
          ? supplier?.partyId
          : undefined;
    if (partyId) form.setFieldValue("entityId", partyId);
  }, [customer?.partyId, entityType, form, supplier?.partyId]);

  const saleLabel = (sale: ISale) =>
    `${sale.customer?.companyName} - ${dayjs(sale.date).format("DD/MM/YYYY HH:mm")} - ${sale.invoiceNo} - ${Number(sale.grandTotal || 0).toFixed(2)}`;
  const purchaseLabel = (purchase: IPurchase) =>
    `${purchase.supplier?.companyName || purchase.supplierId} - ${dayjs(purchase.purchaseDate).format("DD/MM/YYYY HH:mm")} - ${Number(purchase.totalPurchaseAmount || 0).toFixed(2)}`;

  return (
    <Form
      form={form}
      layout="vertical"
      initialValues={{
        ...initialValues,
        paymentDate: initialValues?.paymentDate
          ? dayjs(initialValues.paymentDate)
          : dayjs(),
      }}
      onFinish={(values) => {
        const partyId =
          values.entityType === "employee" ? undefined : values.entityId;
        onFinish({
          ...values,
          entityId: values.entityId,
          partyId,
          paymentDate: values.paymentDate
            ? values.paymentDate.toISOString()
            : new Date().toISOString(),
        });
      }}
    >
      <Form.Item
        name="entityType"
        label="Payment direction"
        rules={[
          { required: true, message: "Please select a payment direction" },
        ]}
      >
        <Select
          placeholder="Select payment direction"
          onChange={() => {
            form.setFieldValue("entityId", undefined);
            form.setFieldValue("referenceId", undefined);
            form.setFieldValue("referenceType", undefined);
            setReferenceSearchTerm(null);
          }}
        >
          <Select.Option value="customer">Receive from party</Select.Option>
          <Select.Option value="supplier">Pay party</Select.Option>
          <Select.Option value="employee">Employee advance</Select.Option>
        </Select>
      </Form.Item>

      <Form.Item
        name="entityId"
        label={entityType === "employee" ? "Employee" : "Party"}
        rules={[
          { required: true, message: "Please select a party or employee" },
        ]}
      >
        {entityType === "employee" ? (
          <InfiniteScrollSelect<IEmployee>
            showSearch
            allowClear
            placeholder="Employee"
            initialOptions={employeeInitialOptions}
            option={({ item }) => ({
              key: item.id,
              value: item.id,
              label: `${item.name} (${item.employeeId})${item.designation ? ` - ${item.designation}` : ""}`,
            })}
            onChangeSearchTerm={setEntitySearchTerm}
            query={employeesQuery}
          />
        ) : (
          <InfiniteScrollSelect<IPartyOption>
            showSearch
            allowClear
            placeholder="Party"
            initialOptions={partyInitialOptions}
            option={({ item }) => ({
              key: item.id,
              value: item.id,
              label: `${item.companyName || item.name || item.contactPerson || "Unnamed party"}${item.contactNumber ? ` (${item.contactNumber})` : ""}`,
            })}
            onChangeSearchTerm={setEntitySearchTerm}
            onChange={() => {
              form.setFieldValue("referenceId", undefined);
              setReferenceSearchTerm(null);
            }}
            query={partiesQuery}
          />
        )}
      </Form.Item>

      <Form.Item
        name="amount"
        label="Amount"
        rules={[{ required: true, message: "Please enter amount" }]}
      >
        <InputNumber
          style={{ width: "100%" }}
          placeholder="Enter amount"
          min={0}
          precision={2}
        />
      </Form.Item>

      <Form.Item
        name="paymentMethod"
        label="Payment Method"
        rules={[{ required: true, message: "Please select payment method" }]}
      >
        <Select placeholder="Select payment method">
          {PAYMENT_METHODS.map((method) => (
            <Select.Option key={method} value={method}>
              {method}
            </Select.Option>
          ))}
        </Select>
      </Form.Item>

      <Form.Item
        name="paymentDate"
        label="Payment Date"
        rules={[{ required: true, message: "Please select payment date" }]}
      >
        <DatePicker
          style={{ width: "100%" }}
          showTime={{ format: "HH:mm" }}
          format="DD/MM/YYYY HH:mm"
        />
      </Form.Item>

      {entityType !== "employee" && (
        <>
          <Form.Item name="referenceType" label="Reference Type">
            <Select
              placeholder="Select reference type"
              allowClear
              onChange={() => form.setFieldValue("referenceId", undefined)}
            >
              <Select.Option value="sale">Sale</Select.Option>
              <Select.Option value="purchase">Purchase</Select.Option>
            </Select>
          </Form.Item>

          <Form.Item
            name="referenceId"
            label={referenceType === "purchase" ? "Purchase" : "Sale"}
          >
            <InfiniteScrollSelect<ISale | IPurchase>
              showSearch
              allowClear
              placeholder={referenceType === "purchase" ? "Purchase" : "Sale"}
              initialOptions={
                referenceType === "purchase" ? purchaseInitial : saleInitial
              }
              option={({ item }) => ({
                key: item.id,
                value: item.id,
                label:
                  referenceType === "purchase"
                    ? purchaseLabel(item as IPurchase)
                    : saleLabel(item as ISale),
              })}
              onChangeSearchTerm={setReferenceSearchTerm}
              query={referenceType === "purchase" ? purchasesQuery : salesQuery}
            />
          </Form.Item>
        </>
      )}

      <Form.Item name="note" label="Note">
        <Input.TextArea rows={3} placeholder="Enter note" />
      </Form.Item>

      <Form.Item className="text-right !mb-0">
        <Button loading={isLoading} type="primary" htmlType="submit">
          Submit
        </Button>
      </Form.Item>
    </Form>
  );
};

export default PaymentsForm;
