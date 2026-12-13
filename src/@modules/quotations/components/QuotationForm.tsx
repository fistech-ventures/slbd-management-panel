"use client";

import FloatInput from "@base/antd/components/FloatInput";
import RichTextEditor from "@base/components/RichTextEditor";
import { Env } from ".environments";
import {
  IQuotation,
  IQuotationCreate,
} from "@modules/quotations/lib/interfaces";
import { IProduct, IProductVariantSku } from "@modules/products/lib/interfaces";
import { ProductsHooks } from "@modules/products/lib/hooks";
import {
  AutoComplete,
  Button,
  Col,
  DatePicker,
  Form,
  FormInstance,
  Input,
  InputNumber,
  Row,
  Space,
} from "antd";
import dayjs, { Dayjs } from "dayjs";
import React, { useState } from "react";
import { AiOutlineDelete, AiOutlinePlus } from "react-icons/ai";

const DEFAULT_SALUTATION = "Dear Sir,";
const DEFAULT_INTRODUCTION =
  "Thank you for your interest in our company. As requested, we are pleased to provide you with a quotation for the LED Light Item. Below are the details:";
const DEFAULT_PAGE_TWO = `<p><strong>Payment Information</strong></p>
<p><strong>Payment Terms:</strong> 70% Advance payment and 30% upon completion.<br />
<strong>Payment Method:</strong> Cash or cheque payable to "Super Lighting BD".</p>
<p><strong>Delivery and Warranty Details</strong></p>
<p><strong>Delivery:</strong> Within 20 working days after order confirmation.<br />
<strong>Warranty:</strong> Three years for LED products. Warranty does not cover physical damage, mishandling, or improper installation.</p>
<p><strong>Terms &amp; Conditions</strong></p>
<p><strong>Price:</strong> Quoted prices include VAT/TAX.</p>
<p>Thank you for your consideration. We look forward to serving you.</p>
<p><strong>For more inquiries or to confirm this quotation, please get in touch with us.</strong></p>
<p>Md. Sumon Hossen<br />
<strong>Manager | Sales &amp; Business Development</strong><br />
<strong>Super Lighting BD<br />
Call: +880 1735-589033</strong></p><br />
<p><strong>Prepared By:</strong>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;<strong>Approved By:</strong></p>`;

type IQuotationFormValues = Omit<IQuotationCreate, "date" | "expiryDate"> & {
  date: Dayjs;
  expiryDate?: Dayjs;
};

interface IProps {
  form: FormInstance<IQuotationFormValues>;
  quotation?: IQuotation;
  isLoading: boolean;
  onFinish: (values: IQuotationCreate) => void;
}

interface IProductSuggestion {
  value: string;
  label: string;
  description: string;
  product: IProduct;
  sku?: IProductVariantSku;
}

const toRichText = (value: string): string => {
  if (/<[a-z][\s\S]*>/i.test(value)) return value;
  return value
    .split(/\n{2,}/)
    .map(
      (paragraph) =>
        `<p>${paragraph
          .replace(/&/g, "&amp;")
          .replace(/</g, "&lt;")
          .replace(/>/g, "&gt;")
          .replace(/\n/g, "<br />")}</p>`,
    )
    .join("");
};

const QuotationForm: React.FC<IProps> = ({
  form,
  quotation,
  isLoading,
  onFinish,
}) => {
  const [productSearchTerm, setProductSearchTerm] = useState<string>();
  const items = Form.useWatch("items", form) || [];
  const productsQuery = ProductsHooks.useFindInfinite({
    options: {
      limit: 20,
      searchTerm: productSearchTerm,
    },
  });
  const products =
    productsQuery.data?.pages.flatMap((page) => page.data || []) || [];
  const productSuggestions: IProductSuggestion[] = products.flatMap(
    (product) => {
      if (product.skus?.length) {
        return product.skus.map((sku) => {
          const variantValues = (sku.values || [])
            .map((value) => {
              const variantName = value.variant?.title;
              const optionName = value.variantOption?.title;
              return variantName && optionName
                ? `${variantName}: ${optionName}`
                : optionName || variantName;
            })
            .filter((value): value is string => Boolean(value));
          const variantLabel = variantValues.join(", ");
          const description = variantValues.length
            ? `${product.title}\n${variantLabel}`
            : product.title;
          return {
            value: description,
            label: `${product.title}${variantLabel ? ` — ${variantLabel}` : ""}`,
            description,
            product,
            sku,
          };
        });
      }
      return [
        {
          value: product.title,
          label: product.title,
          description: product.title,
          product,
        },
      ];
    },
  );

  const subtotal = items.reduce(
    (total, item) =>
      total + Number(item?.quantity || 0) * Number(item?.unitPrice || 0),
    0,
  );

  const initialValues: Partial<IQuotationFormValues> = {
    ...quotation,
    date: quotation?.date ? dayjs(quotation.date) : dayjs(),
    expiryDate: quotation?.expiryDate ? dayjs(quotation.expiryDate) : undefined,
    salutation: quotation?.salutation ?? DEFAULT_SALUTATION,
    introduction: quotation?.introduction ?? DEFAULT_INTRODUCTION,
    pageTwoDetails: toRichText(
      quotation?.pageTwoDetails ??
        (Env.clientId === "slbd" ? DEFAULT_PAGE_TWO : ""),
    ),
    items: quotation?.items?.map((item) => ({
      description: item.description,
      warranty: item.warranty,
      quantity: item.quantity,
      unit: item.unit,
      unitPrice: item.unitPrice,
    })) || [{ description: "", quantity: 1, unit: "Pcs", unitPrice: 0 }],
  };

  const handleFinish = (values: IQuotationFormValues) => {
    onFinish({
      ...values,
      date: values.date.format("YYYY-MM-DD"),
      expiryDate: values.expiryDate?.format("YYYY-MM-DD"),
      items: values.items.map((item) => ({
        description: item.description,
        warranty: item.warranty,
        quantity: Number(item.quantity),
        unit: item.unit,
        unitPrice: Number(item.unitPrice),
      })),
    });
  };

  return (
    <Form
      autoComplete="off"
      form={form}
      layout="vertical"
      initialValues={initialValues}
      onFinish={handleFinish}
      validateMessages={{ required: "${label} is required!" }}
    >
      <Row gutter={[16, 8]}>
        <Col xs={24} md={12}>
          <Form.Item
            name="customerName"
            label="Customer name"
            rules={[{ required: true }]}
          >
            <FloatInput placeholder="Customer name" />
          </Form.Item>
        </Col>
        <Col xs={24} md={12}>
          <Form.Item name="companyName" label="Company">
            <FloatInput placeholder="Company" />
          </Form.Item>
        </Col>
        <Col xs={24} md={8}>
          <Form.Item name="contactNumber" label="Contact number">
            <FloatInput placeholder="Contact number" />
          </Form.Item>
        </Col>
        <Col xs={24} md={8}>
          <Form.Item
            name="email"
            label="Email"
            rules={[{ type: "email", message: "Enter a valid email address." }]}
          >
            <FloatInput placeholder="Email" />
          </Form.Item>
        </Col>
        <Col xs={24} md={8}>
          <Form.Item
            name="date"
            label="Quotation date"
            rules={[{ required: true }]}
          >
            <DatePicker className="w-full" format="DD/MM/YYYY" />
          </Form.Item>
        </Col>
        <Col xs={24} md={12}>
          <Form.Item name="address" label="Address">
            <Input placeholder="Customer address" />
          </Form.Item>
        </Col>
        <Col xs={24} md={6}>
          <Form.Item name="expiryDate" label="Valid until">
            <DatePicker className="w-full" format="DD/MM/YYYY" />
          </Form.Item>
        </Col>
        <Col xs={24}>
          <Form.Item name="subject" label="Subject">
            <FloatInput placeholder="Quotation subject" />
          </Form.Item>
        </Col>
        <Col xs={24} md={8}>
          <Form.Item name="salutation" label="Salutation">
            <Input />
          </Form.Item>
        </Col>
        <Col xs={24} md={16}>
          <Form.Item name="introduction" label="Introduction">
            <Input.TextArea rows={2} />
          </Form.Item>
        </Col>
      </Row>

      <div className="mb-2 flex items-center justify-between">
        <h3 className="font-semibold">Quotation items</h3>
      </div>
      <Form.List
        name="items"
        rules={[
          {
            validator: async (_, value) => {
              if (!value?.length) {
                throw new Error("Add at least one quotation item.");
              }
            },
          },
        ]}
      >
        {(fields, { add, remove }, { errors }) => (
          <div className="flex flex-col gap-3">
            {fields.map(({ key, name, ...restField }, index) => (
              <Row
                key={key}
                gutter={[8, 0]}
                align="bottom"
                className="rounded border border-gray-200 p-2"
              >
                <Col xs={24} md={7}>
                  <Form.Item
                    {...restField}
                    name={[name, "description"]}
                    label={index === 0 ? "Product / description" : undefined}
                    rules={[{ required: true, whitespace: true }]}
                  >
                    <AutoComplete
                      options={productSuggestions.map(
                        ({ description, label }) => ({
                          value: description,
                          label,
                        }),
                      )}
                      filterOption={false}
                      onSearch={setProductSearchTerm}
                      onSelect={(value) => {
                        const suggestion = productSuggestions.find(
                          (item) => item.value === value,
                        );
                        if (!suggestion) return;
                        const { product, sku } = suggestion;
                        form.setFieldValue(
                          ["items", name, "description"],
                          suggestion.description,
                        );
                        form.setFieldValue(
                          ["items", name, "warranty"],
                          product.warranty || "",
                        );
                        form.setFieldValue(
                          ["items", name, "unit"],
                          sku?.unit || product.unit || "Pcs",
                        );
                        form.setFieldValue(
                          ["items", name, "unitPrice"],
                          sku?.sellingPrice ?? product.sellingPrice,
                        );
                      }}
                    >
                      <Input placeholder="Search products or enter a description" />
                    </AutoComplete>
                  </Form.Item>
                </Col>
                <Col xs={12} md={3}>
                  <Form.Item
                    {...restField}
                    name={[name, "warranty"]}
                    label={index === 0 ? "Warranty" : undefined}
                  >
                    <Input placeholder="Warranty" />
                  </Form.Item>
                </Col>
                <Col xs={12} md={3}>
                  <Form.Item
                    {...restField}
                    name={[name, "quantity"]}
                    label={index === 0 ? "Quantity" : undefined}
                    rules={[{ required: true }]}
                  >
                    <InputNumber min={0.000001} className="w-full" />
                  </Form.Item>
                </Col>
                <Col xs={12} md={2}>
                  <Form.Item
                    {...restField}
                    name={[name, "unit"]}
                    label={index === 0 ? "Unit" : undefined}
                  >
                    <Input placeholder="Pcs" />
                  </Form.Item>
                </Col>
                <Col xs={12} md={4}>
                  <Form.Item
                    {...restField}
                    name={[name, "unitPrice"]}
                    label={index === 0 ? "Unit price" : undefined}
                    rules={[{ required: true }]}
                  >
                    <InputNumber min={0} precision={2} className="w-full" />
                  </Form.Item>
                </Col>
                <Col xs={20} md={3}>
                  <div className="mb-6 text-right">
                    {(
                      Number(items[name]?.quantity || 0) *
                      Number(items[name]?.unitPrice || 0)
                    ).toFixed(2)}
                  </div>
                </Col>
                <Col xs={4} md={2}>
                  <Form.Item>
                    <Button
                      danger
                      aria-label={`Remove item ${index + 1}`}
                      icon={<AiOutlineDelete />}
                      onClick={() => remove(name)}
                    />
                  </Form.Item>
                </Col>
              </Row>
            ))}
            <Form.ErrorList errors={errors} />
            <p className="text-sm text-gray-500">
              Choose a product suggestion to fill its combination, warranty,
              unit, and price. If no product matches, enter a manual
              description.
            </p>
            <Button
              type="dashed"
              icon={<AiOutlinePlus />}
              onClick={() =>
                add({ description: "", quantity: 1, unit: "Pcs", unitPrice: 0 })
              }
            >
              Add item
            </Button>
          </div>
        )}
      </Form.List>

      <Row gutter={16} className="mt-4">
        <Col xs={24}>
          <Form.Item name="pageTwoDetails" label="Quotation content (page 2)">
            <RichTextEditor placeholder="Enter page two quotation details" />
          </Form.Item>
        </Col>
        <Col xs={24}>
          <div className="mb-4 text-right">
            <div>Subtotal: {subtotal.toFixed(2)} BDT</div>
            <strong>Grand total: {subtotal.toFixed(2)} BDT</strong>
          </div>
          <Space className="w-full justify-end">
            <Button loading={isLoading} type="primary" htmlType="submit">
              {quotation ? "Save changes" : "Create quotation"}
            </Button>
          </Space>
        </Col>
      </Row>
    </Form>
  );
};

export default QuotationForm;
