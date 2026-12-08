import React, { useState, useMemo } from 'react';
import { Skeleton, EmptyState } from './Display.jsx';
import { Button } from './Button.jsx';
import { Checkbox } from './FormControls.jsx';

export function DataTable({
  columns = [],
  data = [],
  rowKey = (row, idx) => row.id ?? idx,
  selectable = false,
  selectedKeys = [],
  onSelectionChange,
  onRowClick,
  loading = false,
  emptyTitle = 'No items found',
  emptyDescription = '',
  emptyIcon,
  emptyAction,
  pageSize = 0,
  pagination,
  className = '',
}) {
  const [sortKey, setSortKey] = useState(null);
  const [sortDir, setSortDir] = useState('asc');
  const [page, setPage] = useState(1);

  const selectedSet = useMemo(() => new Set(selectedKeys), [selectedKeys]);

  const sortedData = useMemo(() => {
    if (!sortKey) return data;
    const col = columns.find((c) => c.key === sortKey);
    if (!col) return data;
    return [...data].sort((a, b) => {
      const av = col.sortValue ? col.sortValue(a) : a[sortKey];
      const bv = col.sortValue ? col.sortValue(b) : b[sortKey];
      if (av === bv) return 0;
      if (av == null) return 1;
      if (bv == null) return -1;
      const cmp =
        typeof av === 'number' && typeof bv === 'number'
          ? av - bv
          : String(av).localeCompare(String(bv));
      return sortDir === 'asc' ? cmp : -cmp;
    });
  }, [data, sortKey, sortDir, columns]);

  const totalPages = pageSize > 0 ? Math.max(1, Math.ceil(sortedData.length / pageSize)) : 1;
  const pagedData = pageSize > 0 ? sortedData.slice((page - 1) * pageSize, page * pageSize) : sortedData;

  const resolveRowKey = useMemo(() => {
    if (typeof rowKey === 'function') return rowKey;
    if (typeof rowKey === 'string' && rowKey.length > 0) {
      return (row, idx) => row?.[rowKey] ?? row?.id ?? idx;
    }
    return (row, idx) => row?.id ?? idx;
  }, [rowKey]);

  const allSelected = pagedData.length > 0 && pagedData.every((r, i) => selectedSet.has(resolveRowKey(r, i)));

  const toggleAll = () => {
    if (!onSelectionChange) return;
    if (allSelected) {
      onSelectionChange([]);
    } else {
      onSelectionChange(pagedData.map((r, i) => resolveRowKey(r, i)));
    }
  };

  const toggleRow = (key) => {
    if (!onSelectionChange) return;
    const next = new Set(selectedSet);
    if (next.has(key)) next.delete(key);
    else next.add(key);
    onSelectionChange(Array.from(next));
  };

  const handleSort = (key) => {
    if (sortKey === key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir('asc');
    }
  };

  if (loading) {
    return (
      <div className={`bg-surface border border-border-default rounded-2xl overflow-hidden shadow-card ${className}`}>
        <div className="p-5 space-y-3.5">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-14 w-full" />
          <Skeleton className="h-14 w-full" />
          <Skeleton className="h-14 w-full" />
        </div>
      </div>
    );
  }

  if (!pagedData.length) {
    return (
      <div className={`bg-surface border border-border-default rounded-2xl overflow-hidden shadow-card ${className}`}>
        <EmptyState
          icon={emptyIcon}
          title={emptyTitle}
          description={emptyDescription}
          action={emptyAction}
        />
      </div>
    );
  }

  const extTotalPages =
    pagination && pagination.pageSize > 0
      ? Math.max(1, Math.ceil((pagination.total || 0) / pagination.pageSize))
      : 1;

  return (
    <div className={`bg-surface border border-border-default rounded-2xl overflow-hidden shadow-card ${className}`}>
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left">
          <thead className="sticky top-0 z-10 bg-table-header border-b border-border-row">
            <tr className="h-12">
              {selectable && (
                <th className="w-12 px-3 py-3 text-center">
                  <Checkbox
                    checked={allSelected}
                    indeterminate={selectedSet.size > 0 && !allSelected}
                    onChange={toggleAll}
                    aria-label="Select all"
                  />
                </th>
              )}
              {columns.map((col) => {
                const isSorted = sortKey === col.key;
                const alignClass =
                  col.align === 'right' ? 'text-right' : col.align === 'center' ? 'text-center' : 'text-left';
                return (
                  <th
                    key={col.key}
                    style={col.width ? { width: col.width } : undefined}
                    className={`px-5 py-3 text-[12.5px] font-semibold uppercase tracking-wider text-muted whitespace-nowrap ${alignClass} ${
                      col.sortable ? 'cursor-pointer select-none hover:text-primary ui-transition' : ''
                    } ${col.headerClassName || ''}`}
                    onClick={col.sortable ? () => handleSort(col.key) : undefined}
                  >
                    <span className="inline-flex items-center gap-1.5">
                      {col.header ?? col.label}
                      {col.sortable && (
                        <span className="text-[11px] opacity-70">
                          {isSorted ? (sortDir === 'asc' ? '↑' : '↓') : '↕'}
                        </span>
                      )}
                    </span>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody className="divide-y divide-border-row">
            {pagedData.map((row, idx) => {
              const key = resolveRowKey(row, idx);
              const isSelected = selectedSet.has(key);
              return (
                <tr
                  key={key}
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                  className={`h-[62px] ui-transition ${
                    isSelected ? 'bg-accent-soft/45' : 'hover:bg-row-hover'
                  } ${onRowClick ? 'cursor-pointer' : ''}`}
                >
                  {selectable && (
                    <td className="w-12 px-3 py-3.5 text-center" onClick={(e) => e.stopPropagation()}>
                      <Checkbox
                        checked={isSelected}
                        onChange={() => toggleRow(key)}
                        aria-label="Select row"
                      />
                    </td>
                  )}
                  {columns.map((col) => {
                    const alignClass =
                      col.align === 'right' ? 'text-right' : col.align === 'center' ? 'text-center' : 'text-left';
                    return (
                      <td
                        key={col.key}
                        className={`px-5 py-3.5 text-[15px] text-primary ${alignClass} ${col.cellClassName || ''}`}
                      >
                        {col.render ? col.render(row, idx) : row[col.key]}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {pageSize > 0 && totalPages > 1 && (
        <div className="flex items-center justify-between px-5 py-3.5 border-t border-border-row bg-table-header text-[13.5px] text-muted">
          <span className="tabular-nums">
            Page {page} of {totalPages} ({sortedData.length} items)
          </span>
          <div className="flex items-center gap-2">
            <Button variant="secondary" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
              Previous
            </Button>
            <Button variant="secondary" size="sm" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>
              Next
            </Button>
          </div>
        </div>
      )}

      {pagination && extTotalPages > 1 && (
        <div className="flex items-center justify-between px-5 py-3.5 border-t border-border-row bg-table-header text-[13.5px] text-muted">
          <span className="tabular-nums">
            Page {pagination.page} of {extTotalPages} ({pagination.total} items)
          </span>
          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              disabled={pagination.page <= 1}
              onClick={() => pagination.onPageChange?.(pagination.page - 1)}
            >
              Previous
            </Button>
            <Button
              variant="secondary"
              size="sm"
              disabled={pagination.page >= extTotalPages}
              onClick={() => pagination.onPageChange?.(pagination.page + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
