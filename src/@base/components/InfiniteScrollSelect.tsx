import FloatSelect from '@base/antd/components/FloatSelect';
import { IBaseResponse } from '@base/interfaces';
import { Toolbox } from '@lib/utils';
import { InfiniteData, UseInfiniteQueryResult } from '@tanstack/react-query';
import { Select, Spin, type SelectProps } from 'antd';
import { DefaultOptionType } from 'antd/es/select';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useInView } from 'react-intersection-observer';

interface IProps<D = any> extends SelectProps {
  isFloat?: boolean;
  initialOptions?: D[];
  option: (props: { idx: number; item: D }) => DefaultOptionType;
  onChangeSearchTerm: (searchTerm: string) => void;
  onChangeItems?: (items: D[]) => void;
  query: UseInfiniteQueryResult<InfiniteData<IBaseResponse<D[]>>, Error>;
  renderFooter?: (searchTerm: string) => React.ReactNode;
}

const InfiniteScrollSelect = <D = any,>({
  isFloat = false,
  initialOptions = [],
  option,
  onChangeSearchTerm,
  onChangeItems,
  query,
  renderFooter,
  ...rest
}: IProps<D>) => {
  const { ref, inView } = useInView();
  const [open, setOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const selectionLock = useRef(false);
  const selectionLockTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const mergeItems = useCallback(() => {
    if (!query.data?.pages) return [];
    return query.data.pages.flatMap((page) => page?.data ?? []);
  }, [query.data]);

  const items = useMemo(() => {
    const sanitizedMergeItems = [
      ...initialOptions,
      ...mergeItems().filter((option: any) => !initialOptions.some((x: any) => x.id === option.id)),
    ];
    onChangeItems?.(sanitizedMergeItems);
    return sanitizedMergeItems;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialOptions, mergeItems]);

  const closeAfterSelection = () => {
    selectionLock.current = true;
    setSearchTerm('');
    onChangeSearchTerm(null);
    setOpen(false);
    if (selectionLockTimer.current) {
      clearTimeout(selectionLockTimer.current);
    }
    selectionLockTimer.current = setTimeout(() => {
      selectionLock.current = false;
    }, 200);
  };

  const handleOpenChange = (nextOpen: boolean) => {
    if (nextOpen && selectionLock.current) return;
    setOpen(nextOpen);
  };

  const handleChange: NonNullable<SelectProps['onChange']> = (...args) => {
    rest.onChange?.(...args);
    closeAfterSelection();
  };

  useEffect(() => {
    if (inView && !query.isFetchingNextPage) query.fetchNextPage();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inView]);

  useEffect(
    () => () => {
      if (selectionLockTimer.current) {
        clearTimeout(selectionLockTimer.current);
      }
    },
    [],
  );

  if (isFloat) {
    return (
      <FloatSelect
        {...rest}
        filterOption={false}
        onSearch={(value) => {
          setSearchTerm(value);
          onChangeSearchTerm(value);
        }}
        onChange={handleChange}
        onBlur={() => {
          setSearchTerm('');
          onChangeSearchTerm(null);
        }}
        onSelect={(...e) => {
          rest.onSelect?.(...e);
          closeAfterSelection();
        }}
        onDeselect={(...e) => {
          rest.onDeselect?.(...e);
        }}
        open={rest.mode === 'multiple' ? open : undefined}
        onOpenChange={rest.mode === 'multiple' ? handleOpenChange : undefined}
        loading={query.isLoading}
        options={Toolbox.toCleanArray([
          ...items.map((item, idx) => option({ idx, item })),
          query.hasNextPage
            ? {
                key: 'loading',
                label: (
                  <div className="text-center" ref={ref}>
                    <Spin />
                  </div>
                ),
                value: 'loading',
                disabled: true,
              }
            : null,
          renderFooter && searchTerm
            ? {
                key: 'footer',
                label: renderFooter(searchTerm),
                value: 'footer',
                disabled: true,
              }
            : null,
        ])}
      />
    );
  }

  return (
    <Select
      {...rest}
      open={rest.mode === 'multiple' ? open : undefined}
      onOpenChange={rest.mode === 'multiple' ? handleOpenChange : undefined}
      filterOption={false}
      onSearch={(value) => {
        setSearchTerm(value);
        onChangeSearchTerm(value);
      }}
      onChange={handleChange}
      onBlur={() => {
        setSearchTerm('');
        onChangeSearchTerm(null);
      }}
      onSelect={(...e) => {
        rest.onSelect?.(...e);
        closeAfterSelection();
      }}
      loading={query.isLoading}
      options={Toolbox.toCleanArray([
        ...items.map((item, idx) => option({ idx, item })),
        query.hasNextPage
          ? {
              key: 'loading',
              label: (
                <div className="text-center" ref={ref}>
                  <Spin />
                </div>
              ),
              value: 'loading',
              disabled: true,
            }
          : null,
          renderFooter && searchTerm
            ? {
                key: 'footer',
                label: renderFooter(searchTerm),
                value: 'footer',
                disabled: true,
              }
            : null,
      ])}
    />
  );
};

export default InfiniteScrollSelect;
