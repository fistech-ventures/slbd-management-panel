"use client";

import { Button, Col, Form, FormInstance, Input, Row, Select } from "antd";
import { IPartyCreate } from "../lib/interfaces";
import { PartiesHooks } from "../lib/hooks";

interface IProps {
  form: FormInstance;
  isLoading: boolean;
  initialValues?: Partial<IPartyCreate>;
  onFinish: (values: IPartyCreate) => void;
}

const PartyForm: React.FC<IProps> = ({
  form,
  isLoading,
  initialValues,
  onFinish,
}) => {
  const groupsQuery = PartiesHooks.useFindGroups();

  return (
    <Form
      form={form}
      layout="vertical"
      initialValues={{ customerType: "B2C", ...initialValues }}
      onFinish={onFinish}
    >
      <Row gutter={[16, 8]}>
        <Col xs={24}>
          <Form.Item name="companyName" label="Company name">
            <Input placeholder="Company name" />
          </Form.Item>
        </Col>
        <Col xs={24}>
          <Form.Item name="contactPerson" label="Contact person">
            <Input placeholder="Contact person" />
          </Form.Item>
        </Col>
        <Col xs={24}>
          <Form.Item name="groupId" label="Company group">
            <Select
              allowClear
              showSearch
              placeholder="No group"
              loading={groupsQuery.isLoading}
              options={groupsQuery.data?.data?.map((group) => ({
                value: group.id,
                label: group.name,
              }))}
              filterOption={(input, option) =>
                String(option?.label ?? "")
                  .toLowerCase()
                  .includes(input.toLowerCase())
              }
            />
          </Form.Item>
        </Col>
        <Col xs={24}>
          <Form.Item name="contactNumber" label="Phone">
            <Input placeholder="Phone number" />
          </Form.Item>
        </Col>
        <Col xs={24}>
          <Form.Item
            name="email"
            label="Email"
            rules={[{ type: "email", message: "Email is not valid." }]}
          >
            <Input placeholder="Email" />
          </Form.Item>
        </Col>
        <Col xs={24}>
          <Form.Item name="address" label="Address">
            <Input.TextArea rows={3} placeholder="Address" />
          </Form.Item>
        </Col>
        <Col xs={24}>
          <Form.Item
            name="customerType"
            label="Product pricing"
            rules={[
              {
                required: true,
                message: "Select the party's product pricing type.",
              },
            ]}
            extra="Used when selling products to this party."
          >
            <Select
              options={[
                { value: "B2B", label: "Business (B2B)" },
                { value: "B2C", label: "Retail (B2C)" },
              ]}
            />
          </Form.Item>
        </Col>
        <Col xs={24} className="text-right">
          <Button loading={isLoading} type="primary" htmlType="submit">
            Save party
          </Button>
        </Col>
      </Row>
    </Form>
  );
};

export default PartyForm;
