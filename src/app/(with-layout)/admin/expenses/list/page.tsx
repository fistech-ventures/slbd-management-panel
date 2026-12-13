"use client";

import FloatInput from "@base/antd/components/FloatInput";
import BaseFilter from "@base/components/BaseFilter";
import BaseSearch from "@base/components/BaseSearch";
import PageHeader from "@base/components/PageHeader";
import TablePrintButton from "@base/components/TablePrintButton";
import FilteredAmountSummary from "@base/components/FilteredAmountSummary";
import { ENUM_PAYMENT_METHODS } from "@lib/constant";
import { Toolbox } from "@lib/utils";
import Authorization from "@modules/auth/components/Authorization";
import WithAuthorization from "@modules/auth/components/WithAuthorization";
import ExpensesForm from "@modules/expenses/components/ExpensesForm";
import ExpensesList from "@modules/expenses/components/ExpensesList";
import { EmployeesHooks } from "@modules/employees/lib/hooks";
import { ExpensesHooks } from "@modules/expenses/lib/hooks";
import { IExpensesFilter } from "@modules/expenses/lib/interfaces";
import { Button, Drawer, Form, message, Select, Tag } from "antd";
import { useRouter, useSearchParams } from "next/navigation";
import React, { useState } from "react";

const ExpensesPage = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [messageApi, messageHolder] = message.useMessage();
  const [formInstance] = Form.useForm();
  const [isDrawerOpen, setDrawerOpen] = useState(false);
  const {
    page = 1,
    limit = 20,
    ...rest
  } = Toolbox.parseQueryParams<IExpensesFilter>(`?${searchParams.toString()}`);

  const expensesQuery = ExpensesHooks.useFind({
    options: {
      ...rest,
      page,
      limit,
    },
  });

  const employeesQuery = EmployeesHooks.useFind({
    options: { page: 1, limit: 300 },
  });

  const expenseCreateFn = ExpensesHooks.useCreate({
    config: {
      onSuccess: (res) => {
        if (!res.success) {
          messageApi.error(res.message);
          return;
        }

        setDrawerOpen(false);
        formInstance.resetFields();
        messageApi.success(res.message);
      },
    },
  });

  return (
    <React.Fragment>
      {messageHolder}
      <PageHeader
        title="Expenses"
        subTitle={<BaseSearch />}
        tags={[
          <Tag key="count">Total: {expensesQuery.data?.meta?.total || 0}</Tag>,
          <FilteredAmountSummary
            key="amounts"
            summary={expensesQuery.data?.meta?.summary}
          />,
        ]}
        extra={
          <>
            <BaseFilter
              inline
              filterNames={{ employeeId: "Employee" }}
              filterLabels={{
                employeeId:
                  employeesQuery.data?.data?.find(
                    (employee) => employee.id === rest.employeeId,
                  )?.name || "",
              }}
              showIsActive={false}
              initialValues={Toolbox.toCleanObject(
                Object.fromEntries(searchParams.entries()),
              )}
              onChange={(values) => {
                const params = Toolbox.toCleanObject({
                  ...Object.fromEntries(searchParams.entries()),
                  ...values,
                });
                const queryString = new URLSearchParams(params).toString();
                router.push(`?${queryString}`);
              }}
              extra={
                <>
                  <Form.Item name="spentBy" className="!mb-0">
                    <FloatInput placeholder="Spent By" />
                  </Form.Item>
                  <Form.Item name="paymentMethod" className="!mb-0">
                    <Select
                      placeholder="Payment Method"
                      options={ENUM_PAYMENT_METHODS.map((method) => ({
                        value: method,
                        label: method,
                      }))}
                    />
                  </Form.Item>
                  <Form.Item name="employeeId" className="!mb-0">
                    <Select
                      allowClear
                      showSearch
                      placeholder="Employee"
                      optionFilterProp="label"
                      options={employeesQuery.data?.data?.map((employee) => ({
                        value: employee.id,
                        label: `${employee.name} (${employee.employeeId})`,
                      }))}
                    />
                  </Form.Item>
                </>
              }
            />
            <Authorization allowedAccess={["expenses:write"]}>
              <Button type="primary" onClick={() => setDrawerOpen(true)}>
                Create
              </Button>
            </Authorization>
            <TablePrintButton title="Expenses" />
          </>
        }
      />
      <ExpensesList
        isLoading={expensesQuery.isLoading}
        data={expensesQuery.data?.data}
        pagination={{
          current: page,
          pageSize: limit,
          total: expensesQuery.data?.meta?.total,
          showSizeChanger: true,
          pageSizeOptions: ["10", "20", "50", "100"],
          onChange: (page, limit) => {
            const params = Toolbox.toCleanObject({
              ...Object.fromEntries(searchParams.entries()),
              page,
              limit,
            });
            const queryString = new URLSearchParams(params).toString();
            router.push(`?${queryString}`);
          },
        }}
      />
      <Drawer
        width={640}
        title="Create a new expense"
        open={isDrawerOpen}
        onClose={() => setDrawerOpen(false)}
      >
        <ExpensesForm
          form={formInstance}
          initialValues={{ date: new Date().toISOString() }}
          isLoading={expenseCreateFn.isPending}
          onFinish={(values) => expenseCreateFn.mutate(values)}
        />
      </Drawer>
    </React.Fragment>
  );
};

export default WithAuthorization(ExpensesPage, {
  allowedAccess: ["expenses:read"],
});
