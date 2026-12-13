"use client";

import { Button, message } from "antd";
import { SettingsHooks } from "@modules/settings/lib/hooks";
import { useSearchParams } from "next/navigation";
import React, { useEffect, useRef, useState } from "react";
import { AiOutlinePrinter } from "react-icons/ai";
import { createPortal } from "react-dom";
import { getActiveFilterLabels } from "./ActiveFilterSummary";

interface IProps {
  title: string;
  placement?: "filter" | "inline";
}

const escapeHtml = (value: string) =>
  value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");

const TablePrintButton: React.FC<IProps> = (props) => {
  const { title, placement = "filter" } = props;
  const buttonRef = useRef<HTMLButtonElement>(null);
  const [messageApi, messageHolder] = message.useMessage();
  const [isPrinting, setPrinting] = useState(false);
  const [printTarget, setPrintTarget] = useState<HTMLElement | null>(null);
  const searchParams = useSearchParams();
  const settingsQuery = SettingsHooks.useFindQuick({
    config: { queryKey: [] },
  });

  useEffect(() => {
    if (placement === "filter") {
      setPrintTarget(
        document.querySelector<HTMLElement>("[data-table-print-slot]"),
      );
    }
  }, [placement]);

  const handlePrint = async () => {
    const frame = document.createElement("iframe");
    frame.title = `${title} print preview`;
    frame.setAttribute("aria-hidden", "true");
    frame.style.position = "fixed";
    frame.style.width = "1px";
    frame.style.height = "1px";
    frame.style.left = "-10000px";
    frame.style.border = "0";
    document.body.appendChild(frame);

    setPrinting(true);

    try {
      const tableScope = buttonRef.current?.closest("main") ?? document;
      const visibleTable = tableScope.querySelector<HTMLTableElement>(
        ".ant-table-container table",
      );
      if (!visibleTable) {
        throw new Error("Unable to find the visible table to print.");
      }

      const table = visibleTable.cloneNode(true) as HTMLTableElement;
      table.querySelectorAll(".ant-table-measure-row").forEach((row) => {
        row.remove();
      });
      const sourceHeaders = Array.from(
        visibleTable.querySelectorAll("thead th"),
      );
      const hiddenColumns = new Set(
        sourceHeaders.flatMap((header, index) => {
          const style = window.getComputedStyle(header);
          const title = header.textContent?.trim().toLowerCase();
          return style.display === "none" ||
            style.visibility === "hidden" ||
            header.getBoundingClientRect().width === 0 ||
            header.classList.contains("ant-table-selection-column") ||
            title === "image" ||
            title === "photo" ||
            title === "thumbnail" ||
            title === "action" ||
            title === "actions"
            ? [index]
            : [];
        }),
      );
      Array.from(
        visibleTable.querySelectorAll<HTMLTableRowElement>("tbody tr"),
      ).forEach((row) => {
        Array.from(row.cells).forEach((cell, index) => {
          if (cell.querySelector("img")) hiddenColumns.add(index);
        });
      });
      Array.from(table.rows).forEach((row) => {
        Array.from(row.cells).forEach((cell, index) => {
          if (
            hiddenColumns.has(index) ||
            cell.classList.contains("ant-table-selection-column")
          ) {
            cell.remove();
          }
        });
      });
      table
        .querySelectorAll("button, input, .ant-table-column-sorter")
        .forEach((element) => element.remove());

      const printDocument = frame.contentDocument;
      const printWindow = frame.contentWindow;
      if (!printDocument || !printWindow) {
        throw new Error("Unable to open a print document.");
      }

      const settings = settingsQuery.data?.data
        ? settingsQuery.data
        : await settingsQuery.refetch().then((result) => {
            if (result.error) throw result.error;
            return result.data;
          });
      const company = settings?.data;
      if (!company) {
        throw new Error("Unable to load company details for printing.");
      }

      const activeFilterSummary = tableScope.querySelector<HTMLElement>(
        "[data-active-filters]",
      );
      const activeFilters = activeFilterSummary
        ? Array.from(activeFilterSummary.querySelectorAll(".ant-tag"))
            .map((tag) => tag.textContent?.trim())
            .filter(Boolean)
            .join(" | ")
        : getActiveFilterLabels(
            Object.fromEntries(searchParams.entries()),
          ).join(" | ");
      const summaryElement = tableScope.querySelector<HTMLElement>(
        "[data-table-summary]",
      );
      const summary = summaryElement
        ? Array.from(summaryElement.children)
            .map((element) => element.textContent?.trim())
            .filter(Boolean)
            .join(" | ")
        : "";

      printDocument.open();
      printDocument.write(`<!doctype html>
        <html>
          <head>
            <title>${escapeHtml(title)}</title>
            <style>
              @page { size: landscape; margin: 12mm; }
              body { color: #111; font: 12px Arial, sans-serif; }
              .company-header { margin-bottom: 18px; text-align: center; }
              .company-name { font-size: 20px; font-weight: bold; margin: 0 0 4px; }
              .company-details { margin: 0; }
              .report-title { font-size: 16px; margin: 0 0 8px; }
              .table-summary { margin: 0 0 10px; }
              .active-filters { margin: 0 0 12px; }
              .table-summary, .active-filters { font-size: 12px; }
              .printed-at { margin: 0 0 12px; }
              table { border-collapse: collapse; width: 100%; }
              th, td { border: 1px solid #999; padding: 6px; text-align: left; vertical-align: top; }
              th { background: #eee; }
              tr { break-inside: avoid; }
            </style>
          </head>
          <body>
            <header class="company-header">
              <h1 class="company-name">${escapeHtml(company.name || "Company name not configured")}</h1>
              <p class="company-details">Phone: ${escapeHtml(company.phone || "—")}</p>
              <p class="company-details">Address: ${escapeHtml(company.address || "—")}</p>
            </header>
            <h2 class="report-title">${escapeHtml(title)}</h2>
            ${summary ? `<p class="table-summary">${escapeHtml(summary)}</p>` : ""}
            ${activeFilters ? `<p class="active-filters"><strong>Filtered by:</strong> ${escapeHtml(activeFilters)}</p>` : ""}
            <p class="printed-at">${escapeHtml(new Date().toLocaleString())}</p>
            ${table.outerHTML}
          </body>
        </html>`);
      printDocument.close();
      printWindow.onafterprint = () => frame.remove();
      printWindow.focus();
      printWindow.print();
    } catch (error) {
      frame.remove();
      messageApi.error(
        error instanceof Error
          ? error.message
          : "Unable to load table data for printing.",
      );
    } finally {
      setPrinting(false);
    }
  };

  return (
    <>
      {messageHolder}
      {(() => {
        const button = (
          <Button
            ref={buttonRef}
            icon={<AiOutlinePrinter />}
            onClick={handlePrint}
            loading={isPrinting}
          >
            Print
          </Button>
        );

        return printTarget ? createPortal(button, printTarget) : button;
      })()}
    </>
  );
};

export default TablePrintButton;
