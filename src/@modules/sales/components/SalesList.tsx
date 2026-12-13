import ConfirmationDialog from "@base/components/ConfirmationDialog";
import ActionMenu from "@base/components/ActionMenu";
import RecordDetailsModal from "@base/components/RecordDetailsModal";
import { getAccess } from "@modules/auth/lib/utils/client";
import dayjs from "dayjs";
import type { PaginationProps, TableColumnsType } from "antd";
import { Drawer, Form, Table, message, type MenuProps } from "antd";
import React, { useState } from "react";
import {
  AiFillEdit,
  AiFillDelete,
  AiOutlineEye,
  AiOutlineReload,
} from "react-icons/ai";
import { FiFileText, FiPrinter } from "react-icons/fi";
import { SalesHooks } from "../lib/hooks";
import { ISale } from "../lib/interfaces";
import { SalesServices } from "../lib/services";
import SalesForm from "./SalesForm";

interface IProps {
  isLoading: boolean;
  data: ISale[];
  pagination: PaginationProps;
}

const SalesList: React.FC<IProps> = ({ isLoading, data, pagination }) => {
  const [messageApi, messageHolder] = message.useMessage();
  const [formInstance] = Form.useForm();
  const [updateItem, setUpdateItem] = useState<ISale>(null);
  const [detailsItem, setDetailsItem] = useState<ISale>(null);
  const [confirmationDialog, setConfirmationDialog] = useState<{
    open: boolean;
    title: string;
    content: string;
    onConfirm: () => void;
  }>({ open: false, title: "", content: "", onConfirm: () => {} });

  const saleUpdateFn = SalesHooks.useUpdate({
    config: {
      onSuccess: (res) => {
        if (!res.success) {
          messageApi.error(res.message);
          return;
        }

        setUpdateItem(null);
        messageApi.success(res.message);
      },
    },
  });

  const saleDeleteFn = SalesHooks.useDelete({
    config: {
      onSuccess: (res) => {
        if (!res.success) {
          messageApi.error(res.message);
          return;
        }
        messageApi.success(res.message);
      },
    },
  });

  const invoiceRegenerateFn = SalesHooks.useRegenerateInvoice({
    config: {
      onSuccess: (res) => {
        if (!res.success) {
          messageApi.error(res.message);
          return;
        }
        messageApi.success("Invoice regenerated from the latest sale data.");
      },
    },
  });

  const openPdfDocument = async (
    saleId: ISale["id"],
    type: "invoice" | "challan" | "invoice and challan",
    printWindow: Window,
    includeBranding = true,
    autoPrint = true,
    forPrint = false,
  ) => {
    try {
      const pdf =
        type === "invoice"
          ? await SalesServices.getInvoicePdf(saleId, includeBranding, forPrint)
          : type === "challan"
            ? await SalesServices.getChallanPdf(
                saleId,
                includeBranding,
                forPrint,
              )
            : await SalesServices.getInvoiceAndChallanPdf(
                saleId,
                includeBranding,
                forPrint,
              );
      if (pdf.type !== "application/pdf") {
        throw new Error(
          `The server did not return a PDF ${type}. Restart the API and try again.`,
        );
      }
      const url = URL.createObjectURL(pdf);
      printWindow.document.open();
      printWindow.document.write(`<!doctype html>
        <html>
          <head>
            <title>${autoPrint ? "Print" : "Open"} ${type}</title>
            <style>
              html, body { width: 100%; height: 100%; margin: 0; }
              body { display: flex; flex-direction: column; }
              #print-document { margin: 8px; align-self: flex-end; }
              iframe { width: 100%; flex: 1; border: 0; }
              @media print { #print-document { display: none; } }
            </style>
          </head>
          <body>
            ${autoPrint ? `<button id="print-document" type="button">Print ${type}</button>` : ""}
            <iframe title="${type} preview"></iframe>
          </body>
        </html>`);
      printWindow.document.close();

      const frame = printWindow.document.querySelector("iframe");
      const printButton = printWindow.document.getElementById("print-document");
      if (!frame || (autoPrint && !printButton)) {
        URL.revokeObjectURL(url);
        throw new Error(`Unable to prepare the ${type} print window.`);
      }

      const printDocument = () => {
        printWindow.focus();
        printWindow.print();
      };
      if (autoPrint && printButton) {
        frame.addEventListener(
          "load",
          () => {
            printWindow.setTimeout(printDocument, 500);
          },
          { once: true },
        );
        printButton.addEventListener("click", printDocument);
        printWindow.addEventListener(
          "afterprint",
          () => URL.revokeObjectURL(url),
          { once: true },
        );
      } else {
        printWindow.addEventListener(
          "beforeunload",
          () => URL.revokeObjectURL(url),
          { once: true },
        );
      }
      frame.src = url;
    } catch (error) {
      printWindow.close();
      messageApi.error(
        error instanceof Error ? error.message : `Unable to generate ${type}.`,
      );
    }
  };

  const createPrintWindow = (
    type: "invoice" | "challan" | "invoice and challan",
  ) => {
    const printWindow = window.open("", "_blank", "width=1000,height=800");
    if (!printWindow) {
      messageApi.error(`Allow pop-ups to open and print the ${type}.`);
      return null;
    }

    printWindow.document.write(
      `<!doctype html><title>Preparing ${type}</title><p>Preparing ${type} for printing...</p>`,
    );
    printWindow.document.close();
    return printWindow;
  };

  const openInvoice = (saleId: ISale["id"]) => {
    const printWindow = createPrintWindow("invoice");
    if (printWindow) {
      void openPdfDocument(saleId, "invoice", printWindow, true, false);
    }
  };

  const printChallan = (saleId: ISale["id"]) => {
    const printWindow = createPrintWindow("challan");
    if (printWindow) void openPdfDocument(saleId, "challan", printWindow);
  };

  const downloadChallanPdf = async (sale: ISale) => {
    let url: string | null = null;
    try {
      const pdf = await SalesServices.getChallanPdf(sale.id);
      if (pdf.type !== "application/pdf") {
        throw new Error("The server did not return a challan PDF.");
      }

      const objectUrl = URL.createObjectURL(pdf);
      url = objectUrl;
      const downloadLink = document.createElement("a");
      downloadLink.href = objectUrl;
      downloadLink.download = `${sale.invoiceNo || sale.id}-challan.pdf`;
      document.body.appendChild(downloadLink);
      downloadLink.click();
      downloadLink.remove();
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
    } catch (error) {
      if (url) URL.revokeObjectURL(url);
      messageApi.error(
        error instanceof Error
          ? error.message
          : "Unable to download challan PDF.",
      );
    }
  };

  const printInvoiceAndChallan = (saleId: ISale["id"]) => {
    const printWindow = createPrintWindow("invoice and challan");
    if (printWindow) {
      void openPdfDocument(saleId, "invoice and challan", printWindow);
    }
  };

  const dataSource = data?.map((elem) => ({
    key: elem?.id,
    id: elem?.id,
    date: elem?.date,
    invoiceNo: elem?.invoiceNo,
    customerName: elem?.customer?.companyName || elem?.customer?.name,
    note: elem?.note,
    itemsCount: elem?.items?.length,
    totalAmount: elem?.totalAmount,
    discount: elem?.discount,
    grandTotal: elem?.grandTotal,
    paidAmount: elem?.paidAmount,
    dueAmount: elem?.dueAmount,
    paymentMethod: elem?.paymentMethod,
  }));

  const columns: TableColumnsType<(typeof dataSource)[number]> = [
    {
      key: "date",
      dataIndex: "date",
      title: "Date",
      render: (date) => (date ? dayjs(date).format("DD/MM/YYYY HH:mm") : "N/A"),
    },
    {
      key: "invoiceNo",
      dataIndex: "invoiceNo",
      title: "Invoice",
      render: (invoiceNo) => invoiceNo || "N/A",
    },
    {
      key: "customerName",
      dataIndex: "customerName",
      title: "Party",
      render: (customerName) => customerName || "N/A",
    },
    {
      key: "note",
      dataIndex: "note",
      title: "Sales Note",
      ellipsis: true,
      render: (note) => note || "N/A",
    },
    {
      key: "itemsCount",
      dataIndex: "itemsCount",
      title: "Items",
      render: (itemsCount) => itemsCount ?? 0,
    },
    {
      key: "totalAmount",
      dataIndex: "totalAmount",
      title: "Total",
      render: (totalAmount) =>
        totalAmount != null ? Number(totalAmount).toFixed(2) : "N/A",
    },
    {
      key: "discount",
      dataIndex: "discount",
      title: "Discount",
      render: (discount) =>
        discount != null ? Number(discount).toFixed(2) : "N/A",
    },
    {
      key: "grandTotal",
      dataIndex: "grandTotal",
      title: "Grand Total",
      render: (grandTotal) =>
        grandTotal != null ? Number(grandTotal).toFixed(2) : "N/A",
    },
    {
      key: "paidAmount",
      dataIndex: "paidAmount",
      title: "Paid",
      render: (paidAmount) =>
        paidAmount != null ? Number(paidAmount).toFixed(2) : "N/A",
    },
    {
      key: "dueAmount",
      dataIndex: "dueAmount",
      title: "Due",
      render: (dueAmount) =>
        dueAmount != null ? Number(dueAmount).toFixed(2) : "N/A",
    },
    {
      key: "paymentMethod",
      dataIndex: "paymentMethod",
      title: "Payment",
      render: (paymentMethod) => paymentMethod || "N/A",
    },
    {
      key: "id",
      dataIndex: "id",
      title: "Action",
      align: "center",
      render: (id) => {
        const item = data?.find((item) => item.id === id);
        const actionItems: MenuProps["items"] = [
          {
            key: "documents",
            label: "Print documents",
            children: [
              {
                key: "open-invoice",
                label: "Open invoice",
                icon: <FiFileText />,
                onClick: () => {
                  if (!item) return;
                  getAccess(["sales:read"], () => {
                    openInvoice(item.id);
                  });
                },
              },
              {
                key: "print-challan",
                label: "Print challan",
                icon: <FiPrinter />,
                onClick: () => {
                  if (item) {
                    getAccess(["sales:read"], () => printChallan(item.id));
                  }
                },
              },
              {
                key: "download-challan",
                label: "Download challan PDF",
                icon: <FiFileText />,
                onClick: () => {
                  if (item) {
                    getAccess(["sales:read"], () => {
                      void downloadChallanPdf(item);
                    });
                  }
                },
              },
              {
                key: "print-invoice-in-pad",
                label: "Print invoice in Pad",
                icon: <FiPrinter />,
                onClick: () => {
                  if (item) {
                    getAccess(["sales:read"], () => {
                      const printWindow = createPrintWindow("invoice");
                      if (printWindow) {
                        void openPdfDocument(
                          item.id,
                          "invoice",
                          printWindow,
                          false,
                          true,
                          true,
                        );
                      }
                    });
                  }
                },
              },
              {
                key: "print-challan-in-pad",
                label: "Print Challan in Pad",
                icon: <FiPrinter />,
                onClick: () => {
                  if (item) {
                    getAccess(["sales:read"], () => {
                      const printWindow = createPrintWindow("challan");
                      if (printWindow) {
                        void openPdfDocument(
                          item.id,
                          "challan",
                          printWindow,
                          false,
                          true,
                          true,
                        );
                      }
                    });
                  }
                },
              },
              {
                key: "print-both",
                label: "Print invoice and challan",
                icon: <FiPrinter />,
                onClick: () => {
                  if (item) {
                    getAccess(["sales:read"], () =>
                      printInvoiceAndChallan(item.id),
                    );
                  }
                },
              },
              {
                key: "regenerate-invoice",
                label: "Regenerate invoice",
                icon: <AiOutlineReload />,
                onClick: () => {
                  if (!item) return;
                  getAccess(["sales:update"], () => {
                    setConfirmationDialog({
                      open: true,
                      title: "Regenerate Invoice",
                      content:
                        "Replace the stored invoice with a new PDF generated from the latest sale data?",
                      onConfirm: () => {
                        invoiceRegenerateFn.mutate(item.id);
                        setConfirmationDialog({
                          open: false,
                          title: "",
                          content: "",
                          onConfirm: () => {},
                        });
                      },
                    });
                  });
                },
              },
            ],
          },
          {
            key: "sale-actions",
            label: "Sale actions",
            children: [
              {
                key: "view-details",
                label: "View details",
                icon: <AiOutlineEye />,
                onClick: () => {
                  if (item) {
                    getAccess(["sales:read"], () => setDetailsItem(item));
                  }
                },
              },
              {
                key: "edit-sale",
                label: "Edit sale",
                icon: <AiFillEdit />,
                onClick: () => {
                  if (!item) return;
                  getAccess(["sales:update"], () => {
                    formInstance.resetFields();
                    setUpdateItem(item);
                  });
                },
              },
              {
                key: "delete-sale",
                label: "Delete sale",
                icon: <AiFillDelete />,
                danger: true,
                onClick: () => {
                  if (!item) return;
                  getAccess(["sales:delete"], () => {
                    setConfirmationDialog({
                      open: true,
                      title: "Delete Sale",
                      content: `Are you sure you want to delete sale "${item.invoiceNo}"?`,
                      onConfirm: () => {
                        saleDeleteFn.mutate(item.id);
                        setConfirmationDialog({
                          open: false,
                          title: "",
                          content: "",
                          onConfirm: () => {},
                        });
                      },
                    });
                  });
                },
              },
            ],
          },
        ];
        return <ActionMenu items={actionItems} />;
      },
    },
  ];

  return (
    <React.Fragment>
      {messageHolder}
      <Table
        loading={isLoading}
        dataSource={dataSource}
        columns={columns}
        pagination={pagination}
        scroll={{ x: true }}
      />
      <Drawer
        width={860}
        title={`Update Sale - ${updateItem?.invoiceNo}`}
        open={!!updateItem?.id}
        onClose={() => setUpdateItem(null)}
      >
        <SalesForm
          key={updateItem?.id}
          formType="update"
          form={formInstance}
          initialValues={{
            ...updateItem,
            customer: updateItem?.customer,
            createdBy: undefined,
          }}
          isLoading={saleUpdateFn.isPending}
          onFinish={(values) =>
            saleUpdateFn.mutate({
              id: updateItem?.id,
              data: values,
            })
          }
        />
      </Drawer>
      <RecordDetailsModal
        open={!!detailsItem?.id}
        onClose={() => setDetailsItem(null)}
        resource="sale"
        id={detailsItem?.id}
        title={`Sale Details - ${detailsItem?.invoiceNo ?? ""}`}
      />
      <ConfirmationDialog
        open={confirmationDialog.open}
        title={confirmationDialog.title}
        content={confirmationDialog.content}
        onConfirm={confirmationDialog.onConfirm}
        onCancel={() =>
          setConfirmationDialog({
            open: false,
            title: "",
            content: "",
            onConfirm: () => {},
          })
        }
      />
    </React.Fragment>
  );
};

export default SalesList;
