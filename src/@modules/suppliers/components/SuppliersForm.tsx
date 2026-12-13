import FloatInput from "@base/antd/components/FloatInput";
import InputPhone from "@base/components/InputPhone";
import { Toolbox } from "@lib/utils";
import { Button, Col, Form, FormInstance, Row, Select, message } from "antd";
import { PartiesHooks } from "@modules/parties/lib/hooks";
import React, { useEffect } from "react";
import { ISupplierCreate } from "../lib/interfaces";

interface IProps {
  isLoading: boolean;
  form: FormInstance;
  formType?: "create" | "update";
  initialValues?: Partial<ISupplierCreate>;
  onFinish: (values: ISupplierCreate) => void;
  backendError?: string | null;
}

const SuppliersForm: React.FC<IProps> = ({
  isLoading,
  form,
  formType = "create",
  initialValues,
  onFinish,
  backendError,
}) => {
  const [messageApi, messageHolder] = message.useMessage();
  const partiesQuery = PartiesHooks.useFind({
    options: { page: 1, limit: 1000, searchTerm: "" },
  });
  const partyOptions = (partiesQuery.data?.data ?? [])
    .filter((party) => !party.supplier || party.id === initialValues?.partyId)
    .map((party) => {
      const label =
        party.customer?.name ||
        party.supplier?.contactPerson ||
        party.supplier?.companyName ||
        "Unnamed party";
      const roles = [
        party.customer ? "Customer" : null,
        party.supplier ? "Supplier" : null,
      ]
        .filter(Boolean)
        .join(" / ");
      const contactNumber =
        party.customer?.contactNumber || party.supplier?.contactNumber;
      return {
        value: party.id,
        label: `${label}${roles ? ` (${roles})` : ""}${
          contactNumber ? ` — ${contactNumber}` : ""
        }`,
      };
    });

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

  return (
    <React.Fragment>
      {messageHolder}
      <Form
        autoComplete="off"
        size="large"
        layout="vertical"
        form={form}
        initialValues={initialValues}
        onFinish={(values) =>
          onFinish(
            formType === "update"
              ? Toolbox.pickTouchedFields(form, values)
              : values,
          )
        }
        onFinishFailed={handleFinishFailed}
        validateMessages={{
          required: "${label} is required!",
        }}
      >
        <Row gutter={[16, 16]}>
          <Col xs={24}>
            <Form.Item
              name="partyId"
              label="Link to existing party (optional)"
              extra="Use this to connect this supplier profile to an existing customer identity. Existing purchases and ledger records stay unchanged."
              className="!mb-0"
            >
              <Select
                showSearch
                allowClear={formType === "create"}
                loading={partiesQuery.isLoading}
                placeholder="Create a separate identity or choose an existing party"
                options={partyOptions}
                filterOption={(input, option) =>
                  String(option?.label ?? "")
                    .toLowerCase()
                    .includes(input.toLowerCase())
                }
              />
            </Form.Item>
          </Col>
          <Col xs={24}>
            <Form.Item
              name="companyName"
              rules={[{ required: true, message: "Company name is required!" }]}
              className="!mb-0"
            >
              <FloatInput placeholder="Company Name" />
            </Form.Item>
          </Col>
          <Col xs={24}>
            <Form.Item name="contactPerson" className="!mb-0">
              <FloatInput placeholder="Contact Person" />
            </Form.Item>
          </Col>
          <Col xs={24}>
            <Form.Item
              name="contactNumber"
              rules={[
                { required: true, message: "Contact number is required!" },
              ]}
              className="!mb-0"
            >
              <InputPhone placeholder="Contact Number" size="large" />
            </Form.Item>
          </Col>
          <Col xs={24}>
            <Form.Item
              name="email"
              rules={[{ type: "email", message: "Email is not valid!" }]}
              className="!mb-0"
            >
              <FloatInput placeholder="Email" />
            </Form.Item>
          </Col>
          <Col xs={24}>
            <Form.Item name="address" className="!mb-0">
              <FloatInput placeholder="Address" />
            </Form.Item>
          </Col>
          <Col xs={24}>
            <Form.Item className="text-right !mb-0">
              <Button loading={isLoading} type="primary" htmlType="submit">
                {formType === "create" ? "Submit" : "Update"}
              </Button>
            </Form.Item>
          </Col>
        </Row>
      </Form>
    </React.Fragment>
  );
};

export default SuppliersForm;
