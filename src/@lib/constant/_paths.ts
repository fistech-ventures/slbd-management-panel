import { TId } from "@base/interfaces";

export const Paths = {
  root: "/",
  initiate: "/initiate",
  underConstruction: "/under-construction",
  auth: {
    signIn: "/auth",
    register: "/auth/register",
  },
  admin: {
    root: "/admin",
    users: {
      root: "/admin/users",
      list: "/admin/users/list",
    },
    roleManager: {
      root: "/admin/role-manager",
      permissionTypes: {
        root: "/admin/role-manager/permission-types",
        list: "/admin/role-manager/permission-types/list",
      },
      permissions: {
        root: "/admin/role-manager/permissions",
        list: "/admin/role-manager/permissions/list",
      },
      roles: {
        root: "/admin/role-manager/roles",
        list: "/admin/role-manager/roles/list",
        toId: (id: TId) => `/admin/role-manager/roles/${id}`,
      },
    },
    inventory: {
      root: "/admin/inventory",
      products: "/admin/products/inventory",
      rawMaterials: "/admin/raw-materials/inventory",
      stockLog: "/admin/inventory/stock-log",
    },
    products: {
      root: "/admin/products",
      list: "/admin/products/list",
      inventory: "/admin/products/inventory",
    },
    rawMaterials: {
      root: "/admin/raw-materials",
      list: "/admin/raw-materials/list",
      inventory: "/admin/raw-materials/inventory",
    },
    production: {
      root: "/admin/production",
      list: "/admin/production/list",
    },
    variants: {
      root: "/admin/variants",
      list: "/admin/variants/list",
    },
    productVariantOptions: {
      root: "/admin/product-variant-options",
      list: "/admin/product-variant-options/list",
    },
    purchases: {
      root: "/admin/purchases",
      list: "/admin/purchases/list",
    },
    sales: {
      root: "/admin/sales",
      list: "/admin/sales/list",
    },
    quotations: {
      root: "/admin/quotations",
      list: "/admin/quotations/list",
    },
    customers: {
      root: "/admin/customers",
      list: "/admin/parties/list",
    },
    suppliers: {
      root: "/admin/suppliers",
      list: "/admin/parties/list",
    },
    parties: {
      root: "/admin/parties",
      list: "/admin/parties/list",
    },
    employees: {
      root: "/admin/employees",
      list: "/admin/employees/list",
    },
    investments: {
      root: "/admin/investments",
      list: "/admin/investments/list",
    },
    expenses: {
      root: "/admin/expenses",
      list: "/admin/expenses/list",
    },
    ledger: {
      root: "/admin/ledger",
      list: "/admin/ledger/list",
      statement: "/admin/ledger/statement",
    },
    profit: {
      root: "/admin/profit",
      list: "/admin/profit/list",
    },
    loss: {
      root: "/admin/loss",
      list: "/admin/loss/list",
    },
    accounts: {
      root: "/admin/accounts",
      list: "/admin/accounts/list",
    },
    payments: {
      root: "/admin/payments",
      list: "/admin/payments/list",
    },
    gallery: {
      root: "/admin/gallery",
      list: "/admin/gallery/list",
    },
    settings: {
      root: "/admin/settings",
    },
  },
};
