"use client";

import { Tag } from "antd";
import dayjs from "dayjs";
import React from "react";

const OMITTED_FILTERS = new Set([
  "page",
  "limit",
  "sortOrder",
  "dateRange",
  "startDate",
  "endDate",
]);

const formatFilterName = (name: string) =>
  name
    .replace(/Id$/, "")
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/^./, (character) => character.toUpperCase());

const formatFilterValue = (name: string, value: unknown) => {
  if (value === null || value === undefined || value === "") return null;
  if (
    (name === "startDate" || name === "endDate") &&
    typeof value === "string"
  ) {
    const date = dayjs(value);
    return date.isValid() ? date.format("D MMM, YYYY") : value;
  }
  if (name === "isActive" && (value === "true" || value === true))
    return "Active";
  if (name === "isActive" && (value === "false" || value === false))
    return "Inactive";

  if (typeof value === "string") {
    try {
      const parsed: unknown = JSON.parse(value);
      if (Array.isArray(parsed)) return parsed.join(", ");
    } catch {
      return value;
    }
  }

  if (Array.isArray(value)) return value.join(", ");
  return String(value);
};

export const getActiveFilterLabels = (
  sourceValues: object,
  displayValues: Record<string, string> = {},
) => {
  const values = Object.fromEntries(Object.entries(sourceValues));
  const entries = Object.entries(values)
    .filter(([name]) => {
      if (OMITTED_FILTERS.has(name)) return false;
      return !(name === "entityType" && values.entityId);
    })
    .map(([name, value]) => {
      const displayValue = displayValues[name] || value;
      if (/Id$/.test(name) && !displayValues[name]) return null;
      const formatted = formatFilterValue(name, displayValue);
      const displayName =
        name === "entityId" && typeof values.entityType === "string"
          ? formatFilterName(values.entityType)
          : formatFilterName(name);
      return formatted ? `${displayName}: ${formatted}` : null;
    })
    .filter((entry): entry is string => !!entry);

  const startDate = formatFilterValue("startDate", values.startDate);
  const endDate = formatFilterValue("endDate", values.endDate);
  if (startDate || endDate) {
    entries.push(`${startDate || "Any"} - ${endDate || "Any"}`);
  }

  return entries;
};

interface IProps {
  values: object;
  labels?: Record<string, string>;
  names?: Record<string, string>;
  className?: string;
}

const ActiveFilterSummary: React.FC<IProps> = ({
  values,
  labels: displayValues = {},
  names: displayNames = {},
  className = "",
}) => {
  const labels = getActiveFilterLabels(values, displayValues).map((label) => {
    for (const [key, name] of Object.entries(displayNames)) {
      const filterName = formatFilterName(key);
      if (label.startsWith(`${filterName}:`)) {
        return `${name}${label.slice(filterName.length)}`;
      }
    }
    return label;
  });
  if (!labels.length) return null;

  return (
    <div
      data-active-filters
      className={`flex flex-wrap items-center gap-2 ${className}`}
      aria-label="Active filters"
    >
      <span className="font-medium">Filtered by:</span>
      {labels.map((label) => (
        <Tag key={label} className="!m-0">
          {label}
        </Tag>
      ))}
    </div>
  );
};

export default ActiveFilterSummary;
